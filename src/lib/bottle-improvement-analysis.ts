import { z } from 'zod'

import {
  beverageCategorySchema,
  drinkWindowStatusSchema,
  valueBandSchema,
  type BottleDetail,
} from '@/lib/inventory'
import {
  extractStructuredObjectFromOpenAIResponse,
  extractTextFromOpenAIResponse,
  formatOpenAIResponseSummary,
  getOpenAIAnalysisErrorMessage,
  summarizeDraftAnalysisValidationError,
  summarizeOpenAIResponse,
} from '@/lib/draft-analysis'

export const improvementConfidenceValues = ['high', 'medium', 'low', 'unknown'] as const
export const improvementConfidenceSchema = z.enum(improvementConfidenceValues)

function improvementFieldSchema<T extends z.ZodTypeAny>(valueSchema: T) {
  return z.object({
    value: z.preprocess((value) => {
      if (value === '' || value === undefined) {
        return null
      }

      return value
    }, valueSchema.nullable().optional().default(null)),
    confidence: improvementConfidenceSchema.optional().default('unknown'),
    notes: z.string().trim().max(500).nullable().optional().default(null),
    ambiguous: z.boolean().optional().default(false),
  })
}

function improvementArrayFieldSchema(itemSchema: z.ZodTypeAny) {
  return improvementFieldSchema(
    z.preprocess((value) => {
      if (value === null || value === undefined || value === '') {
        return []
      }

      if (Array.isArray(value)) {
        return value
          .flatMap((item) => (typeof item === 'string' ? item.split(/[\n,]/) : []))
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
      }

      if (typeof value === 'string') {
        return value
          .split(/[\n,]/)
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
      }

      return value
    }, z.array(itemSchema).default([]))
  )
}

function normalizeTextValue(value: unknown) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeArrayValue(value: unknown) {
  if (value === null || value === undefined) {
    return []
  }

  if (Array.isArray(value)) {
    return value
      .flatMap((item) => (typeof item === 'string' ? item.split(/[\n,]/) : []))
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  }

  if (typeof value === 'string') {
    return value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  }

  return []
}

function normalizeEnumValue<T extends string>(
  value: unknown,
  map: Record<string, T>,
  fallback: T | null
) {
  const text = normalizeTextValue(value)

  if (!text) {
    return fallback
  }

  const normalized = map[text.toLowerCase().replaceAll(/[.\s_-]+/g, '_')]
  return normalized ?? fallback
}

function normalizeConfidenceValue(value: unknown) {
  const text = normalizeTextValue(value)

  if (!text) {
    return 'unknown'
  }

  const normalized = text.toLowerCase().replaceAll(/[.\s_-]+/g, '_')
  if (improvementConfidenceValues.includes(normalized as (typeof improvementConfidenceValues)[number])) {
    return normalized as (typeof improvementConfidenceValues)[number]
  }

  return 'unknown'
}

function normalizeVintageValue(value: unknown) {
  const text = normalizeTextValue(value)

  if (!text) {
    return null
  }

  const normalized = text.toLowerCase().replaceAll(/[.\s_-]+/g, '_')

  if (normalized === 'nv' || normalized === 'non_vintage') {
    return null
  }

  const parsed = Number.parseInt(text, 10)
  if (Number.isFinite(parsed) && parsed >= 1800 && parsed <= 2200) {
    return parsed
  }

  return null
}

const valueBandMap: Record<string, z.infer<typeof valueBandSchema>> = {
  everyday: 'everyday',
  daily: 'everyday',
  casual: 'nice_casual',
  nice_casual: 'nice_casual',
  weeknight: 'nice_casual',
  dinner_gift: 'nice_dinner_gift',
  nice_dinner_gift: 'nice_dinner_gift',
  special: 'special',
  premium: 'special',
  very_special: 'very_special',
  celebratory: 'very_special',
  unknown: 'unknown',
}

const drinkWindowStatusMap: Record<string, z.infer<typeof drinkWindowStatusSchema>> = {
  drink_now: 'drink_now',
  drink_now_please: 'drink_now',
  ready_now: 'drink_now',
  drink_soon: 'drink_soon',
  soon: 'drink_soon',
  hold: 'hold',
  keep: 'hold',
  past_peak: 'past_peak',
  late: 'past_peak',
  unknown: 'unknown',
}

