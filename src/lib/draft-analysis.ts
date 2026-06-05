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

export type OpenAIResponseSummary = {
  id: string | null
  status: string | null
  model: string | null
  topLevelKeys: string[]
  outputItemTypes: string[]
  hasOutputText: boolean
  hasRefusal: boolean
  errorCode: string | null
  errorMessage: string | null
  incompleteReason: string | null
}

export type DraftAnalysisValidationIssueSummary = {
  path: string
  expected: string
  received: string
  message: string
}

export type DraftAnalysisValidationSummary = {
  failedFields: string[]
  issues: DraftAnalysisValidationIssueSummary[]
}

type AnalysisNormalizationResult = {
  data: unknown
  notes: string[]
}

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

function summarizePrimitive(value: unknown) {
  if (value === null) {
    return 'null'
  }

  if (value === undefined) {
    return 'undefined'
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? `string(${JSON.stringify(trimmed.slice(0, 120))})` : 'string(empty)'
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return `${typeof value}(${JSON.stringify(value)})`
  }

  if (Array.isArray(value)) {
    return `array(len=${value.length})`
  }

  if (typeof value === 'object') {
    return 'object'
  }

  return typeof value
}

function cleanNullableString(value: unknown) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function normalizeTextValue(value: unknown) {
  return cleanNullableString(value)
}

function normalizeEnumValue<T extends string>(
  value: unknown,
  map: Record<string, T>,
  fallback: T | null,
  notes: string[],
  path: string
) {
  const text = cleanNullableString(value)

  if (!text) {
    return fallback
  }

  const normalized = map[text.toLowerCase().replaceAll(/[.\s_-]+/g, '_')]

  if (normalized) {
    return normalized
  }

  notes.push(`${path} value ${JSON.stringify(text)} was not recognized and was left unset.`)
  return fallback
}

function normalizeListValue(value: unknown, notes: string[], path: string) {
  if (value === null || value === undefined) {
    return []
  }

  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => (typeof entry === 'string' ? entry.split(/\r?\n|,/) : []))
      .map((entry) => entry.trim())
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/) 
      .map((entry) => entry.trim())
      .filter(Boolean)
  }

  notes.push(`${path} was not an array or string and was left empty.`)
  return []
}

function normalizeVintageValue(value: unknown, notes: string[]) {
  const text = cleanNullableString(value)

  if (!text) {
    return null
  }

  const compact = text.toLowerCase().replaceAll(/[\s._-]+/g, '')

  if (compact === 'nv' || compact === 'nonvintage' || compact === 'n.v') {
    notes.push('Vintage marked as non-vintage was normalized to null.')
    return null
  }

  const match = text.match(/^(18|19|20|21)\d{2}$/)
  if (match) {
    const year = Number(text)
    if (!Number.isNaN(year)) {
      return year
    }
  }

  notes.push(`Vintage value ${JSON.stringify(text)} was not recognized and was left unset.`)
  return null
}

function normalizeFieldConfidence(value: unknown, fallback: (typeof analysisConfidenceValues)[number]) {
  if (typeof value === 'string' && analysisConfidenceValues.includes(value as (typeof analysisConfidenceValues)[number])) {
    return value as (typeof analysisConfidenceValues)[number]
  }

  return fallback
}

function normalizeAnalysisField<T>({
  input,
  path,
  normalizeValue,
  fallbackConfidence,
  notes,
}: {
  input: unknown
  path: string
  normalizeValue: (value: unknown, notes: string[]) => T
  fallbackConfidence: (typeof analysisConfidenceValues)[number]
  notes: string[]
}): DraftAnalysisField<T> {
  const raw =
    input && typeof input === 'object' && !Array.isArray(input) && 'value' in input
      ? (input as Record<string, unknown>)
      : { value: input }

  const fieldNotes: string[] = []
  const value = normalizeValue(raw.value, fieldNotes)
  const noteValue = cleanNullableString(raw.notes)
  const noteParts = [...fieldNotes]

  if (noteValue) {
    noteParts.push(noteValue)
  }

  const ambiguous =
    typeof raw.ambiguous === 'boolean'
      ? raw.ambiguous
      : value === null || value === undefined

  const confidence = normalizeFieldConfidence(raw.confidence, fallbackConfidence)

  if (noteParts.length > 0) {
    notes.push(`${path}: ${noteParts.join(' ')}`)
  }

  return {
    value,
    confidence,
    notes: noteParts.length > 0 ? noteParts.join(' ') : null,
    ambiguous,
  }
}

