import { NextResponse } from 'next/server'

import {
  buildDraftAnalysisMessages,
  buildDraftAnalysisValidationMessage,
  draftAnalysisSchema,
  extractStructuredObjectFromOpenAIResponse,
  getDraftAnalysisConfirmationMap,
  extractTextFromOpenAIResponse,
  formatOpenAIResponseSummary,
  getOpenAIAnalysisErrorMessage,
  normalizeDraftAnalysisPayload,
  summarizeOpenAIResponse,
  summarizeDraftAnalysisValidationError,
  stripJsonCodeFence,
} from '@/lib/draft-analysis'
import {
  getDraftDetail,
  markDraftAnalysisFailed,
  markDraftAnalysisRunning,
  markDraftAnalysisSucceeded,
} from '@/lib/drafts'
import { getOpenAIConfig } from '@/lib/openai-config'
import { requireHouseholdId } from '@/lib/household'

function friendlyOpenAIError(message: string) {
  if (message.includes('OPENAI_API_KEY')) {
    return 'OpenAI is not configured yet. Add OPENAI_API_KEY to enable analysis.'
  }

  if (
    message.toLowerCase().includes('configured openai model could not be used') ||
    message.toLowerCase().includes('unsupported model') ||
    message.toLowerCase().includes('model config')
  ) {
    return 'The configured OpenAI model could not be used. Check OPENAI_MODEL and try again.'
  }

  if (message.toLowerCase().includes('max_output_tokens')) {
    return 'OpenAI response was cut off before completion. Retry after increasing OPENAI_MAX_OUTPUT_TOKENS if needed.'
  }

  return message
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let householdId = ''
  let draftId = ''
  let analysisModel: string | null = null
  let maxOutputTokens: number | null = null
  let rawAnalysisText: string | null = null
  let lastResponseSummary: ReturnType<typeof summarizeOpenAIResponse> | null = null

  try {
    householdId = await requireHouseholdId()
    const resolvedParams = await params
    draftId = resolvedParams.id

    const draft = await getDraftDetail(householdId, draftId)

    if (!draft) {
      return NextResponse.json({ error: 'Draft not found.' }, { status: 404 })
    }

    if (draft.status === 'saved' || draft.status === 'abandoned' || draft.status === 'discarded') {
      return NextResponse.json({ error: 'This draft is closed.' }, { status: 409 })
    }

    if (!draft.has_front_label) {
      return NextResponse.json(
        { error: 'Upload a front label before running analysis.' },
        { status: 409 }
      )
    }

    try {
      const config = getOpenAIConfig()
      analysisModel = config.model
      maxOutputTokens = config.maxOutputTokens

      console.info('[draft-analyze] start', {
        draftId,
        model: analysisModel,
        maxOutputTokens,
        photoCount: draft.photos.filter((photo) => Boolean(photo.signed_url)).length,
        photoRoles: draft.photos
          .filter((photo) => Boolean(photo.signed_url))
          .map((photo) => photo.photo_role),
      })

      await markDraftAnalysisRunning(householdId, draftId, analysisModel)

      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: analysisModel,
          max_output_tokens: maxOutputTokens,
          input: buildDraftAnalysisMessages({
            userContextNote: draft.user_context_note,
            draftLabel: draft.id.slice(0, 8),
            frontLabelHint: draft.has_front_label,
            photos: draft.photos
              .filter((photo) => photo.signed_url)
              .map((photo) => ({
                photoRole: photo.photo_role,
                signedUrl: photo.signed_url,
              })),
          }),
        }),
      })

      const responsePayload = await response.json().catch(() => null)
      const responseSummary = summarizeOpenAIResponse(responsePayload)
      lastResponseSummary = responseSummary

      console.info('[draft-analyze] openai-response', {
        draftId,
        responseId: responseSummary.id,
        status: responseSummary.status,
        model: responseSummary.model,
        maxOutputTokens: config.maxOutputTokens,
        topLevelKeys: responseSummary.topLevelKeys,
        outputItemTypes: responseSummary.outputItemTypes,
        errorCode: responseSummary.errorCode,
        errorMessage: responseSummary.errorMessage,
        incompleteReason: responseSummary.incompleteReason,
      })

      if (!response.ok) {
        const message = getOpenAIAnalysisErrorMessage(
          responseSummary,
          'OpenAI could not analyze this draft right now.'
        )

        console.warn('[draft-analyze] openai-request-failed', {
          draftId,
          model: analysisModel,
          maxOutputTokens: config.maxOutputTokens,
          errorCode: responseSummary.errorCode,
          errorMessage: responseSummary.errorMessage,
          incompleteReason: responseSummary.incompleteReason,
          message,
        })

        throw new Error(
          message
        )
      }

      if (responseSummary.incompleteReason === 'max_output_tokens') {
        throw new Error(getOpenAIAnalysisErrorMessage(responseSummary))
      }

      const outputText = extractTextFromOpenAIResponse(responsePayload)
      const structuredCandidate = extractStructuredObjectFromOpenAIResponse(responsePayload)

      if (!outputText && !structuredCandidate) {
        throw new Error(getOpenAIAnalysisErrorMessage(responseSummary))
      }

      let parsedJson: unknown = null
      let rawTextForStorage: string | null = null

      if (outputText) {
        const cleaned = stripJsonCodeFence(outputText)
        rawTextForStorage = cleaned

        try {
          parsedJson = JSON.parse(cleaned)
        } catch {
          // Some Responses payloads place structured output in a nested field instead of
          // a raw JSON text string. Fall back to the structured candidate below.
        }
      }

      if (!parsedJson && structuredCandidate) {
        parsedJson = structuredCandidate
        rawTextForStorage = JSON.stringify(structuredCandidate, null, 2)
      }

      if (!parsedJson) {
        throw new Error('OpenAI returned invalid JSON.')
      }

      const normalized = normalizeDraftAnalysisPayload(parsedJson)
      const parsed = draftAnalysisSchema.safeParse(normalized.data)

      if (!parsed.success) {
        const validationSummary = summarizeDraftAnalysisValidationError(parsed.error, normalized.data)
        const message = buildDraftAnalysisValidationMessage(validationSummary)
        const safeSummary = {
          response: responseSummary,
          normalizationNotes: normalized.notes,
          validation: validationSummary,
          maxOutputTokens,
        }

        console.warn('[draft-analyze] validation failed', {
          draftId,
          model: analysisModel,
          maxOutputTokens,
          failedFields: validationSummary.failedFields,
          issues: validationSummary.issues,
        })

        await markDraftAnalysisFailed(
          householdId,
          draftId,
          analysisModel,
          message,
          JSON.stringify(safeSummary, null, 2)
        )

        return NextResponse.json(
          {
            error: message,
            failed_fields: validationSummary.failedFields,
          },
          { status: 422 }
        )
      }

      const analysisData = {
        ...parsed.data,
        needs_confirmation: getDraftAnalysisConfirmationMap(parsed.data),
      }

      await markDraftAnalysisSucceeded(
        householdId,
        draftId,
        analysisModel,
        analysisData as Record<string, unknown>,
        rawTextForStorage
      )
      rawAnalysisText = rawTextForStorage

      return NextResponse.json({
        ok: true,
        status: 'needs_review',
      })
    } catch (analysisError) {
      const message =
        analysisError instanceof Error ? friendlyOpenAIError(analysisError.message) : 'Analysis failed.'

      console.warn('[draft-analyze] failed', {
        draftId,
        model: analysisModel,
        maxOutputTokens,
        message,
      })

      await markDraftAnalysisFailed(
        householdId,
        draftId,
        analysisModel,
        message,
        rawAnalysisText ??
          (lastResponseSummary ? formatOpenAIResponseSummary(lastResponseSummary) : null)
      ).catch(() => null)

      return NextResponse.json({ error: message }, { status: 503 })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to analyze draft.'
    const status = message === 'Unauthorized' ? 401 : 500

    if (householdId && draftId) {
      await markDraftAnalysisFailed(
        householdId,
        draftId,
        analysisModel,
        message,
        rawAnalysisText ?? (lastResponseSummary ? formatOpenAIResponseSummary(lastResponseSummary) : null)
      ).catch(() => null)
    }

    return NextResponse.json({ error: message }, { status })
  }
}