const beverageCategoryMap: Record<string, z.infer<typeof beverageCategorySchema>> = {
  still_wine: 'still_wine',
  red_wine: 'still_wine',
  white_wine: 'still_wine',
  rose_wine: 'still_wine',
  sparkling: 'sparkling_wine',
  sparkling_wine: 'sparkling_wine',
  champagne: 'champagne',
  sake: 'sake',
  beer: 'beer',
  spirits: 'spirits',
  other: 'other',
}

export const bottleImprovementAnalysisSchema = z.object({
  suggested_profile_updates: z.object({
    value_band: improvementFieldSchema(valueBandSchema.nullable()),
    drink_window_status: improvementFieldSchema(drinkWindowStatusSchema.nullable()),
    drink_window_note: improvementFieldSchema(z.string().trim().max(2000).nullable()),
    serving_notes: improvementFieldSchema(z.string().trim().max(2000).nullable()),
    food_pairings: improvementArrayFieldSchema(z.string().trim().min(1).max(120)),
    good_for_tags: improvementArrayFieldSchema(z.string().trim().min(1).max(120)),
    plain_english_take: improvementFieldSchema(z.string().trim().max(2000).nullable()),
  }),
  optional_identity_warnings: z
    .object({
      producer: improvementFieldSchema(z.string().trim().max(255).nullable()),
      bottle_name: improvementFieldSchema(z.string().trim().max(255).nullable()),
      vintage: improvementFieldSchema(z.coerce.number().int().min(1800).max(2200).nullable()),
      beverage_category: improvementFieldSchema(beverageCategorySchema.nullable()),
      region_country: improvementFieldSchema(z.string().trim().max(255).nullable()),
      grape_varietal_style: improvementFieldSchema(z.string().trim().max(255).nullable()),
    })
    .nullable()
    .optional()
    .default(null),
  reasoning_summary: z.string().trim().max(1000).nullable().optional().default(null),
  warnings: z.array(z.string().trim().min(1).max(500)).default([]),
  confidence_summary: z
    .object({
      overall: improvementConfidenceSchema,
      notes: z.array(z.string().trim().min(1).max(500)).default([]),
    })
    .nullable()
    .optional()
    .default(null),
})

export type BottleImprovementAnalysis = z.infer<typeof bottleImprovementAnalysisSchema>

export type BottleImprovementValidationIssueSummary = {
  path: string
  expected: string
  received: string
  message: string
}

export type BottleImprovementValidationSummary = {
  failedFields: string[]
  issues: BottleImprovementValidationIssueSummary[]
}

export type BottleImprovementOpenAIResponseSummary = ReturnType<typeof summarizeOpenAIResponse>

type RawAnalysisField = {
  value?: unknown
  confidence?: unknown
  notes?: unknown
  ambiguous?: unknown
}

type RawAnalysisFieldMap = Record<string, RawAnalysisField | undefined>

type RawAnalysisSummary = {
  overall?: unknown
  notes?: unknown
}

function buildImprovementValidationMessage(summary: BottleImprovementValidationSummary) {
  const failedFields = summary.failedFields.length > 0 ? summary.failedFields.join(', ') : 'unknown fields'
  return `Model output did not match the expected schema. Failed fields: ${failedFields}. Please retry or edit manually.`
}

