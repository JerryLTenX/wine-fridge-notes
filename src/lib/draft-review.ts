import { z } from 'zod'

import {
  beverageCategorySchema,
  drinkWindowStatusSchema,
  giftSafetySchema,
  shelfPositionSchema,
  sourceTypeSchema,
  valueBandSchema,
  zoneSchema,
} from '@/lib/inventory'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import type { DraftAnalysis } from '@/lib/draft-analysis'

const optionalText = (max: number) =>
  z.preprocess(
    (value) => {
      if (value === '' || value === null || value === undefined) {
        return undefined
      }

      return typeof value === 'string' ? value.trim() : value
    },
    z.string().max(max).optional()
  )

const optionalDate = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) {
      return undefined
    }

    return value
  },
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD date format.')
    .optional()
)

const optionalYear = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) {
      return undefined
    }

    return value
  },
  z
    .coerce.number()
    .int('Vintage must be a whole year.')
    .min(1800, 'Vintage looks too early.')
    .max(2200, 'Vintage looks too late.')
    .optional()
)

function splitTextareaList(value: string | null | undefined) {
  return (value ?? '')
    .split(/\r?\n|,/)
    .map((entry) => entry.trim())
    .filter(Boolean)
}

function readCheckbox(value: FormDataEntryValue | null) {
  return value === 'on' || value === 'true' || value === '1'
}

function readText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

export const draftReviewSubmissionSchema = z.object({
  producer: z.string().trim().min(1, 'Producer is required.').max(255),
  bottle_name: z.string().trim().min(1, 'Bottle name is required.').max(255),
  vintage: optionalYear,
  beverage_category: beverageCategorySchema,
  region_country: optionalText(255),
  grape_varietal_style: optionalText(255),
  value_band: valueBandSchema.nullable(),
  drink_window_status: drinkWindowStatusSchema.nullable(),
  drink_window_note: optionalText(2000),
  serving_notes: optionalText(2000),
  food_pairings: z.array(z.string().trim().min(1).max(120)),
  good_for_tags: z.array(z.string().trim().min(1).max(120)),
  plain_english_take: optionalText(2000),
  notes: optionalText(2000),
  favorite: z.boolean().default(false),
  quantity: z.coerce.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.'),
  zone: zoneSchema,
  shelf: z.string().trim().min(1, 'Shelf is required.').max(255),
  position: shelfPositionSchema.optional().nullable(),
  location_note: optionalText(255),
  source_type: sourceTypeSchema,
  source_person_or_place: optionalText(255),
  occasion: optionalText(255),
  acquired_at: optionalDate,
  provenance_note: optionalText(2000),
  social_note: optionalText(2000),
  gift_safety: giftSafetySchema,
  confirm_producer: z.boolean().default(false),
  confirm_bottle_name: z.boolean().default(false),
  confirm_vintage: z.boolean().default(false),
  confirm_beverage_category: z.boolean().default(false),
})

export type DraftReviewSubmission = z.infer<typeof draftReviewSubmissionSchema>

export type DraftReviewFormDefaults = {
  producer: string
  bottle_name: string
  vintage: string
  beverage_category: string
  region_country: string
  grape_varietal_style: string
  value_band: string
  drink_window_status: string
  drink_window_note: string
  serving_notes: string
  food_pairings: string
  good_for_tags: string
  plain_english_take: string
  import_sticker_notes: string
}

