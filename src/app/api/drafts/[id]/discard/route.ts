import { NextResponse } from 'next/server'

import { softDeleteDraft } from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: draftId } = await params

    await softDeleteDraft(householdId, draftId, 'discarded')

    return NextResponse.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to discard draft.'
    const status = message === 'Unauthorized' ? 401 : 500

    return NextResponse.json({ error: message }, { status })
  }
}
