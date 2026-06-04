import { NextResponse } from 'next/server'

import { softDeleteDraftPhoto } from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; photoId: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: draftId, photoId } = await params

    await softDeleteDraftPhoto(householdId, draftId, photoId)

    return NextResponse.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to remove draft photo.'
    const status =
      message === 'Unauthorized'
        ? 401
        : message === 'Draft not found.'
          ? 404
          : message === 'Draft photo not found.'
            ? 404
            : 500

    return NextResponse.json({ error: message }, { status })
  }
}