export function normalizeBottleImprovementPayload(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return { data: payload, notes: ['Top-level payload was not an object.'] }
  }

  const source = payload as Record<string, unknown>
  const notes: string[] = []

  const suggested = (source.suggested_profile_updates as RawAnalysisFieldMap | undefined) ?? {}
  const identityWarnings = source.optional_identity_warnings as RawAnalysisFieldMap | undefined
  const warnings = normalizeArrayValue(source.warnings)
  const confidenceSummary = source.confidence_summary as RawAnalysisSummary | undefined

  const normalized = {
    suggested_profile_updates: {
      value_band: {
        value: normalizeEnumValue(suggested.value_band, valueBandMap, null),
        confidence: normalizeConfidenceValue(suggested.value_band?.confidence),
        notes: normalizeTextValue(suggested.value_band?.notes),
        ambiguous: Boolean(suggested.value_band?.ambiguous),
      },
      drink_window_status: {
        value: normalizeEnumValue(suggested.drink_window_status, drinkWindowStatusMap, null),
        confidence: normalizeConfidenceValue(suggested.drink_window_status?.confidence),
        notes: normalizeTextValue(suggested.drink_window_status?.notes),
        ambiguous: Boolean(suggested.drink_window_status?.ambiguous),
      },
      drink_window_note: {
        value: normalizeTextValue(suggested.drink_window_note?.value),
        confidence: normalizeConfidenceValue(suggested.drink_window_note?.confidence),
        notes: normalizeTextValue(suggested.drink_window_note?.notes),
        ambiguous: Boolean(suggested.drink_window_note?.ambiguous),
      },
      serving_notes: {
        value: normalizeTextValue(suggested.serving_notes?.value),
        confidence: normalizeConfidenceValue(suggested.serving_notes?.confidence),
        notes: normalizeTextValue(suggested.serving_notes?.notes),
        ambiguous: Boolean(suggested.serving_notes?.ambiguous),
      },
      food_pairings: {
        value: normalizeArrayValue(suggested.food_pairings?.value),
        confidence: normalizeConfidenceValue(suggested.food_pairings?.confidence),
        notes: normalizeTextValue(suggested.food_pairings?.notes),
        ambiguous: Boolean(suggested.food_pairings?.ambiguous),
      },
      good_for_tags: {
        value: normalizeArrayValue(suggested.good_for_tags?.value),
        confidence: normalizeConfidenceValue(suggested.good_for_tags?.confidence),
        notes: normalizeTextValue(suggested.good_for_tags?.notes),
        ambiguous: Boolean(suggested.good_for_tags?.ambiguous),
      },
      plain_english_take: {
        value: normalizeTextValue(suggested.plain_english_take?.value),
        confidence: normalizeConfidenceValue(suggested.plain_english_take?.confidence),
        notes: normalizeTextValue(suggested.plain_english_take?.notes),
        ambiguous: Boolean(suggested.plain_english_take?.ambiguous),
      },
    },
    optional_identity_warnings: identityWarnings
      ? {
          producer: {
            value: normalizeTextValue(identityWarnings.producer?.value),
            confidence: normalizeConfidenceValue(identityWarnings.producer?.confidence),
            notes: normalizeTextValue(identityWarnings.producer?.notes),
            ambiguous: Boolean(identityWarnings.producer?.ambiguous),
          },
          bottle_name: {
            value: normalizeTextValue(identityWarnings.bottle_name?.value),
            confidence: normalizeConfidenceValue(identityWarnings.bottle_name?.confidence),
            notes: normalizeTextValue(identityWarnings.bottle_name?.notes),
            ambiguous: Boolean(identityWarnings.bottle_name?.ambiguous),
          },
          vintage: {
            value: normalizeVintageValue(identityWarnings.vintage?.value),
            confidence: normalizeConfidenceValue(identityWarnings.vintage?.confidence),
            notes: normalizeTextValue(identityWarnings.vintage?.notes),
            ambiguous: Boolean(identityWarnings.vintage?.ambiguous),
          },
          beverage_category: {
            value: normalizeEnumValue(
              identityWarnings.beverage_category?.value,
              beverageCategoryMap,
              null
            ),
            confidence: normalizeConfidenceValue(identityWarnings.beverage_category?.confidence),
            notes: normalizeTextValue(identityWarnings.beverage_category?.notes),
            ambiguous: Boolean(identityWarnings.beverage_category?.ambiguous),
          },
          region_country: {
            value: normalizeTextValue(identityWarnings.region_country?.value),
            confidence: normalizeConfidenceValue(identityWarnings.region_country?.confidence),
            notes: normalizeTextValue(identityWarnings.region_country?.notes),
            ambiguous: Boolean(identityWarnings.region_country?.ambiguous),
          },
          grape_varietal_style: {
            value: normalizeTextValue(identityWarnings.grape_varietal_style?.value),
            confidence: normalizeConfidenceValue(identityWarnings.grape_varietal_style?.confidence),
            notes: normalizeTextValue(identityWarnings.grape_varietal_style?.notes),
            ambiguous: Boolean(identityWarnings.grape_varietal_style?.ambiguous),
          },
        }
      : null,
      reasoning_summary: normalizeTextValue(source.reasoning_summary),
      warnings,
      confidence_summary: confidenceSummary
      ? {
          overall: normalizeConfidenceValue(confidenceSummary.overall),
          notes: normalizeArrayValue(confidenceSummary.notes),
        }
      : null,
  }

  if (
    normalized.suggested_profile_updates.food_pairings.value.length === 0 &&
    Array.isArray(suggested.food_pairings?.value) === false &&
    typeof suggested.food_pairings?.value === 'string'
  ) {
    notes.push('details.food_pairings was normalized from text to an array.')
  }

  if (
    normalized.suggested_profile_updates.good_for_tags.value.length === 0 &&
    Array.isArray(suggested.good_for_tags?.value) === false &&
    typeof suggested.good_for_tags?.value === 'string'
  ) {
    notes.push('details.good_for_tags was normalized from text to an array.')
  }

  return { data: normalized, notes }
}

