import { z } from 'zod'

import {
  getBottlePhotoReadUrl,
  type PhotoRole,
  photoRoleValues,
} from '@/lib/bottle-photos'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export const beverageCategoryValues = [
  'still_wine',
  'sparkling_wine',
  'champagne',
  'sake',
  'beer',
  'spirits',
  'other',
] as const

export const valueBandValues = [
  'everyday',
  'nice_casual',
  'nice_dinner_gift',
  'special',
  'very_special',
  'unknown',
] as const

export const drinkWindowStatusValues = [
  'drink_now',
  'drink_soon',
  'hold',
  'past_peak',
  'unknown',
] as const

export const zoneValues = ['upper', 'lower'] as const
export const shelfPositionValues = ['left', 'center', 'right'] as const
export const sourceTypeValues = [
  'bought',
  'gift',
  'restaurant',
  'trip',
  'unknown',
] as const
export const giftSafetyValues = [
  'safe',
  'check_provenance',
  'do_not_gift',
  'unknown',
] as const

export { photoRoleValues }

export const beverageCategorySchema = z.enum(beverageCategoryValues)
export const valueBandSchema = z.enum(valueBandValues)
export const drinkWindowStatusSchema = z.enum(drinkWindowStatusValues)
export const zoneSchema = z.enum(zoneValues)
export const shelfPositionSchema = z.enum(shelfPositionValues)
export const sourceTypeSchema = z.enum(sourceTypeValues)
export const giftSafetySchema = z.enum(giftSafetyValues)

const optionalShelfPositionSchema = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) {
      return undefined
    }

    return value
  },
  shelfPositionSchema.optional()
)

const optionalYearSchema = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) {
      return undefined
    }

    return value
  },
  z
    .coerce
    .number()
    .int('Vintage must be a whole year.')
    .min(1800, 'Vintage looks too early.')
    .max(2200, 'Vintage looks too late.')
    .optional()
)

const optionalDateSchema = z.preprocess(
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

const optionalTrimmedText = (max: number) =>
  z.preprocess(
    (value) => {
      if (value === '' || value === null || value === undefined) {
        return undefined
      }

      return typeof value === 'string' ? value.trim() : value
    },
    z.string().max(max).optional()
  )

const optionalEnumValue = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (value) => {
      if (value === '' || value === null || value === undefined) {
        return undefined
      }

      return value
    },
    schema.optional()
  )

