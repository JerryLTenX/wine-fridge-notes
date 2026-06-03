import { NextResponse } from 'next/server'
import { z } from 'zod'

import {
  draftPhotoRoleSchema,
  getDraftById,
  updateDraftPhotoStatusFromInventory,
  verifyDraftPhotoUpload,
} from '@/lib/drafts'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { requireHouseholdId } from '@/lib/household'

const finalizeSchema = z.object({
  photo_id: z.string().trim().min(1),
  storage_path: z.string().trim().min(1),
  photo_role: draftPhotoRoleSchema,
  mime_type: z.string().trim().min(1),
  byte_size: z.coerce.number().int().positive(),
  sort_order: z.coerce.number().int().min(0),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: draftId } = await params
    const body = await request.json().catch(() => null)
    const parsed = finalizeSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Check the uploaded draft photo details and try again.' },
        { status: 400 }
      )
    }

    const draft = await getDraftById(householdId, draftId)

    if (!draft) {
      return NextResponse.json({ error: 'Draft not found.' }, { status: 404 })
    }

    if (draft.status === 'saved' || draft.status === 'abandoned' || draft.status === 'discarded') {
      return NextResponse.json({ error: 'This draft is closed.' }, { status: 409 })
    }

    const data = await verifyDraftPhotoUpload(
      householdId,
      draftId,
      parsed.data.storage_path,
      parsed.data.mime_type,
      parsed.data.byte_size
    )

    const supabase = getSupabaseServerClient()

    const { data: photo, error } = await supabase
      .from('draft_photos')
      .insert({
        household_id: householdId,
        draft_id: draftId,
        photo_role: parsed.data.photo_role,
        storage_path: data.storagePath,
        mime_type: data.mimeType,
        byte_size: data.byteSize,
        sort_order: parsed.data.sort_order,
      })
      .select('*')
      .single()

    if (error || !photo) {
      throw new Error(`Failed to save draft photo: ${error?.message ?? 'Unknown error'}`)
    }

    await updateDraftPhotoStatusFromInventory(householdId, draftId)

    return NextResponse.json({
      ok: true,
      draft_photo_id: photo.id,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save draft photo.'
    const status =
      message === 'Unauthorized'
        ? 401
        : message === 'Draft not found.'
          ? 404
          : message === 'Photo path does not match this draft.'
            ? 400
            : 500

    return NextResponse.json({ error: message }, { status })
  }
}