function confidenceRank(confidence: (typeof analysisConfidenceValues)[number]) {
  switch (confidence) {
    case 'high':
      return 3
    case 'medium':
      return 2
    case 'low':
      return 1
    case 'unknown':
    default:
      return 0
  }
}

function lowerConfidence(
  a: (typeof analysisConfidenceValues)[number],
  b: (typeof analysisConfidenceValues)[number]
) {
  return confidenceRank(a) < confidenceRank(b) ? a : b
}

const draftAnalysisTopLevelFields = new Set([
  'producer',
  'bottle_name',
  'vintage',
  'beverage_category',
  'region_country',
  'grape_varietal_style',
  'value_band',
  'drink_window_status',
  'drink_window_note',
  'serving_notes',
  'food_pairings',
  'good_for_tags',
  'plain_english_take',
  'import_sticker_notes',
])

function buildConfidenceSummary(
  identity: Record<string, DraftAnalysisField<unknown>>,
  notes: string[]
) {
  const values = Object.values(identity).map((field) => field.confidence)
  const overall = values.reduce((current, next) => lowerConfidence(current, next), 'high')

  return {
    overall,
    notes: notes.slice(0, 10),
  }
}

function normalizeArrayField({
  input,
  path,
  notes,
  fallbackConfidence,
}: {
  input: unknown
  path: string
  notes: string[]
  fallbackConfidence: (typeof analysisConfidenceValues)[number]
}) {
  return normalizeAnalysisField<string[]>({
    input,
    path,
    fallbackConfidence,
    notes,
    normalizeValue: (value, issueNotes) => {
      const list = normalizeListValue(value, issueNotes, path)
      return [...new Set(list)]
    },
  })
}

function normalizeAnalysisContainer(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null
  }

  const seen = new WeakSet<object>()

  const visit = (input: unknown): Record<string, unknown> | null => {
    if (!input || typeof input !== 'object') {
      return null
    }

    if (seen.has(input as object)) {
      return null
    }

    seen.add(input as object)

    if (Array.isArray(input)) {
      for (const entry of input) {
        const found = visit(entry)
        if (found) {
          return found
        }
      }

      return null
    }

    const node = input as Record<string, unknown>
    const hasCoreShape =
      'identity' in node ||
      'details' in node ||
      'import_sticker_notes' in node ||
      'producer' in node ||
      'bottle_name' in node ||
      'vintage' in node ||
      'beverage_category' in node

    if (hasCoreShape) {
      return node
    }

    for (const child of Object.values(node)) {
      const found = visit(child)
      if (found) {
        return found
      }
    }

    return null
  }

  return visit(value)
}

