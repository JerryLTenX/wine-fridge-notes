import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

import { draftAnalysisSchema } from '@/lib/draft-analysis'
import {
  criticalFieldNeedsConfirmation,
  parseDraftReviewSubmission,
  saveAnalyzedDraftToInventory,
} from '@/lib/draft-review'
import { getDraftById } from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: draftId } = await params
    const draft = await getDraftById(householdId, draftId)

    if (!draft) {
      return NextResponse.json({ error: 'Draft not found.' }, { status: 404 })
    }

    if (draft.saved_bottle_profile_id) {
      return NextResponse.json({
        ok: true,
        bottle_id: draft.saved_bottle_profile_id,
        redirect_to: `/bottles/${draft.saved_bottle_profile_id}`,
      })
    }

    if (draft.status === 'abandoned' || draft.status === 'discarded') {
      return NextResponse.json({ error: 'This draft is closed.' }, { status: 409 })
    }

    const analysisResult = draftAnalysisSchema.safeParse(draft.analysis_json)

    if (!analysisResult.success) {
      return NextResponse.json(
        { error: 'Analyze the draft before saving it.' },
        { status: 409 }
      )
    }

    const formData = await request.formData()
    const parsed = parseDraftReviewSubmission(formData)

    if (!parsed.success) {
      const fieldErrors = Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).flatMap(([field, messages]) => {
          const message = messages?.[0]
          return message ? [[field, message]] : []
        })
      )

      return NextResponse.json(
        {
          error: 'Check the highlighted fields and try again.',
          field_errors: fieldErrors,
        },
        { status: 400 }
      )
    }

    const confirmationNeeds = criticalFieldNeedsConfirmation(analysisResult.data, parsed.data)
    const confirmationErrors: Record<string, string> = {}

    if (confirmationNeeds.producer) {
      confirmationErrors.confirm_producer = 'Confirm or edit the producer before saving.'
    }

    if (confirmationNeeds.bottle_name) {
      confirmationErrors.confirm_bottle_name = 'Confirm or edit the bottle name before saving.'
    }

    if (confirmationNeeds.vintage) {
      confirmationErrors.confirm_vintage = 'Confirm or edit the vintage before saving.'
    }

    if (confirmationNeeds.beverage_category) {
      confirmationErrors.confirm_beverage_category =
        'Confirm or edit the beverage category before saving.'
    }

    if (Object.keys(confirmationErrors).length > 0) {
      return NextResponse.json(
        {
          error: 'Confirm the uncertain bottle details or edit them before saving.',
          field_errors: confirmationErrors,
        },
        { status: 400 }
      )
    }

    const saveResult = await saveAnalyzedDraftToInventory({
      householdId,
      draftId,
      profile: {
        producer: parsed.data.producer,
        bottle_name: parsed.data.bottle_name,
        vintage: parsed.data.vintage ?? null,
        beverage_category: parsed.data.beverage_category,
        value_band: parsed.data.value_band,
        drink_window_status: parsed.data.drink_window_status,
        drink_window_note: parsed.data.drink_window_note ?? null,
        serving_notes: parsed.data.serving_notes ?? null,
        food_pairings: parsed.data.food_pairings.length > 0 ? parsed.data.food_pairings : null,
        good_for_tags: parsed.data.good_for_tags.length > 0 ? parsed.data.good_for_tags : null,
        plain_english_take: parsed.data.plain_english_take ?? null,
        region_country: parsed.data.region_country ?? null,
        grape_varietal_style: parsed.data.grape_varietal_style ?? null,
        favorite: parsed.data.favorite,
        notes: parsed.data.notes ?? null,
      },
      lot: {
        quantity: parsed.data.quantity,
        zone: parsed.data.zone,
        shelf: parsed.data.shelf,
        position: parsed.data.position ?? null,
        location_note: parsed.data.location_note ?? null,
        source_type: parsed.data.source_type,
        source_person_or_place: parsed.data.source_person_or_place ?? null,
        occasion: parsed.data.occasion ?? null,
        acquired_at: parsed.data.acquired_at ?? null,
        provenance_note: parsed.data.provenance_note ?? null,
        social_note: parsed.data.social_note ?? null,
        gift_safety: parsed.data.gift_safety,
      },
    })

    revalidatePath('/')
    revalidatePath(`/bottles/${saveResult.bottle_id}`)
    revalidatePath(`/bottles/${saveResult.bottle_id}/photos`)
    revalidatePath(`/drafts/${draftId}/review`)

    return NextResponse.json({
      ok: true,
      bottle_id: saveResult.bottle_id,
      redirect_to: `/bottles/${saveResult.bottle_id}`,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save draft.'
    const status = message === 'Unauthorized' ? 401 : 500

    return NextResponse.json({ error: message }, { status })
  }
}
