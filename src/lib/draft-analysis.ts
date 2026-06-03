import { z } from 'zod'

import {
  beverageCategorySchema,
  drinkWindowStatusSchema,
  valueBandSchema,
} from '@/lib/inventory'

export const analysisConfidenceValues = ['high', 'medium', 'low', 'unknown'] as const
export const analysisConfidenceSchema = z.enum(analysisConfidenceValues)

function analysisFieldSchema<T extends z.ZodTypeAny>(valueSchema: T) {
  return z.object({
    value: valueSchema,
    confidence: analysisConfidenceSchema,
    notes: z.string().trim().max(500).nullable().optional().default(null),
    ambiguous: z.boolean().optional().default(false),
  })
}

function analysisArrayFieldSchema(itemSchema: z.ZodTypeAny) {
  return analysisFieldSchema(
    z.preprocess(
      (value) => {
        if (value === null || value === undefined) {
          return []
        }

        return value
      },
      z.array(itemSchema).default([])
    )
  )
}

export const draftAnalysisSchema = z.object({
  identity: z.object({
    producer: analysisFieldSchema(z.string().trim().max(255).nullable()),
    bottle_name: analysisFieldSchema(z.string().trim().max(255).nullable()),
    vintage: analysisFieldSchema(z.coerce.number().int().min(1800).max(2200).nullable()),
    beverage_category: analysisFieldSchema(beverageCategorySchema.nullable()),
  }),
  details: z.object({
    region_country: analysisFieldSchema(z.string().trim().max(255).nullable()),
    grape_varietal_style: analysisFieldSchema(z.string().trim().max(255).nullable()),
    value_band: analysisFieldSchema(valueBandSchema.nullable()),
    drink_window_status: analysisFieldSchema(drinkWindowStatusSchema.nullable()),
    drink_window_note: analysisFieldSchema(z.string().trim().max(2000).nullable()),
    serving_notes: analysisFieldSchema(z.string().trim().max(2000).nullable()),
    food_pairings: analysisArrayFieldSchema(z.string().trim().min(1).max(120)),
    good_for_tags: analysisArrayFieldSchema(z.string().trim().min(1).max(120)),
    plain_english_take: analysisFieldSchema(z.string().trim().max(2000).nullable()),
  }),
  import_sticker_notes: analysisFieldSchema(z.string().trim().max(2000).nullable()),
  warnings: z.array(z.string().trim().min(1).max(500)).default([]),
  confidence_summary: z
    .object({
      overall: analysisConfidenceSchema,
      notes: z.array(z.string().trim().min(1).max(500)).default([]),
    })
    .nullable()
    .optional()
    .default(null),
  needs_confirmation: z
    .object({
      producer: z.boolean().default(false),
      bottle_name: z.boolean().default(false),
      vintage: z.boolean().default(false),
      beverage_category: z.boolean().default(false),
    })
    .optional()
    .default({
      producer: false,
      bottle_name: false,
      vintage: false,
      beverage_category: false,
    }),
})

export type DraftAnalysis = z.infer<typeof draftAnalysisSchema>
export type DraftAnalysisField<T> = {
  value: T
  confidence: (typeof analysisConfidenceValues)[number]
  notes: string | null
  ambiguous: boolean
}

export type DraftAnalysisConfidenceMap = DraftAnalysis['needs_confirmation']

export function getDraftAnalysisConfirmationMap(
  analysis: DraftAnalysis | null | undefined
): DraftAnalysisConfidenceMap {
  return {
    producer: needsConfirmation(analysis?.identity.producer),
    bottle_name: needsConfirmation(analysis?.identity.bottle_name),
    vintage: needsConfirmation(analysis?.identity.vintage),
    beverage_category: needsConfirmation(analysis?.identity.beverage_category),
  }
}

function needsConfirmation(field?: DraftAnalysisField<unknown> | null) {
  if (!field) {
    return true
  }

  return field.confidence === 'low' || field.confidence === 'unknown' || field.ambiguous
}

function fieldValueToString(value: unknown) {
  if (value === null || value === undefined) {
    return ''
  }

  if (typeof value === 'number') {
    return String(value)
  }

  return String(value)
}

function joinList(value: string[] | null | undefined) {
  return (value ?? []).join('\n')
}