const textListSchema = (max: number) =>
  z.preprocess(
    (value) => {
      if (value === '' || value === null || value === undefined) {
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
    },
    z.array(z.string().trim().min(1).max(max)).default([])
  )

export const bottleProfileCreateSchema = z.object({
  producer: z.string().trim().min(1, 'Producer is required.').max(255),
  bottle_name: z.string().trim().min(1, 'Bottle name is required.').max(255),
  vintage: optionalYearSchema,
  beverage_category: beverageCategorySchema,
  region_country: optionalTrimmedText(255),
  grape_varietal_style: optionalTrimmedText(255),
  favorite: z.boolean().optional().default(false),
  notes: optionalTrimmedText(2000),
})

export const bottleProfileUpdateSchema = bottleProfileCreateSchema.extend({
  value_band: optionalEnumValue(valueBandSchema),
  drink_window_status: optionalEnumValue(drinkWindowStatusSchema),
  drink_window_note: optionalTrimmedText(2000),
  serving_notes: optionalTrimmedText(2000),
  food_pairings: textListSchema(120),
  good_for_tags: textListSchema(120),
  plain_english_take: optionalTrimmedText(2000),
})

export const bottleGuidanceUpdateSchema = z.object({
  value_band: optionalEnumValue(valueBandSchema),
  drink_window_status: optionalEnumValue(drinkWindowStatusSchema),
  drink_window_note: optionalTrimmedText(2000),
  serving_notes: optionalTrimmedText(2000),
  food_pairings: textListSchema(120),
  good_for_tags: textListSchema(120),
  plain_english_take: optionalTrimmedText(2000),
})

export const inventoryLotCreateSchema = z.object({
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number.')
    .min(1, 'Quantity must be at least 1.'),
  zone: zoneSchema,
  shelf: z.string().trim().min(1, 'Shelf is required.').max(255),
  position: optionalShelfPositionSchema,
  location_note: optionalTrimmedText(255),
  source_type: sourceTypeSchema,
  source_person_or_place: optionalTrimmedText(255),
  occasion: optionalTrimmedText(255),
  acquired_at: optionalDateSchema,
  provenance_note: optionalTrimmedText(2000),
  social_note: optionalTrimmedText(2000),
  gift_safety: giftSafetySchema,
})

export const inventoryLotUpdateSchema = z.object({
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number.')
    .min(0, 'Quantity cannot be negative.'),
  zone: zoneSchema,
  shelf: z.string().trim().min(1, 'Shelf is required.').max(255),
  position: optionalShelfPositionSchema,
  location_note: optionalTrimmedText(255),
  source_type: sourceTypeSchema,
  source_person_or_place: optionalTrimmedText(255),
  occasion: optionalTrimmedText(255),
  acquired_at: optionalDateSchema,
  provenance_note: optionalTrimmedText(2000),
  social_note: optionalTrimmedText(2000),
  gift_safety: giftSafetySchema,
})

export type BottleProfileFormValues = z.infer<typeof bottleProfileCreateSchema>
export type BottleProfileUpdateFormValues = z.infer<typeof bottleProfileUpdateSchema>
export type BottleGuidanceUpdateValues = z.infer<typeof bottleGuidanceUpdateSchema>
export type InventoryLotFormValues = z.infer<typeof inventoryLotCreateSchema>

export type BottleProfileRecord = {
  id: string
  household_id: string
  producer: string
  bottle_name: string
  vintage: number | null
  beverage_category: (typeof beverageCategoryValues)[number]
  value_band: (typeof valueBandValues)[number] | null
  drink_window_status: (typeof drinkWindowStatusValues)[number] | null
  drink_window_note: string | null
  serving_notes: string | null
  food_pairings: string[] | null
  good_for_tags: string[] | null
  plain_english_take: string | null
  region_country: string | null
  grape_varietal_style: string | null
  favorite: boolean
  notes: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type InventoryLotRecord = {
  id: string
  household_id: string
  bottle_profile_id: string
  quantity: number
  zone: (typeof zoneValues)[number]
  shelf: string
  position: (typeof shelfPositionValues)[number] | null
  location_note: string | null
  source_type: (typeof sourceTypeValues)[number]
  source_person_or_place: string | null
  occasion: string | null
  acquired_at: string | null
  provenance_note: string | null
  social_note: string | null
  gift_safety: (typeof giftSafetyValues)[number]
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type BottlePhotoRecord = {
  id: string
  household_id: string
  bottle_profile_id: string
  photo_role: PhotoRole
  storage_path: string
  mime_type: string
  byte_size: number | null
  width: number | null
  height: number | null
  sort_order: number
  caption: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type BottlePhotoView = BottlePhotoRecord & {
  signed_url: string | null
}

export type BottleSummary = BottleProfileRecord & {
  active_quantity: number
  active_lot_count: number
  lots: InventoryLotRecord[]
  photo_count: number
  cover_photo: BottlePhotoView | null
}

export type BottleDetail = BottleProfileRecord & {
  active_quantity: number
  active_lot_count: number
  lots: InventoryLotRecord[]
  photos: BottlePhotoView[]
  cover_photo: BottlePhotoView | null
}

export function normalizeOptionalText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

export function displayVintage(vintage: number | null) {
  return vintage ? `${vintage}` : 'Vintage unknown'
}

export function formatValueBandLabel(
  value: (typeof valueBandValues)[number] | null | undefined
) {
  switch (value) {
    case 'everyday':
      return 'Everyday'
    case 'nice_casual':
      return 'Nice casual'
    case 'nice_dinner_gift':
      return 'Nice dinner / gift'
    case 'special':
      return 'Special'
    case 'very_special':
      return 'Very special'
    default:
      return 'Unknown value'
  }
}

export function formatDrinkWindowStatusLabel(
  value: (typeof drinkWindowStatusValues)[number] | null | undefined
) {
  switch (value) {
    case 'drink_now':
      return 'In window'
    case 'drink_soon':
      return 'Nearing peak'
    case 'hold':
      return 'Hold'
    case 'past_peak':
      return 'Past peak'
    default:
      return 'Window unknown'
  }
}

export type DecisionTagCategory =
  | 'food'
  | 'occasion'
  | 'serving_style'
  | 'generic'
  | 'unknown'

export type DecisionTagDisplay = {
  label: string
  category: DecisionTagCategory
}

function normalizeDecisionTagKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function titleCaseDecisionTag(value: string) {
  return value
    .split(' ')
    .map((word) => {
      if (word === 'bbq') {
        return 'BBQ'
      }

      if (!word) {
        return word
      }

      return `${word[0].toUpperCase()}${word.slice(1)}`
    })
    .join(' ')
}

function decisionTagLabelFromKey(key: string) {
  const compactKey = key.replace(/\s+/g, ' ').trim()

  switch (compactKey) {
    case 'special dinner':
    case 'special occassion':
    case 'special occasion':
    case 'special occasions':
      return { label: 'Special occasion', category: 'occasion' as const }
    case 'pairing red meat':
    case 'red meat':
    case 'beef':
    case 'steak':
    case 'braised beef':
      return { label: 'Beef', category: 'food' as const }
    case 'bbq':
    case 'barbecue':
    case 'grilled meats':
      return { label: 'BBQ', category: 'food' as const }
    case 'decant':
    case 'decanting':
      return { label: 'Decant', category: 'serving_style' as const }
    case 'mature drinking':
    case 'aged':
    case 'aging':
      return { label: 'Aged', category: 'serving_style' as const }
    case 'aging potential':
    case 'cellaring':
    case 'cellarable':
      return { label: 'Cellarable', category: 'serving_style' as const }
    case 'full bodied':
    case 'full-bodied':
    case 'bold':
      return { label: 'Full-bodied', category: 'serving_style' as const }
    case 'light bodied':
    case 'light-bodied':
    case 'light':
      return { label: 'Light-bodied', category: 'serving_style' as const }
    case 'gift':
    case 'gifting':
      return { label: 'Gift', category: 'occasion' as const }
    case 'dinner':
    case 'dinner party':
      return { label: 'Dinner', category: 'occasion' as const }
    case 'casual dinner':
      return { label: 'Casual dinner', category: 'occasion' as const }
    case 'nice dinner':
      return { label: 'Nice dinner', category: 'occasion' as const }
    case 'celebration':
    case 'celebratory':
      return { label: 'Celebration', category: 'occasion' as const }
    case 'winter':
    case 'cold weather':
      return { label: 'Winter', category: 'occasion' as const }
    case 'cheese':
      return { label: 'Cheese', category: 'food' as const }
    case 'pasta':
      return { label: 'Pasta', category: 'food' as const }
    case 'seafood':
      return { label: 'Seafood', category: 'food' as const }
    case 'spicy food':
      return { label: 'Spicy food', category: 'food' as const }
    case 'dessert':
      return { label: 'Dessert', category: 'food' as const }
    case 'roast meats':
      return { label: 'Roast meats', category: 'food' as const }
    case 'lamb':
      return { label: 'Lamb', category: 'food' as const }
    case 'pork':
      return { label: 'Pork', category: 'food' as const }
    case 'chill':
    case 'chilled':
      return { label: 'Chill', category: 'serving_style' as const }
    default:
      return null
  }
}

export function normalizeDecisionTag(value: string): DecisionTagDisplay | null {
  const key = normalizeDecisionTagKey(value)

  if (!key) {
    return null
  }

  const canonical = decisionTagLabelFromKey(key)

  if (canonical) {
    return canonical
  }

  return {
    label: titleCaseDecisionTag(key),
    category: 'generic',
  }
}

export function decisionTagToneClassName(category: DecisionTagCategory) {
  switch (category) {
    case 'food':
      return 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100'
    case 'occasion':
      return 'border-amber-400/20 bg-amber-400/10 text-amber-100'
    case 'serving_style':
      return 'border-sky-400/20 bg-sky-400/10 text-sky-100'
    case 'generic':
      return 'border-slate-700 bg-slate-950/80 text-slate-200'
    case 'unknown':
      return 'border-slate-700 bg-slate-950/80 text-slate-400'
  }
}

export function buildDecisionTags(
  bottle: Pick<BottleProfileRecord, 'food_pairings' | 'good_for_tags'>,
  limit = 4
) {
  const prioritizedTags = [
    ...(bottle.good_for_tags ?? []),
    ...(bottle.food_pairings ?? []),
  ]
    .map((tag) => normalizeDecisionTag(tag))
    .filter((tag): tag is DecisionTagDisplay => Boolean(tag))

  const uniqueTags = Array.from(new Map(prioritizedTags.map((tag) => [tag.label.toLowerCase(), tag])).values())

  return {
    tags: uniqueTags.slice(0, limit),
    moreCount: Math.max(0, uniqueTags.length - limit),
  }
}

export function normalizeTextList(value: string[] | null | undefined) {
  if (!value || value.length === 0) {
    return null
  }

  const cleaned = value.map((item) => item.trim()).filter((item) => item.length > 0)

  return cleaned.length > 0 ? cleaned : null
}

export function buildLocationLabel(
  lot: Pick<InventoryLotRecord, 'zone' | 'shelf' | 'position' | 'location_note'>
) {
  const zoneLabel = lot.zone === 'upper' ? 'Upper' : 'Lower'
  const shelfLabel = lot.shelf.trim()
  const positionLabel = lot.position ? `, ${lot.position}` : ''
  const noteLabel = lot.location_note ? ` - ${lot.location_note}` : ''

  return `${zoneLabel} shelf ${shelfLabel}${positionLabel}${noteLabel}`
}

export function buildCompactLocationLabel(
  lot: Pick<InventoryLotRecord, 'zone' | 'shelf' | 'position'>
) {
  const zoneLabel = lot.zone === 'upper' ? 'Upper' : 'Lower'
  const shelfLabel = lot.shelf.trim()
  const positionLabel = lot.position ? `, ${lot.position}` : ''

  return `${zoneLabel} shelf ${shelfLabel}${positionLabel}`
}

// TODO(backlog): cellar/fridge zone temperature settings could refine future drink-window guidance.

function mapBottleProfile(row: BottleProfileRecord): BottleProfileRecord {
  return row
}

function mapLot(row: InventoryLotRecord): InventoryLotRecord {
  return row
}

function mapPhoto(row: BottlePhotoRecord): BottlePhotoRecord {
  return row
}

function sortPhotosByPriority(photos: BottlePhotoRecord[]) {
  return [...photos].sort((left, right) => {
    if (left.sort_order !== right.sort_order) {
      return left.sort_order - right.sort_order
    }

    return left.created_at.localeCompare(right.created_at)
  })
}

function chooseCoverPhoto(photos: BottlePhotoRecord[]) {
  const orderedPhotos = sortPhotosByPriority(photos)

  return orderedPhotos.find((photo) => photo.photo_role === 'front_label') ?? orderedPhotos[0] ?? null
}

async function hydratePhotoView(photo: BottlePhotoRecord): Promise<BottlePhotoView> {
  return {
    ...photo,
    signed_url: await getBottlePhotoReadUrl(photo.storage_path),
  }
}

export async function getBottleSummaries(householdId: string): Promise<BottleSummary[]> {
  const supabase = getSupabaseServerClient()

  const [profilesResult, lotsResult, photosResult] = await Promise.all([
    supabase
      .from('bottle_profiles')
      .select('*')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('producer', { ascending: true })
      .order('bottle_name', { ascending: true }),
    supabase
      .from('inventory_lots')
      .select('*')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('zone', { ascending: true })
      .order('shelf', { ascending: true })
      .order('position', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true }),
    supabase
      .from('bottle_photos')
      .select('*')
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ])

  if (profilesResult.error) {
    throw new Error(`Failed to load bottle profiles: ${profilesResult.error.message}`)
  }

  if (lotsResult.error) {
    throw new Error(`Failed to load inventory lots: ${lotsResult.error.message}`)
  }

  if (photosResult.error) {
    throw new Error(`Failed to load bottle photos: ${photosResult.error.message}`)
  }

  const lotsByProfile = new Map<string, InventoryLotRecord[]>()
  const photosByProfile = new Map<string, BottlePhotoRecord[]>()

  for (const row of lotsResult.data ?? []) {
    const lot = mapLot(row as InventoryLotRecord)
    const existing = lotsByProfile.get(lot.bottle_profile_id) ?? []
    existing.push(lot)
    lotsByProfile.set(lot.bottle_profile_id, existing)
  }

  for (const row of photosResult.data ?? []) {
    const photo = mapPhoto(row as BottlePhotoRecord)
    const existing = photosByProfile.get(photo.bottle_profile_id) ?? []
    existing.push(photo)
    photosByProfile.set(photo.bottle_profile_id, existing)
  }

  return await Promise.all(
    (profilesResult.data ?? []).map(async (row) => {
      const profile = mapBottleProfile(row as BottleProfileRecord)
      const lots = lotsByProfile.get(profile.id) ?? []
      const photos = sortPhotosByPriority(photosByProfile.get(profile.id) ?? [])
      const coverPhoto = photos.length > 0 ? await hydratePhotoView(chooseCoverPhoto(photos)!) : null

      return {
        ...profile,
        active_quantity: lots.reduce((sum, lot) => sum + lot.quantity, 0),
        active_lot_count: lots.length,
        lots,
        photo_count: photos.length,
        cover_photo: coverPhoto,
      }
    })
  )
}

export async function getBottleDetail(
  householdId: string,
  bottleId: string
): Promise<BottleDetail | null> {
  const supabase = getSupabaseServerClient()

  const [profileResult, lotsResult, photosResult] = await Promise.all([
    supabase
      .from('bottle_profiles')
      .select('*')
      .eq('household_id', householdId)
      .eq('id', bottleId)
      .is('deleted_at', null)
      .maybeSingle(),
    supabase
      .from('inventory_lots')
      .select('*')
      .eq('household_id', householdId)
      .eq('bottle_profile_id', bottleId)
      .is('deleted_at', null)
      .order('zone', { ascending: true })
      .order('shelf', { ascending: true })
      .order('position', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true }),
    supabase
      .from('bottle_photos')
      .select('*')
      .eq('household_id', householdId)
      .eq('bottle_profile_id', bottleId)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ])

  if (profileResult.error) {
    throw new Error(`Failed to load bottle: ${profileResult.error.message}`)
  }

  if (!profileResult.data) {
    return null
  }

  if (lotsResult.error) {
    throw new Error(`Failed to load bottle lots: ${lotsResult.error.message}`)
  }

  if (photosResult.error) {
    throw new Error(`Failed to load bottle photos: ${photosResult.error.message}`)
  }

  const lots = (lotsResult.data ?? []).map((row) => mapLot(row as InventoryLotRecord))
  const photoViews = await Promise.all(
    sortPhotosByPriority((photosResult.data ?? []).map((row) => mapPhoto(row as BottlePhotoRecord))).map(
      async (photo) => hydratePhotoView(photo)
    )
  )

  return {
    ...mapBottleProfile(profileResult.data as BottleProfileRecord),
    active_quantity: lots.reduce((sum, lot) => sum + lot.quantity, 0),
    active_lot_count: lots.length,
    lots,
    photos: photoViews,
    cover_photo:
      photoViews.find((photo) => photo.photo_role === 'front_label') ?? photoViews[0] ?? null,
  }
}

export async function getLotById(householdId: string, lotId: string) {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('inventory_lots')
    .select('*')
    .eq('household_id', householdId)
    .eq('id', lotId)
    .is('deleted_at', null)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load lot: ${error.message}`)
  }

  return data ? (mapLot(data as InventoryLotRecord) as InventoryLotRecord) : null
}

export async function createBottleProfileWithFirstLot(
  householdId: string,
  profileInput: z.infer<typeof bottleProfileCreateSchema>,
  lotInput: z.infer<typeof inventoryLotCreateSchema>
) {
  const supabase = getSupabaseServerClient()

  const { data: profile, error: profileError } = await supabase
    .from('bottle_profiles')
    .insert({
      household_id: householdId,
      producer: profileInput.producer,
      bottle_name: profileInput.bottle_name,
      vintage: profileInput.vintage ?? null,
      beverage_category: profileInput.beverage_category,
      value_band: null,
      drink_window_status: null,
      drink_window_note: null,
      serving_notes: null,
      food_pairings: null,
      good_for_tags: null,
      plain_english_take: null,
      region_country: normalizeString(profileInput.region_country),
      grape_varietal_style: normalizeString(profileInput.grape_varietal_style),
      favorite: profileInput.favorite ?? false,
      notes: normalizeString(profileInput.notes),
    })
    .select('*')
    .single()

  if (profileError || !profile) {
    throw new Error(`Failed to create bottle profile: ${profileError?.message ?? 'Unknown error'}`)
  }

  const { error: lotError } = await supabase.from('inventory_lots').insert({
    household_id: householdId,
    bottle_profile_id: profile.id,
    quantity: lotInput.quantity,
    zone: lotInput.zone,
    shelf: lotInput.shelf,
    position: normalizeEnum(lotInput.position) ?? null,
    location_note: normalizeString(lotInput.location_note),
    source_type: lotInput.source_type,
    source_person_or_place: normalizeString(lotInput.source_person_or_place),
    occasion: normalizeString(lotInput.occasion),
    acquired_at: lotInput.acquired_at || null,
    provenance_note: normalizeString(lotInput.provenance_note),
    social_note: normalizeString(lotInput.social_note),
    gift_safety: lotInput.gift_safety,
  })

  if (lotError) {
    await supabase
      .from('bottle_profiles')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', profile.id)
      .eq('household_id', householdId)
    throw new Error(`Failed to create initial lot: ${lotError.message}`)
  }

  return profile.id as string
}

export async function updateBottleProfile(
  householdId: string,
  bottleId: string,
  profileInput: z.infer<typeof bottleProfileUpdateSchema>
) {
  const supabase = getSupabaseServerClient()
  const { error } = await supabase
    .from('bottle_profiles')
    .update({
      producer: profileInput.producer,
      bottle_name: profileInput.bottle_name,
      vintage: profileInput.vintage ?? null,
      beverage_category: profileInput.beverage_category,
      region_country: normalizeString(profileInput.region_country),
      grape_varietal_style: normalizeString(profileInput.grape_varietal_style),
      value_band: profileInput.value_band ?? null,
      drink_window_status: profileInput.drink_window_status ?? null,
      drink_window_note: normalizeString(profileInput.drink_window_note),
      serving_notes: normalizeString(profileInput.serving_notes),
      food_pairings: normalizeTextList(profileInput.food_pairings),
      good_for_tags: normalizeTextList(profileInput.good_for_tags),
      plain_english_take: normalizeString(profileInput.plain_english_take),
      favorite: profileInput.favorite ?? false,
      notes: normalizeString(profileInput.notes),
    })
    .eq('id', bottleId)
    .eq('household_id', householdId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to update bottle profile: ${error.message}`)
  }
}

