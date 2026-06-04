import { NextResponse } from 'next/server'

import { createBottleImprovementRun } from '@/lib/bottle-improvements'
import { getBottleDetail } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { id: bottleId } = await params
    const bottle = await getBottleDetail(householdId, bottleId)

    if (!bottle) {
      return NextResponse.json({ error: 'Bottle not found.' }, { status: 404 })
    }

    const runResult = await createBottleImprovementRun(householdId, bottle)

    return NextResponse.json({
      run_id: runResult.run.id,
      bottle_id: bottle.id,
      status: runResult.run.status,
      created: runResult.created,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to start improvement run.'
    const status = message.includes('photo') ? 409 : 500

    return NextResponse.json({ error: message }, { status })
  }
}

