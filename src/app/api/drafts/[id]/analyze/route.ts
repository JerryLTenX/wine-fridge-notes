import { NextResponse } from 'next/server'

import {
  buildDraftAnalysisMessages,
  draftAnalysisSchema,
  getDraftAnalysisConfirmationMap,
  extractTextFromOpenAIResponse,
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

  if (message.toLowerCase().includes('model')) {
    return 'The configured OpenAI model could not be used. Check OPENAI_MODEL and try again.'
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
  let rawAnalysisText: string | null = null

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

      await markDraftAnalysisRunning(householdId, draftId, analysisModel)

      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: analysisModel,
          max_output_tokens: 2000,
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

      if (!response.ok) {
        const responseMessage =
          (responsePayload as { error?: { message?: string }; message?: string } | null)?.error
            ?.message ??
          (responsePayload as { message?: string } | null)?.message ??
          'OpenAI could not analyze this draft right now.'

        throw new Error(responseMessage)
      }

      const outputText = extractTextFromOpenAIResponse(responsePayload)

      if (!outputText) {
        throw new Error('OpenAI returned no analysis text.')
      }

      rawAnalysisText = outputText
      const cleaned = stripJsonCodeFence(outputText)
      rawAnalysisText = cleaned

      let parsedJson: unknown

      try {
        parsedJson = JSON.parse(cleaned)
      } catch {
        throw new Error('OpenAI returned invalid JSON.')
      }

      const parsed = draftAnalysisSchema.safeParse(parsedJson)

      if (!parsed.success) {
        throw new Error('OpenAI returned structured analysis that did not match the expected schema.')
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
        cleaned
      )

      return NextResponse.json({
        ok: true,
        status: 'needs_review',
      })
    } catch (analysisError) {
      const message =
        analysisError instanceof Error ? friendlyOpenAIError(analysisError.message) : 'Analysis failed.'

      await markDraftAnalysisFailed(
        householdId,
        draftId,
        analysisModel,
        message,
        rawAnalysisText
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
        rawAnalysisText
      ).catch(() => null)
    }

    return NextResponse.json({ error: message }, { status })
  }
}