export async function updateBottleGuidanceFields(
  householdId: string,
  bottleId: string,
  guidanceInput: BottleGuidanceUpdateValues
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_profiles')
    .update({
      value_band: guidanceInput.value_band ?? null,
      drink_window_status: guidanceInput.drink_window_status ?? null,
      drink_window_note: normalizeString(guidanceInput.drink_window_note),
      serving_notes: normalizeString(guidanceInput.serving_notes),
      food_pairings: normalizeTextList(guidanceInput.food_pairings),
      good_for_tags: normalizeTextList(guidanceInput.good_for_tags),
      plain_english_take: normalizeString(guidanceInput.plain_english_take),
    })
    .eq('id', bottleId)
    .eq('household_id', householdId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to update bottle guidance: ${error.message}`)
  }
}

export async function createInventoryLot(
  householdId: string,
  bottleId: string,
  lotInput: z.infer<typeof inventoryLotCreateSchema>
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase.from('inventory_lots').insert({
    household_id: householdId,
    bottle_profile_id: bottleId,
    quantity: lotInput.quantity,
    zone: lotInput.zone,
    shelf: lotInput.shelf,
    position: normalizeEnum(lotInput.position) ?? null,
    location_note: normalizeString(lotInput.location_note),
    source_type: lotInput.source_type,
    source_person_or_place: normalizeString(lotInput.source_person_or_place),
    occasion: normalizeString(lotInput.occasion),
    acquired_at: lotInput.acquired_at || null,
    provenance_note: normalizeString(lotInput.provenance_note),
    social_note: normalizeString(lotInput.social_note),
    gift_safety: lotInput.gift_safety,
  })

  if (error) {
    throw new Error(`Failed to create lot: ${error.message}`)
  }
}

export async function updateInventoryLot(
  householdId: string,
  lotId: string,
  lotInput: z.infer<typeof inventoryLotUpdateSchema>
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('inventory_lots')
    .update({
      quantity: lotInput.quantity,
      zone: lotInput.zone,
      shelf: lotInput.shelf,
      position: normalizeEnum(lotInput.position) ?? null,
      location_note: normalizeString(lotInput.location_note),
      source_type: lotInput.source_type,
      source_person_or_place: normalizeString(lotInput.source_person_or_place),
      occasion: normalizeString(lotInput.occasion),
      acquired_at: lotInput.acquired_at || null,
      provenance_note: normalizeString(lotInput.provenance_note),
      social_note: normalizeString(lotInput.social_note),
      gift_safety: lotInput.gift_safety,
    })
    .eq('id', lotId)
    .eq('household_id', householdId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to update lot: ${error.message}`)
  }
}