export function summarizeBottleImprovementValidationError(
  error: z.ZodError,
  candidate: unknown
): BottleImprovementValidationSummary {
  return summarizeDraftAnalysisValidationError(error, candidate)
}

export function buildBottleImprovementValidationMessage(summary: BottleImprovementValidationSummary) {
  return buildImprovementValidationMessage(summary)
}

export function summarizeBottleImprovementOpenAIResponse(payload: unknown) {
  return summarizeOpenAIResponse(payload)
}

export function formatBottleImprovementOpenAIResponseSummary(summary: BottleImprovementOpenAIResponseSummary) {
  return formatOpenAIResponseSummary(summary)
}

export function extractBottleImprovementResponseText(payload: unknown) {
  return extractTextFromOpenAIResponse(payload)
}

export function extractBottleImprovementStructuredCandidate(payload: unknown) {
  return extractStructuredObjectFromOpenAIResponse(payload)
}

export function getBottleImprovementOpenAIErrorMessage(
  summary: BottleImprovementOpenAIResponseSummary,
  fallback = 'OpenAI could not improve this bottle right now.'
) {
  return getOpenAIAnalysisErrorMessage(summary, fallback)
}

export function buildBottleImprovementMessages({
  bottle,
}: {
  bottle: BottleDetail
}) {
  const guidanceLines = [
    `Current bottle: ${bottle.producer} — ${bottle.bottle_name}`,
    `Vintage: ${bottle.vintage ?? 'unknown'}`,
    `Category: ${bottle.beverage_category}`,
    `Region: ${bottle.region_country ?? 'not set'}`,
    `Style: ${bottle.grape_varietal_style ?? 'not set'}`,
    `Current guidance: value_band=${bottle.value_band ?? 'not set'}, drink_window_status=${bottle.drink_window_status ?? 'not set'}, drink_window_note=${bottle.drink_window_note ?? 'not set'}, serving_notes=${bottle.serving_notes ?? 'not set'}, plain_english_take=${bottle.plain_english_take ?? 'not set'}.`,
    `Food pairings: ${(bottle.food_pairings ?? []).join(', ') || 'not set'}.`,
    `Good-for tags: ${(bottle.good_for_tags ?? []).join(', ') || 'not set'}.`,
    `Bottle notes: ${bottle.notes ?? 'not set'}.`,
    `Active lot count: ${bottle.active_lot_count}. Active quantity: ${bottle.active_quantity}.`,
    'Active lots:',
    ...bottle.lots.map((lot, index) =>
      [
        `${index + 1}. quantity=${lot.quantity}, zone=${lot.zone}, shelf=${lot.shelf}, position=${lot.position ?? 'not set'}, location_note=${lot.location_note ?? 'not set'}, source_type=${lot.source_type}, provenance_note=${lot.provenance_note ?? 'not set'}, gift_safety=${lot.gift_safety}.`,
      ].join(' ')
    ),
    'Improve the bottle guidance from the photos and current bottle data.',
    'Focus on filling missing or weak guidance fields first.',
    'Do not auto-change identity fields. If identity may be wrong, put it in optional_identity_warnings only.',
    'Return null for suggested fields that do not need a change.',
    'Keep all text concise and mobile-friendly.',
    'For food_pairings and good_for_tags, return JSON arrays of short strings.',
    'For value_band use: everyday, nice_casual, nice_dinner_gift, special, very_special, unknown.',
    'For drink_window_status use: drink_now, drink_soon, hold, past_peak, unknown.',
    'Use these exact enum values only.',
  ]

  const systemText = [
    'You improve practical wine guidance for a private household bottle inventory.',
    'Return one JSON object only. No markdown, no code fences, no commentary.',
    'Be conservative. Prefer filling missing or weak guidance over rewriting identity.',
    'Use this exact shape: { suggested_profile_updates: { value_band, drink_window_status, drink_window_note, serving_notes, food_pairings, good_for_tags, plain_english_take }, optional_identity_warnings: { producer, bottle_name, vintage, beverage_category, region_country, grape_varietal_style }, reasoning_summary, warnings, confidence_summary: { overall, notes } }.',
    'Each field should be an object with { value, confidence, notes, ambiguous } or null if no suggestion is needed.',
    'For value_band use: everyday, nice_casual, nice_dinner_gift, special, very_special, unknown.',
    'For drink_window_status use: drink_now, drink_soon, hold, past_peak, unknown.',
    'For food_pairings and good_for_tags, return JSON arrays of short strings, not comma-separated strings.',
    'Prefer canonical tags like Beef, Lamb, Pork, BBQ, Roast meats, Pasta, Cheese, Seafood, Spicy food, Dessert, Dinner, Casual dinner, Nice dinner, Special occasion, Gift, Celebration, Winter, Decant, Chill, Full-bodied, Light-bodied, Aged, Cellarable.',
    'Keep all text compact: reasoning_summary 1 to 3 short sentences max, drink_window_note and serving_notes to one short sentence, warnings concise, and confidence_summary.notes to at most 3 short bullets.',
    'Keep arrays short: 3 to 6 food pairings or tags max, with the shortest useful labels.',
    'Do not auto-change producer, bottle_name, vintage, beverage_category, region_country, or grape_varietal_style. If those seem wrong, place them only in optional_identity_warnings.',
    'If a guidance field already looks strong, return null for that field unless you can clearly improve it.',
    'Do not use private social notes.',
  ].join(' ')

  const content = [
    { type: 'input_text', text: guidanceLines.join('\n') },
    ...bottle.photos.map((photo, index) => ({
      type: 'input_text' as const,
      text: `Photo ${index + 1}: ${photo.photo_role}`,
    })),
    ...bottle.photos.flatMap((photo) => {
      if (!photo.signed_url) {
        return []
      }

      return [
        {
          type: 'input_image' as const,
          image_url: photo.signed_url,
        },
      ]
    }),
  ]

  return [
    {
      role: 'system',
      content: [{ type: 'input_text', text: systemText }],
    },
    {
      role: 'user',
      content,
    },
  ]
}

