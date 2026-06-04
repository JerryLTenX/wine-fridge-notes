'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { isRedirectError } from 'next/dist/client/components/redirect-error'

import {
  bottleProfileCreateSchema,
  bottleProfileUpdateSchema,
  createBottleProfileWithFirstLot,
  createInventoryLot,
  inventoryLotCreateSchema,
  inventoryLotUpdateSchema,
  softDeleteBottleProfile,
  softDeleteBottlePhoto,
  softDeleteInventoryLot,
  updateBottleProfile,
  updateInventoryLot,
} from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'
import {
  type InventoryActionState,
} from '@/lib/inventory-action-state'

function flattenFieldErrors(error: z.ZodError) {
  return Object.fromEntries(
    Object.entries(error.flatten().fieldErrors).flatMap(([field, messages]) => {
      const message = messages?.[0]

      return message ? [[field, message]] : []
    })
  )
}

function asState(message: string, fieldErrors: Record<string, string> = {}): InventoryActionState {
  return { message, fieldErrors }
}

function parseBottleFormData(formData: FormData) {
  return {
    producer: formData.get('producer'),
    bottle_name: formData.get('bottle_name'),
    vintage: formData.get('vintage'),
    beverage_category: formData.get('beverage_category'),
    region_country: formData.get('region_country'),
    grape_varietal_style: formData.get('grape_varietal_style'),
    value_band: formData.get('value_band'),
    drink_window_status: formData.get('drink_window_status'),
    drink_window_note: formData.get('drink_window_note'),
    serving_notes: formData.get('serving_notes'),
    food_pairings: formData.get('food_pairings'),
    good_for_tags: formData.get('good_for_tags'),
    plain_english_take: formData.get('plain_english_take'),
    favorite: formData.get('favorite') === 'on',
    notes: formData.get('notes'),
  }
}

function parseLotFormData(formData: FormData) {
  return {
    quantity: formData.get('quantity'),
    zone: formData.get('zone'),
    shelf: formData.get('shelf'),
    position: formData.get('position'),
    location_note: formData.get('location_note'),
    source_type: formData.get('source_type'),
    source_person_or_place: formData.get('source_person_or_place'),
    occasion: formData.get('occasion'),
    acquired_at: formData.get('acquired_at'),
    provenance_note: formData.get('provenance_note'),
    social_note: formData.get('social_note'),
    gift_safety: formData.get('gift_safety'),
  }
}

export async function createBottleAction(
  _previousState: InventoryActionState | void,
  formData: FormData
) {
  const householdId = await requireHouseholdId()
  const bottleParsed = bottleProfileCreateSchema.safeParse(parseBottleFormData(formData))
  const lotParsed = inventoryLotCreateSchema.safeParse(parseLotFormData(formData))

  if (!bottleParsed.success || !lotParsed.success) {
    const bottleErrors = bottleParsed.success ? {} : flattenFieldErrors(bottleParsed.error)
    const lotErrors = lotParsed.success ? {} : flattenFieldErrors(lotParsed.error)

    return asState('Check the highlighted fields and try again.', {
      ...bottleErrors,
      ...lotErrors,
    })
  }

  try {
    const bottleId = await createBottleProfileWithFirstLot(
      householdId,
      bottleParsed.data,
      lotParsed.data
    )

    revalidatePath('/')
    revalidatePath(`/bottles/${bottleId}`)
    redirect(`/bottles/${bottleId}`)
  } catch (error) {
    if (isRedirectError(error)) {
      throw error
    }

    return asState(
      error instanceof Error ? error.message : 'Unable to save this bottle right now.'
    )
  }
}

