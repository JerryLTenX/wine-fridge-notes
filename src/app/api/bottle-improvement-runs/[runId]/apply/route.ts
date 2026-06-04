import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { revalidatePath } from 'next/cache'

import {
  bottleGuidanceUpdateSchema,
  updateBottleGuidanceFields,
} from '@/lib/inventory'
import {
  getBottleImprovementRunById,
  markBottleImprovementRunApplied,
} from '@/lib/bottle-improvements'
import { requireHouseholdId } from '@/lib/household'
import { getBottleDetail } from '@/lib/inventory'

function flattenFieldErrors(error: z.ZodError) {
  return Object.fromEntries(
    Object.entries(error.flatten().fieldErrors).flatMap(([field, messages]) => {
      const message = messages?.[0]

      return message ? [[field, message]] : []
    })
  )
}

function parseGuidanceFormData(formData: FormData) {
  return {
    value_band: formData.get('value_band'),
    drink_window_status: formData.get('drink_window_status'),
    drink_window_note: formData.get('drink_window_note'),
    serving_notes: formData.get('serving_notes'),
    food_pairings: formData.get('food_pairings'),
    good_for_tags: formData.get('good_for_tags'),
    plain_english_take: formData.get('plain_english_take'),
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ runId: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { runId } = await params
    const run = await getBottleImprovementRunById(householdId, runId)

    if (!run) {
      return NextResponse.json({ error: 'Improvement run not found.' }, { status: 404 })
    }

    if (run.status === 'discarded') {
      return NextResponse.json({ error: 'This improvement run is closed.' }, { status: 409 })
    }

    if (run.status === 'applied' || run.applied_at) {
      return NextResponse.json({
        ok: true,
        redirect_to: `/bottles/${run.bottle_profile_id}`,
      })
    }

    if (!run.suggested_json || run.status !== 'needs_review') {
      return NextResponse.json({ error: 'Run analysis is not ready to apply yet.' }, { status: 409 })
    }

    const bottle = await getBottleDetail(householdId, run.bottle_profile_id)
    if (!bottle) {
      return NextResponse.json({ error: 'Bottle not found.' }, { status: 404 })
    }

    const formData = await request.formData()
    const parsed = bottleGuidanceUpdateSchema.safeParse(parseGuidanceFormData(formData))

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Check the highlighted fields and try again.',
          field_errors: flattenFieldErrors(parsed.error),
        },
        { status: 422 }
      )
    }

    await updateBottleGuidanceFields(householdId, bottle.id, parsed.data)
    await markBottleImprovementRunApplied(householdId, run.id)

    revalidatePath(`/bottles/${bottle.id}`)
    revalidatePath(`/bottles/${bottle.id}/improve`)

    return NextResponse.json({
      ok: true,
      redirect_to: `/bottles/${bottle.id}`,
    })
  } catch (error) {
    if (isRedirectError(error)) {
      throw error
    }

    const message = error instanceof Error ? error.message : 'Failed to apply bottle improvement.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

