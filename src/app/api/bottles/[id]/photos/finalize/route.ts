import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import {
  buildBottlePhotoStoragePath,
  photoRoleSchema,
  verifyBottlePhotoUpload,
} from '@/lib/bottle-photos'
import { requireHouseholdId } from '@/lib/household'
import { getSupabaseServerClient } from '@/lib/supabase/server'

const finalizeRequestSchema = z.object({
  photo_id: z.string().uuid(),
  storage_path: z.string().trim().min(1).max(1000),
  photo_role: photoRoleSchema,
  mime_type: z.string().trim().min(1).max(100),
  byte_size: z.coerce.number().int().positive(),
  sort_order: z.coerce.number().int().min(0),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: bottleId } = await params
    const body = await request.json()
    const parsed = finalizeRequestSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Check the uploaded photo details and try again.' },
        { status: 400 }
      )
    }

    const expectedPath = buildBottlePhotoStoragePath(
      householdId,
      bottleId,
      parsed.data.photo_id,
      parsed.data.mime_type
    )

    if (parsed.data.storage_path !== expectedPath) {
      return NextResponse.json(
        { error: 'The uploaded photo path does not match this bottle.' },
        { status: 400 }
      )
    }

    const supabase = getSupabaseServerClient()
    const { data: bottle, error: bottleError } = await supabase
      .from('bottle_profiles')
      .select('id')
      .eq('id', bottleId)
      .eq('household_id', householdId)
      .is('deleted_at', null)
      .maybeSingle()

    if (bottleError) {
      return NextResponse.json(
        { error: bottleError.message },
        { status: 400 }
      )
    }

    if (!bottle) {
      return NextResponse.json(
        { error: 'Bottle not found.' },
        { status: 404 }
      )
    }

    await verifyBottlePhotoUpload(
      householdId,
      bottleId,
      parsed.data.storage_path,
      parsed.data.mime_type,
      parsed.data.byte_size
    )

    const { data, error } = await supabase
      .from('bottle_photos')
      .insert({
        id: parsed.data.photo_id,
        household_id: householdId,
        bottle_profile_id: bottleId,
        photo_role: parsed.data.photo_role,
        storage_path: parsed.data.storage_path,
        mime_type: parsed.data.mime_type,
        byte_size: parsed.data.byte_size,
        sort_order: parsed.data.sort_order,
        caption: null,
      })
      .select('*')
      .single()

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? 'Unable to save the photo record.' },
        { status: 400 }
      )
    }

    revalidatePath('/')
    revalidatePath(`/bottles/${bottleId}`)
    revalidatePath(`/bottles/${bottleId}/photos`)

    return NextResponse.json({
      photo_id: data.id,
      storage_path: data.storage_path,
      photo_role: data.photo_role,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unable to finalize the photo upload.',
      },
      { status: 400 }
    )
  }
}