export async function updateBottleAction(
  _previousState: InventoryActionState | void,
  formData: FormData
) {
  const householdId = await requireHouseholdId()
  const bottleId = String(formData.get('bottle_id') ?? '')
  const parsed = bottleProfileUpdateSchema.safeParse(parseBottleFormData(formData))

  if (!parsed.success || !bottleId) {
    const fieldErrors = parsed.success ? {} : flattenFieldErrors(parsed.error)

    return asState('Check the highlighted fields and try again.', {
      ...fieldErrors,
      ...(!bottleId ? { bottle_id: 'Bottle id is missing.' } : {}),
    })
  }

  try {
    await updateBottleProfile(householdId, bottleId, parsed.data)
    revalidatePath('/')
    revalidatePath(`/bottles/${bottleId}`)
    redirect(`/bottles/${bottleId}`)
  } catch (error) {
    if (isRedirectError(error)) {
      throw error
    }

    return asState(
      error instanceof Error ? error.message : 'Unable to update this bottle right now.'
    )
  }
}

export async function createLotAction(
  _previousState: InventoryActionState | void,
  formData: FormData
) {
  const householdId = await requireHouseholdId()
  const bottleId = String(formData.get('bottle_id') ?? '')
  const parsed = inventoryLotCreateSchema.safeParse(parseLotFormData(formData))

  if (!parsed.success || !bottleId) {
    const fieldErrors = parsed.success ? {} : flattenFieldErrors(parsed.error)

    return asState('Check the highlighted fields and try again.', {
      ...fieldErrors,
      ...(!bottleId ? { bottle_id: 'Bottle id is missing.' } : {}),
    })
  }

  try {
    await createInventoryLot(householdId, bottleId, parsed.data)
    revalidatePath('/')
    revalidatePath(`/bottles/${bottleId}`)
    redirect(`/bottles/${bottleId}`)
  } catch (error) {
    if (isRedirectError(error)) {
      throw error
    }

    return asState(error instanceof Error ? error.message : 'Unable to add this lot right now.')
  }
}

export async function updateLotAction(
  _previousState: InventoryActionState | void,
  formData: FormData
) {
  const householdId = await requireHouseholdId()
  const lotId = String(formData.get('lot_id') ?? '')
  const bottleId = String(formData.get('bottle_id') ?? '')
  const parsed = inventoryLotUpdateSchema.safeParse(parseLotFormData(formData))

  if (!parsed.success || !lotId || !bottleId) {
    const fieldErrors = parsed.success ? {} : flattenFieldErrors(parsed.error)

    return asState('Check the highlighted fields and try again.', {
      ...fieldErrors,
      ...(!lotId ? { lot_id: 'Lot id is missing.' } : {}),
      ...(!bottleId ? { bottle_id: 'Bottle id is missing.' } : {}),
    })
  }

  try {
    await updateInventoryLot(householdId, lotId, parsed.data)
    revalidatePath('/')
    revalidatePath(`/bottles/${bottleId}`)
    redirect(`/bottles/${bottleId}`)
  } catch (error) {
    if (isRedirectError(error)) {
      throw error
    }

    return asState(error instanceof Error ? error.message : 'Unable to update this lot right now.')
  }
}

export async function deleteBottleAction(formData: FormData) {
  const householdId = await requireHouseholdId()
  const bottleId = String(formData.get('bottle_id') ?? '')

  if (!bottleId) {
    return
  }

  await softDeleteBottleProfile(householdId, bottleId)
  revalidatePath('/')
  redirect('/')
}

export async function deleteLotAction(formData: FormData) {
  const householdId = await requireHouseholdId()
  const bottleId = String(formData.get('bottle_id') ?? '')
  const lotId = String(formData.get('lot_id') ?? '')

  if (!lotId || !bottleId) {
    return
  }

  await softDeleteInventoryLot(householdId, lotId)
  revalidatePath('/')
  revalidatePath(`/bottles/${bottleId}`)
  redirect(`/bottles/${bottleId}`)
}

export async function deletePhotoAction(formData: FormData) {
  const householdId = await requireHouseholdId()
  const bottleId = String(formData.get('bottle_id') ?? '')
  const photoId = String(formData.get('photo_id') ?? '')
  const returnTo = String(formData.get('return_to') ?? `/bottles/${bottleId}`)

  if (!bottleId || !photoId) {
    return
  }

  await softDeleteBottlePhoto(householdId, bottleId, photoId)
  revalidatePath('/')
  revalidatePath(`/bottles/${bottleId}`)
  revalidatePath(`/bottles/${bottleId}/photos`)
  redirect(returnTo)
}
