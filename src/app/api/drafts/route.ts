import { NextResponse } from 'next/server'

import { createDraft } from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

export async function POST() {
  try {
    const householdId = await requireHouseholdId()
    const draft = await createDraft(householdId)

    return NextResponse.json({
      draft_id: draft.id,
      status: draft.status,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create draft.'
    const status = message === 'Unauthorized' ? 401 : 500

    return NextResponse.json({ error: message }, { status })
  }
}