export function normalizeDraftAnalysisPayload(input: unknown): AnalysisNormalizationResult {
  const notes: string[] = []
  const container = normalizeAnalysisContainer(input) ?? {}
  const source = container as Record<string, unknown>
  const identity = (source.identity && typeof source.identity === 'object' ? source.identity : source) as Record<
    string,
    unknown
  >
  const details = (source.details && typeof source.details === 'object' ? source.details : source) as Record<
    string,
    unknown
  >

  const normalized: DraftAnalysis = {
    identity: {
      producer: normalizeAnalysisField({
        input: identity.producer,
        path: 'identity.producer',
        fallbackConfidence: 'low',
        notes,
        normalizeValue: (value, issueNotes) => {
          const text = normalizeTextValue(value)
          if (!text) {
            issueNotes.push('Producer was empty or missing.')
            return null
          }
          return text
        },
      }),
      bottle_name: normalizeAnalysisField({
        input: identity.bottle_name,
        path: 'identity.bottle_name',
        fallbackConfidence: 'low',
        notes,
        normalizeValue: (value, issueNotes) => {
          const text = normalizeTextValue(value)
          if (!text) {
            issueNotes.push('Bottle name was empty or missing.')
            return null
          }
          return text
        },
      }),
      vintage: normalizeAnalysisField({
        input: identity.vintage,
        path: 'identity.vintage',
        fallbackConfidence: 'low',
        notes,
        normalizeValue: (value, issueNotes) => normalizeVintageValue(value, issueNotes),
      }),
      beverage_category: normalizeAnalysisField({
        input: identity.beverage_category,
        path: 'identity.beverage_category',
        fallbackConfidence: 'low',
        notes,
        normalizeValue: (value, issueNotes) => {
          const map: Record<string, (typeof beverageCategorySchema)['options'][number]> = {
            stillwine: 'still_wine',
            still_wine: 'still_wine',
            redwine: 'still_wine',
            whitewine: 'still_wine',
            rosewine: 'still_wine',
            wine: 'still_wine',
            sparkling: 'sparkling_wine',
            sparklingwine: 'sparkling_wine',
            sparkling_wine: 'sparkling_wine',
            champagne: 'champagne',
            champ: 'champagne',
            sake: 'sake',
            beer: 'beer',
            spirits: 'spirits',
            spirit: 'spirits',
            other: 'other',
          }

          const normalizedValue = normalizeEnumValue(
            value,
            map,
            null,
            issueNotes,
            'identity.beverage_category'
          )

          if (!normalizedValue) {
            issueNotes.push('Beverage category was missing or unrecognized.')
          }

          return normalizedValue
        },
      }),
    },
    details: {
      region_country: normalizeAnalysisField({
        input: details.region_country,
        path: 'details.region_country',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value) => normalizeTextValue(value),
      }),
      grape_varietal_style: normalizeAnalysisField({
        input: details.grape_varietal_style,
        path: 'details.grape_varietal_style',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value) => normalizeTextValue(value),
      }),
      value_band: normalizeAnalysisField({
        input: details.value_band,
        path: 'details.value_band',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value, issueNotes) => {
          const map: Record<string, (typeof valueBandSchema)['options'][number]> = {
            everyday: 'everyday',
            daily: 'everyday',
            budget: 'everyday',
            affordable: 'everyday',
            casual: 'nice_casual',
            nicecasual: 'nice_casual',
            nice_casual: 'nice_casual',
            midrange: 'nice_casual',
            nicedinnergift: 'nice_dinner_gift',
            nice_dinner_gift: 'nice_dinner_gift',
            gift: 'nice_dinner_gift',
            special: 'special',
            specialoccasion: 'special',
            veryspecial: 'very_special',
            very_special: 'very_special',
            reserve: 'very_special',
            cellar: 'very_special',
            unknown: 'unknown',
          }

          return normalizeEnumValue(value, map, 'unknown', issueNotes, 'details.value_band')
        },
      }),
      drink_window_status: normalizeAnalysisField({
        input: details.drink_window_status,
        path: 'details.drink_window_status',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value, issueNotes) => {
          const map: Record<string, (typeof drinkWindowStatusSchema)['options'][number]> = {
            drinknow: 'drink_now',
            drink_now: 'drink_now',
            now: 'drink_now',
            ready: 'drink_now',
            drinksoon: 'drink_soon',
            drink_soon: 'drink_soon',
            soon: 'drink_soon',
            hold: 'hold',
            wait: 'hold',
            cellar: 'hold',
            pastpeak: 'past_peak',
            past_peak: 'past_peak',
            overthehill: 'past_peak',
            unknown: 'unknown',
          }

          return normalizeEnumValue(value, map, 'unknown', issueNotes, 'details.drink_window_status')
        },
      }),
      drink_window_note: normalizeAnalysisField({
        input: details.drink_window_note,
        path: 'details.drink_window_note',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value) => normalizeTextValue(value),
      }),
      serving_notes: normalizeAnalysisField({
        input: details.serving_notes,
        path: 'details.serving_notes',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value) => normalizeTextValue(value),
      }),
      food_pairings: normalizeArrayField({
        input: details.food_pairings,
        path: 'details.food_pairings',
        fallbackConfidence: 'medium',
        notes,
      }),
      good_for_tags: normalizeArrayField({
        input: details.good_for_tags,
        path: 'details.good_for_tags',
        fallbackConfidence: 'medium',
        notes,
      }),
      plain_english_take: normalizeAnalysisField({
        input: details.plain_english_take,
        path: 'details.plain_english_take',
        fallbackConfidence: 'medium',
        notes,
        normalizeValue: (value) => normalizeTextValue(value),
      }),
    },
    import_sticker_notes: normalizeAnalysisField({
      input: source.import_sticker_notes,
      path: 'import_sticker_notes',
      fallbackConfidence: 'medium',
      notes,
      normalizeValue: (value) => normalizeTextValue(value),
    }),
    warnings: normalizeListValue(source.warnings, notes, 'warnings'),
    confidence_summary: null as unknown as DraftAnalysis['confidence_summary'],
    needs_confirmation: null as unknown as DraftAnalysis['needs_confirmation'],
  }

  normalized.confidence_summary = buildConfidenceSummary(normalized.identity, notes)
  normalized.needs_confirmation = {
    producer: needsConfirmation(normalized.identity.producer),
    bottle_name: needsConfirmation(normalized.identity.bottle_name),
    vintage: needsConfirmation(normalized.identity.vintage),
    beverage_category: needsConfirmation(normalized.identity.beverage_category),
  }

  return { data: normalized, notes }
}

