import { NextResponse } from 'next/server'

import {
  bottleImprovementAnalysisSchema,
  buildBottleImprovementMessages,
  buildBottleImprovementValidationMessage,
  extractBottleImprovementResponseText,
  extractBottleImprovementStructuredCandidate,
  formatBottleImprovementOpenAIResponseSummary,
  getBottleImprovementOpenAIErrorMessage,
  normalizeBottleImprovementPayload,
  summarizeBottleImprovementOpenAIResponse,
  summarizeBottleImprovementValidationError,
} from '@/lib/bottle-improvement-analysis'
import { stripJsonCodeFence } from '@/lib/draft-analysis'
import {
  getBottleImprovementRunById,
  markBottleImprovementRunAnalyzing,
  markBottleImprovementRunFailed,
  markBottleImprovementRunSucceeded,
} from '@/lib/bottle-improvements'
import { getOpenAIConfig } from '@/lib/openai-config'
import { getBottleDetail } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

function friendlyOpenAIError(message: string) {
  if (message.includes('OPENAI_API_KEY')) {
    return 'OpenAI is not configured yet. Add OPENAI_API_KEY to enable improvement analysis.'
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
  { params }: { params: Promise<{ runId: string }> }
) {
  let householdId = ''
  let runId = ''
  let bottleId = ''
  let analysisModel: string | null = null
  let maxOutputTokens: number | null = null
  let rawAnalysisText: string | null = null
  let lastResponseSummary: ReturnType<typeof summarizeBottleImprovementOpenAIResponse> | null = null

  try {
    householdId = await requireHouseholdId()
    const resolvedParams = await params
    runId = resolvedParams.runId

    const run = await getBottleImprovementRunById(householdId, runId)
    if (!run) {
      return NextResponse.json({ error: 'Improvement run not found.' }, { status: 404 })
    }

    if (run.status === 'applied' || run.status === 'discarded') {
      return NextResponse.json({ error: 'This improvement run is closed.' }, { status: 409 })
    }

    bottleId = run.bottle_profile_id
    const bottle = await getBottleDetail(householdId, bottleId)

    if (!bottle) {
      return NextResponse.json({ error: 'Bottle not found.' }, { status: 404 })
    }

    if (bottle.photos.length === 0) {
      return NextResponse.json(
        { error: 'Add saved bottle photos before improving this bottle.' },
        { status: 409 }
      )
    }

    const config = getOpenAIConfig()
    analysisModel = config.model
    maxOutputTokens = config.maxOutputTokens

    console.info('[bottle-improve] start', {
      runId,
      bottleId,
      model: analysisModel,
      maxOutputTokens,
      photoCount: bottle.photos.filter((photo) => Boolean(photo.signed_url)).length,
      photoRoles: bottle.photos
        .filter((photo) => Boolean(photo.signed_url))
        .map((photo) => photo.photo_role),
      activeLotCount: bottle.active_lot_count,
    })

    await markBottleImprovementRunAnalyzing(householdId, runId, analysisModel, {
      ...(run.input_snapshot_json ?? {}),
      bottleId,
    })

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: analysisModel,
        max_output_tokens: maxOutputTokens,
        input: buildBottleImprovementMessages({ bottle }),
      }),
    })

    const responsePayload = await response.json().catch(() => null)
    const responseSummary = summarizeBottleImprovementOpenAIResponse(responsePayload)
    lastResponseSummary = responseSummary

    console.info('[bottle-improve] openai-response', {
      runId,
      bottleId,
      responseId: responseSummary.id,
      status: responseSummary.status,
      model: responseSummary.model,
      maxOutputTokens,
      topLevelKeys: responseSummary.topLevelKeys,
      outputItemTypes: responseSummary.outputItemTypes,
      errorCode: responseSummary.errorCode,
      errorMessage: responseSummary.errorMessage,
      incompleteReason: responseSummary.incompleteReason,
    })

    if (!response.ok) {
      const message = getBottleImprovementOpenAIErrorMessage(
        responseSummary,
        'OpenAI could not improve this bottle right now.'
      )

      console.warn('[bottle-improve] openai-request-failed', {
        runId,
        bottleId,
        model: analysisModel,
        maxOutputTokens,
        errorCode: responseSummary.errorCode,
        errorMessage: responseSummary.errorMessage,
        incompleteReason: responseSummary.incompleteReason,
        message,
      })

      throw new Error(message)
    }

    if (responseSummary.incompleteReason === 'max_output_tokens') {
      throw new Error(getBottleImprovementOpenAIErrorMessage(responseSummary))
    }

    const outputText = extractBottleImprovementResponseText(responsePayload)
    const structuredCandidate = extractBottleImprovementStructuredCandidate(responsePayload)

    if (!outputText && !structuredCandidate) {
      throw new Error(getBottleImprovementOpenAIErrorMessage(responseSummary))
    }

    let parsedJson: unknown = null
    let rawTextForStorage: string | null = null

    if (outputText) {
      const cleaned = stripJsonCodeFence(outputText)
      rawTextForStorage = cleaned

      try {
        parsedJson = JSON.parse(cleaned)
      } catch {
        // The SDK may carry structured output in a nested parsed field instead of raw text.
      }
    }

    if (!parsedJson && structuredCandidate) {
      parsedJson = structuredCandidate
      rawTextForStorage = JSON.stringify(structuredCandidate, null, 2)
    }

    if (!parsedJson) {
      throw new Error('OpenAI returned invalid JSON.')
    }

    const normalized = normalizeBottleImprovementPayload(parsedJson)
    const parsed = bottleImprovementAnalysisSchema.safeParse(normalized.data)

    if (!parsed.success) {
      const validationSummary = summarizeBottleImprovementValidationError(parsed.error, normalized.data)
      const message = buildBottleImprovementValidationMessage(validationSummary)
      const safeSummary = {
        response: responseSummary,
        normalizationNotes: normalized.notes,
        validation: validationSummary,
        maxOutputTokens,
      }

      console.warn('[bottle-improve] validation failed', {
        runId,
        bottleId,
        model: analysisModel,
        maxOutputTokens,
        failedFields: validationSummary.failedFields,
        issues: validationSummary.issues,
      })

      await markBottleImprovementRunFailed(
        householdId,
        runId,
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

    await markBottleImprovementRunSucceeded(
      householdId,
      runId,
      analysisModel,
      parsed.data,
      rawTextForStorage
    )
    rawAnalysisText = rawTextForStorage

    return NextResponse.json({
      ok: true,
      status: 'needs_review',
      run_id: runId,
    })
  } catch (analysisError) {
    const message =
      analysisError instanceof Error ? friendlyOpenAIError(analysisError.message) : 'Analysis failed.'

    console.warn('[bottle-improve] failed', {
      runId,
      bottleId,
      model: analysisModel,
      maxOutputTokens,
      message,
    })

    if (householdId && runId) {
      await markBottleImprovementRunFailed(
        householdId,
        runId,
        analysisModel,
        message,
        rawAnalysisText ??
          (lastResponseSummary
            ? formatBottleImprovementOpenAIResponseSummary(lastResponseSummary)
            : null)
      ).catch(() => null)
    }

    return NextResponse.json({ error: message }, { status: 503 })
  }
}