export function getDraftAnalysisFormDefaults(analysis: DraftAnalysis | null | undefined) {
  return {
    producer: fieldValueToString(analysis?.identity.producer.value),
    bottle_name: fieldValueToString(analysis?.identity.bottle_name.value),
    vintage: fieldValueToString(analysis?.identity.vintage.value),
    beverage_category: fieldValueToString(analysis?.identity.beverage_category.value),
    region_country: fieldValueToString(analysis?.details.region_country.value),
    grape_varietal_style: fieldValueToString(analysis?.details.grape_varietal_style.value),
    value_band: fieldValueToString(analysis?.details.value_band.value),
    drink_window_status: fieldValueToString(analysis?.details.drink_window_status.value),
    drink_window_note: fieldValueToString(analysis?.details.drink_window_note.value),
    serving_notes: fieldValueToString(analysis?.details.serving_notes.value),
    food_pairings: joinList(analysis?.details.food_pairings.value),
    good_for_tags: joinList(analysis?.details.good_for_tags.value),
    plain_english_take: fieldValueToString(analysis?.details.plain_english_take.value),
    import_sticker_notes: fieldValueToString(analysis?.import_sticker_notes.value),
  }
}

export function stringifyDraftAnalysis(analysis: DraftAnalysis) {
  return JSON.stringify(analysis, null, 2)
}

export function extractTextFromOpenAIResponse(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return null
  }

  const record = payload as {
    output_text?: unknown
    output?: unknown
  }

  if (typeof record.output_text === 'string' && record.output_text.trim()) {
    return record.output_text
  }

  const chunks: string[] = []
  const visit = (value: unknown) => {
    if (typeof value === 'string') {
      chunks.push(value)
      return
    }

    if (!value || typeof value !== 'object') {
      return
    }

    const node = value as Record<string, unknown>

    if (typeof node.text === 'string') {
      chunks.push(node.text)
    }

    if (typeof node.output_text === 'string') {
      chunks.push(node.output_text)
    }

    if (typeof node.content === 'string') {
      chunks.push(node.content)
    }

    if (Array.isArray(node.content)) {
      node.content.forEach(visit)
    }

    if (Array.isArray(node.output)) {
      node.output.forEach(visit)
    }
  }

  visit(record.output)

  const text = chunks.join('\n').trim()
  return text || null
}

export function stripJsonCodeFence(text: string) {
  const trimmed = text.trim()

  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/, '')
      .trim()
  }

  return trimmed
}

export function buildDraftAnalysisMessages({
  userContextNote,
  draftLabel,
  frontLabelHint,
  photos,
}: {
  userContextNote: string | null
  draftLabel: string
  frontLabelHint: boolean
  photos: Array<{
    photoRole: string
    signedUrl: string | null
  }>
}) {
  const systemText = [
    'You are extracting a private household wine bottle from photos.',
    'Return one JSON object only. No markdown, no code fences, no commentary.',
    'Be conservative and do not invent details.',
    'The bottle identity fields are producer, bottle_name, vintage, and beverage_category.',
    'If a critical identity field is uncertain or ambiguous, include that in needs_confirmation.',
    'Use beverage_category from: still_wine, sparkling_wine, champagne, sake, beer, spirits, other.',
    'Use value_band from: everyday, nice_casual, nice_dinner_gift, special, very_special, unknown.',
    'Use drink_window_status from: drink_now, drink_soon, hold, past_peak, unknown.',
    'For food_pairings and good_for_tags, return arrays of short strings.',
    'For import_sticker_notes, summarize useful import sticker context if present.',
    'Warnings should explain uncertainty, label damage, or other caveats.',
  ].join(' ')

  const lines = [
    `Draft id: ${draftLabel}`,
    `Front label present: ${frontLabelHint ? 'yes' : 'no'}`,
    userContextNote ? `User context: ${userContextNote}` : 'User context: none',
    'Analyze the bottle from the attached images in this order:',
  ]

  photos.forEach((photo, index) => {
    lines.push(`${index + 1}. ${photo.photoRole}`)
  })

  const userText = lines.join('\n')

  const content = [
    { type: 'input_text', text: userText },
    ...photos.flatMap((photo, index) => {
      const items: Array<{ type: 'input_text'; text: string } | { type: 'input_image'; image_url: string }> = []

      items.push({
        type: 'input_text',
        text: `Photo ${index + 1}: ${photo.photoRole}`,
      })

      if (photo.signedUrl) {
        items.push({
          type: 'input_image',
          image_url: photo.signedUrl,
        })
      }

      return items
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