export function buildBottleImprovementSnapshot(bottle: BottleDetail) {
  return {
    bottle: {
      id: bottle.id,
      producer: bottle.producer,
      bottle_name: bottle.bottle_name,
      vintage: bottle.vintage,
      beverage_category: bottle.beverage_category,
      value_band: bottle.value_band,
      drink_window_status: bottle.drink_window_status,
      drink_window_note: bottle.drink_window_note,
      serving_notes: bottle.serving_notes,
      food_pairings: bottle.food_pairings ?? [],
      good_for_tags: bottle.good_for_tags ?? [],
      plain_english_take: bottle.plain_english_take,
      region_country: bottle.region_country,
      grape_varietal_style: bottle.grape_varietal_style,
      notes: bottle.notes,
      active_quantity: bottle.active_quantity,
      active_lot_count: bottle.active_lot_count,
    },
    photos: bottle.photos
      .filter((photo) => !photo.deleted_at)
      .map((photo) => ({
        id: photo.id,
        photo_role: photo.photo_role,
        storage_path: photo.storage_path,
        sort_order: photo.sort_order,
        mime_type: photo.mime_type,
      })),
    lots: bottle.lots
      .filter((lot) => !lot.deleted_at)
      .map((lot) => ({
        id: lot.id,
        quantity: lot.quantity,
        zone: lot.zone,
        shelf: lot.shelf,
        position: lot.position,
        location_note: lot.location_note,
        source_type: lot.source_type,
        source_person_or_place: lot.source_person_or_place,
        occasion: lot.occasion,
        acquired_at: lot.acquired_at,
        provenance_note: lot.provenance_note,
        gift_safety: lot.gift_safety,
      })),
  }
}
