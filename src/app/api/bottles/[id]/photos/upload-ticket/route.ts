import { NextResponse } from 'next/server'
import { z } from 'zod'

import {
  createBottlePhotoUploadTicket,
  photoRoleSchema,
} from '@/lib/bottle-photos'
import { requireHouseholdId } from '@/lib/household'

const uploadTicketRequestSchema = z.object({
  file_name: z.string().trim().min(1).max(255),
  content_type: z.string().trim().min(1).max(100),
  byte_size: z.coerce.number().int().positive(),
  photo_role: photoRoleSchema,
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: bottleId } = await params
    const body = await request.json()
    const parsed = uploadTicketRequestSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Check the photo details and try again.' },
        { status: 400 }
      )
    }

    const ticket = await createBottlePhotoUploadTicket(householdId, bottleId, {
      fileName: parsed.data.file_name,
      contentType: parsed.data.content_type,
      byteSize: parsed.data.byte_size,
      photoRole: parsed.data.photo_role,
    })

    return NextResponse.json({
      photo_id: ticket.photoId,
      storage_path: ticket.storagePath,
      upload_url: ticket.uploadUrl,
      sort_order: ticket.sortOrder,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unable to prepare the photo upload.',
      },
      { status: 400 }
    )
  }
}