export async function softDeleteBottleProfile(householdId: string, bottleId: string) {
  const supabase = getSupabaseServerClient()
  const timestamp = new Date().toISOString()

  const [profileResult, lotsResult, photosResult] = await Promise.all([
    supabase
      .from('bottle_profiles')
      .update({ deleted_at: timestamp })
      .eq('id', bottleId)
      .eq('household_id', householdId)
      .is('deleted_at', null),
    supabase
      .from('inventory_lots')
      .update({ deleted_at: timestamp })
      .eq('household_id', householdId)
      .eq('bottle_profile_id', bottleId)
      .is('deleted_at', null),
    supabase
      .from('bottle_photos')
      .update({ deleted_at: timestamp })
      .eq('household_id', householdId)
      .eq('bottle_profile_id', bottleId)
      .is('deleted_at', null),
  ])

  if (profileResult.error) {
    throw new Error(`Failed to delete bottle profile: ${profileResult.error.message}`)
  }

  if (lotsResult.error) {
    throw new Error(`Failed to delete bottle lots: ${lotsResult.error.message}`)
  }

  if (photosResult.error) {
    throw new Error(`Failed to delete bottle photos: ${photosResult.error.message}`)
  }
}

export async function softDeleteInventoryLot(householdId: string, lotId: string) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('inventory_lots')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', lotId)
    .eq('household_id', householdId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to delete lot: ${error.message}`)
  }
}

export async function softDeleteBottlePhoto(
  householdId: string,
  bottleId: string,
  photoId: string
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_photos')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', photoId)
    .eq('household_id', householdId)
    .eq('bottle_profile_id', bottleId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to delete photo: ${error.message}`)
  }
}

export function normalizeString(value: FormDataEntryValue | string | null | undefined) {
  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function normalizeEnum<T extends string>(value: T | '' | null | undefined) {
  if (value === '' || value === null || value === undefined) {
    return null
  }

  return value
}