function topLevelFieldFromPath(path: Array<string | number>) {
  for (const segment of path) {
    if (typeof segment === 'string' && draftAnalysisTopLevelFields.has(segment)) {
      return segment
    }
  }

  return path
    .filter((segment): segment is string => typeof segment === 'string')
    .join('.')
}

function describeExpectedFromIssue(issue: z.ZodIssue) {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      return `${issue.expected}${issue.expected === 'array' ? ' of strings' : ''}`
    case z.ZodIssueCode.invalid_enum_value:
      return `one of ${(issue.options ?? []).join(', ')}`
    case z.ZodIssueCode.too_small:
      return issue.type === 'array' ? 'a non-empty array' : `at least ${issue.minimum}`
    case z.ZodIssueCode.too_big:
      return `no more than ${issue.maximum}`
    case z.ZodIssueCode.invalid_string:
      return typeof issue.validation === 'string' ? issue.validation : JSON.stringify(issue.validation)
    default:
      return issue.code
  }
}

export function summarizeDraftAnalysisValidationError(
  error: z.ZodError,
  candidate: unknown
): DraftAnalysisValidationSummary {
  const issues = error.issues.map((issue) => {
    const path = issue.path.join('.')
    const field = topLevelFieldFromPath(issue.path)
    const received = summarizePrimitive(getValueAtPath(candidate, issue.path))

    return {
      path: field || path,
      expected: describeExpectedFromIssue(issue),
      received,
      message: issue.message,
    }
  })

  const failedFields = [...new Set(error.issues.map((issue) => topLevelFieldFromPath(issue.path)).filter(Boolean))]
  return { failedFields, issues }
}

export function formatDraftAnalysisValidationSummary(summary: DraftAnalysisValidationSummary) {
  return JSON.stringify(summary, null, 2)
}

export function buildDraftAnalysisValidationMessage(summary: DraftAnalysisValidationSummary) {
  const failedFields = summary.failedFields.length > 0 ? summary.failedFields.join(', ') : 'unknown fields'
  return `Model output did not match the expected schema. Failed fields: ${failedFields}. Please retry or switch to manual entry.`
}

