import { NextResponse } from 'next/server'
import { z } from 'zod'

import {
  createDraftPhotoUploadTicket,
  draftPhotoRoleSchema,
} from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

const uploadTicketSchema = z.object({
  file_name: z.string().trim().min(1),
  content_type: z.string().trim().min(1),
  byte_size: z.coerce.number().int().positive(),
  photo_role: draftPhotoRoleSchema,
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: draftId } = await params
    const body = await request.json().catch(() => null)
    const parsed = uploadTicketSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Check the draft photo details and try again.' },
        { status: 400 }
      )
    }

    const ticket = await createDraftPhotoUploadTicket(householdId, draftId, {
      fileName: parsed.data.file_name,
      contentType: parsed.data.content_type,
      byteSize: parsed.data.byte_size,
      photoRole: parsed.data.photo_role,
    })

    return NextResponse.json({
      draft_id: ticket.draftId,
      photo_id: ticket.photoId,
      storage_path: ticket.storagePath,
      upload_url: ticket.uploadUrl,
      sort_order: ticket.sortOrder,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to prepare draft photo upload.'
    const status =
      message === 'Unauthorized'
        ? 401
        : message === 'Draft not found.'
          ? 404
          : 500

    return NextResponse.json({ error: message }, { status })
  }
}