export function parseDraftReviewSubmission(formData: FormData) {
  return draftReviewSubmissionSchema.safeParse({
    producer: readText(formData.get('producer')),
    bottle_name: readText(formData.get('bottle_name')),
    vintage: readText(formData.get('vintage')),
    beverage_category: readText(formData.get('beverage_category')),
    region_country: readText(formData.get('region_country')),
    grape_varietal_style: readText(formData.get('grape_varietal_style')),
    value_band: readText(formData.get('value_band')) || null,
    drink_window_status: readText(formData.get('drink_window_status')) || null,
    drink_window_note: readText(formData.get('drink_window_note')),
    serving_notes: readText(formData.get('serving_notes')),
    food_pairings: splitTextareaList(readText(formData.get('food_pairings'))),
    good_for_tags: splitTextareaList(readText(formData.get('good_for_tags'))),
    plain_english_take: readText(formData.get('plain_english_take')),
    notes: readText(formData.get('notes')),
    favorite: readCheckbox(formData.get('favorite')),
    quantity: readText(formData.get('quantity')),
    zone: readText(formData.get('zone')),
    shelf: readText(formData.get('shelf')),
    position: readText(formData.get('position')) || null,
    location_note: readText(formData.get('location_note')),
    source_type: readText(formData.get('source_type')),
    source_person_or_place: readText(formData.get('source_person_or_place')),
    occasion: readText(formData.get('occasion')),
    acquired_at: readText(formData.get('acquired_at')),
    provenance_note: readText(formData.get('provenance_note')),
    social_note: readText(formData.get('social_note')),
    gift_safety: readText(formData.get('gift_safety')),
    confirm_producer: readCheckbox(formData.get('confirm_producer')),
    confirm_bottle_name: readCheckbox(formData.get('confirm_bottle_name')),
    confirm_vintage: readCheckbox(formData.get('confirm_vintage')),
    confirm_beverage_category: readCheckbox(formData.get('confirm_beverage_category')),
  })
}

export type DraftReviewSaveResult = {
  bottle_id: string
  lot_id: string
}

function normalizedText(value: string | number | null | undefined) {
  if (value === null || value === undefined) {
    return ''
  }

  return String(value).trim().toLowerCase()
}

export function criticalFieldNeedsConfirmation(
  analysis: DraftAnalysis | null | undefined,
  submission: DraftReviewSubmission
) {
  const identity = analysis?.identity

  const producerMatches = normalizedText(identity?.producer.value) === normalizedText(submission.producer)
  const bottleNameMatches = normalizedText(identity?.bottle_name.value) === normalizedText(submission.bottle_name)
  const vintageMatches = normalizedText(identity?.vintage.value) === normalizedText(submission.vintage ?? null)
  const categoryMatches =
    normalizedText(identity?.beverage_category.value) === normalizedText(submission.beverage_category)

  return {
    producer: analysis?.needs_confirmation?.producer ? !submission.confirm_producer && producerMatches : false,
    bottle_name: analysis?.needs_confirmation?.bottle_name ? !submission.confirm_bottle_name && bottleNameMatches : false,
    vintage: analysis?.needs_confirmation?.vintage ? !submission.confirm_vintage && vintageMatches : false,
    beverage_category: analysis?.needs_confirmation?.beverage_category
      ? !submission.confirm_beverage_category && categoryMatches
      : false,
  }
}

export async function saveAnalyzedDraftToInventory({
  householdId,
  draftId,
  profile,
  lot,
}: {
  householdId: string
  draftId: string
  profile: {
    producer: string
    bottle_name: string
    vintage: number | null
    beverage_category: z.infer<typeof beverageCategorySchema>
    value_band: z.infer<typeof valueBandSchema> | null
    drink_window_status: z.infer<typeof drinkWindowStatusSchema> | null
    drink_window_note: string | null
    serving_notes: string | null
    food_pairings: string[] | null
    good_for_tags: string[] | null
    plain_english_take: string | null
    region_country: string | null
    grape_varietal_style: string | null
    favorite: boolean
    notes: string | null
  }
  lot: {
    quantity: number
    zone: z.infer<typeof zoneSchema>
    shelf: string
    position: z.infer<typeof shelfPositionSchema> | null
    location_note: string | null
    source_type: z.infer<typeof sourceTypeSchema>
    source_person_or_place: string | null
    occasion: string | null
    acquired_at: string | null
    provenance_note: string | null
    social_note: string | null
    gift_safety: z.infer<typeof giftSafetySchema>
  }
}): Promise<DraftReviewSaveResult> {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase.rpc('save_draft_to_inventory', {
    p_household_id: householdId,
    p_draft_id: draftId,
    p_profile: profile,
    p_lot: lot,
  })

  if (error) {
    throw new Error(`Failed to save draft: ${error.message}`)
  }

  const firstRow = Array.isArray(data) ? data[0] : null

  if (!firstRow?.bottle_profile_id || !firstRow?.first_lot_id) {
    throw new Error('The draft could not be saved.')
  }

  return {
    bottle_id: firstRow.bottle_profile_id as string,
    lot_id: firstRow.first_lot_id as string,
  }
}