function getValueAtPath(value: unknown, path: Array<string | number>) {
  let current: unknown = value

  for (const segment of path) {
    if (current === null || current === undefined) {
      return current
    }

    if (typeof segment === 'number') {
      if (!Array.isArray(current)) {
        return undefined
      }

      current = current[segment]
      continue
    }

    if (typeof current !== 'object') {
      return undefined
    }

    current = (current as Record<string, unknown>)[segment]
  }

  return current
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

    if (typeof node.json === 'string') {
      chunks.push(node.json)
    }

    if (typeof node.arguments === 'string') {
      chunks.push(node.arguments)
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

function collectStructuredObjectCandidate(value: unknown): unknown | null {
  const seen = new WeakSet<object>()

  const visit = (input: unknown): unknown | null => {
    if (!input || typeof input !== 'object') {
      return null
    }

    if (seen.has(input as object)) {
      return null
    }

    seen.add(input as object)

    if (Array.isArray(input)) {
      for (const item of input) {
        const found = visit(item)
        if (found) {
          return found
        }
      }

      return null
    }

    const node = input as Record<string, unknown>

    for (const key of ['output_parsed', 'parsed', 'structured_output']) {
      const candidate = node[key]
      if (candidate && typeof candidate === 'object') {
        return candidate
      }
    }

    const jsonCandidate = node.json
    if (jsonCandidate && typeof jsonCandidate === 'object') {
      return jsonCandidate
    }

    const directTextCandidate = node.text
    if (typeof directTextCandidate === 'string' && directTextCandidate.trim()) {
      const cleaned = stripJsonCodeFence(directTextCandidate)

      if (cleaned.startsWith('{') || cleaned.startsWith('[')) {
        try {
          return JSON.parse(cleaned)
        } catch {
          // fall through and keep walking the response
        }
      }
    }

    for (const key of ['output', 'content']) {
      const next = node[key]

      if (Array.isArray(next)) {
        for (const item of next) {
          const found = visit(item)
          if (found) {
            return found
          }
        }
      }
    }

    return null
  }

  return visit(value)
}

function collectOutputItemTypes(value: unknown) {
  const seen = new WeakSet<object>()
  const itemTypes = new Set<string>()

  const visit = (input: unknown) => {
    if (!input || typeof input !== 'object') {
      return
    }

    if (seen.has(input as object)) {
      return
    }

    seen.add(input as object)

    if (Array.isArray(input)) {
      input.forEach(visit)
      return
    }

    const node = input as Record<string, unknown>

    if (typeof node.type === 'string') {
      itemTypes.add(node.type)
    }

    if (Array.isArray(node.output)) {
      node.output.forEach(visit)
    }

    if (Array.isArray(node.content)) {
      node.content.forEach(visit)
    }
  }

  visit(value)
  return [...itemTypes]
}

export function summarizeOpenAIResponse(payload: unknown): OpenAIResponseSummary {
  if (!payload || typeof payload !== 'object') {
    return {
      id: null,
      status: null,
      model: null,
      topLevelKeys: [],
      outputItemTypes: [],
      hasOutputText: false,
      hasRefusal: false,
      errorCode: null,
      errorMessage: null,
      incompleteReason: null,
    }
  }

  const record = payload as Record<string, unknown>
  const errorRecord =
    record.error && typeof record.error === 'object' ? (record.error as Record<string, unknown>) : null
  const incompleteDetails =
    record.incomplete_details && typeof record.incomplete_details === 'object'
      ? (record.incomplete_details as Record<string, unknown>)
      : null
  const outputItemTypes = collectOutputItemTypes(record.output)

  return {
    id: typeof record.id === 'string' ? record.id : null,
    status: typeof record.status === 'string' ? record.status : null,
    model: typeof record.model === 'string' ? record.model : null,
    topLevelKeys: Object.keys(record).sort(),
    outputItemTypes,
    hasOutputText:
      typeof record.output_text === 'string' && record.output_text.trim().length > 0,
    hasRefusal:
      outputItemTypes.includes('refusal') ||
      outputItemTypes.includes('message.refusal') ||
      Boolean(record.refusal) ||
      Boolean(incompleteDetails?.reason === 'content_filter'),
    errorCode: errorRecord && typeof errorRecord.code === 'string' ? errorRecord.code : null,
    errorMessage:
      errorRecord && typeof errorRecord.message === 'string' ? errorRecord.message : null,
    incompleteReason:
      incompleteDetails && typeof incompleteDetails.reason === 'string'
        ? incompleteDetails.reason
        : null,
  }
}

export function formatOpenAIResponseSummary(summary: OpenAIResponseSummary) {
  return JSON.stringify(summary, null, 2)
}

export function getOpenAIAnalysisErrorMessage(summary: OpenAIResponseSummary, fallback = 'Analysis failed.') {
  if (summary.errorMessage) {
    return `OpenAI request failed: ${summary.errorMessage}`
  }

  if (summary.incompleteReason === 'content_filter' || summary.hasRefusal) {
    return 'Model returned a refusal or was unable to analyze the images.'
  }

  if (summary.incompleteReason && summary.incompleteReason !== 'unknown') {
    return `Model returned incomplete output (${summary.incompleteReason}).`
  }

  if (!summary.outputItemTypes.length && !summary.hasOutputText) {
    return 'Model returned no usable structured output.'
  }

  return fallback
}

export function extractStructuredObjectFromOpenAIResponse(payload: unknown) {
  return collectStructuredObjectCandidate(payload)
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
    'Use this exact shape: { identity: { producer: { value, confidence, notes, ambiguous }, bottle_name: { value, confidence, notes, ambiguous }, vintage: { value, confidence, notes, ambiguous }, beverage_category: { value, confidence, notes, ambiguous } }, details: { region_country: { value, confidence, notes, ambiguous }, grape_varietal_style: { value, confidence, notes, ambiguous }, value_band: { value, confidence, notes, ambiguous }, drink_window_status: { value, confidence, notes, ambiguous }, drink_window_note: { value, confidence, notes, ambiguous }, serving_notes: { value, confidence, notes, ambiguous }, food_pairings: { value, confidence, notes, ambiguous }, good_for_tags: { value, confidence, notes, ambiguous }, plain_english_take: { value, confidence, notes, ambiguous } }, import_sticker_notes: { value, confidence, notes, ambiguous }, warnings: [], confidence_summary: { overall, notes: [] }, needs_confirmation: { producer, bottle_name, vintage, beverage_category } }.',
    'For every field wrapper, set confidence to one of: high, medium, low, unknown.',
    'If a critical identity field is uncertain or ambiguous, set needs_confirmation for that field to true.',
    'Use beverage_category from: still_wine, sparkling_wine, champagne, sake, beer, spirits, other.',
    'Use value_band from: everyday, nice_casual, nice_dinner_gift, special, very_special, unknown.',
    'Use drink_window_status from: drink_now, drink_soon, hold, past_peak, unknown.',
    'For food_pairings and good_for_tags, return JSON arrays of short strings, not comma-separated strings.',
    'Prefer canonical tags like Beef, Lamb, Pork, BBQ, Roast meats, Pasta, Cheese, Seafood, Spicy food, Dessert, Dinner, Casual dinner, Nice dinner, Special occasion, Gift, Celebration, Winter, Decant, Chill, Full-bodied, Light-bodied, Aged, Cellarable.',
    'Keep all text compact: plain_english_take 1 to 3 short sentences max, drink_window_note and serving_notes to one short sentence, warnings concise, and confidence_summary.notes to at most 3 short bullets.',
    'Keep arrays short: 3 to 6 food pairings or tags max, with the shortest useful labels.',
    'If the bottle is non-vintage, set vintage.value to null and note that it is NV or non-vintage.',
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
