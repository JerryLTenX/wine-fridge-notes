import { NextResponse } from 'next/server'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { revalidatePath } from 'next/cache'

import {
  getBottleImprovementRunById,
  markBottleImprovementRunDiscarded,
} from '@/lib/bottle-improvements'
import { requireHouseholdId } from '@/lib/household'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ runId: string }> }
) {
  try {
    const householdId = await requireHouseholdId()
    const { runId } = await params
    const run = await getBottleImprovementRunById(householdId, runId)

    if (!run) {
      return NextResponse.json({ error: 'Improvement run not found.' }, { status: 404 })
    }

    if (run.status === 'applied') {
      return NextResponse.json({
        ok: true,
        redirect_to: `/bottles/${run.bottle_profile_id}`,
      })
    }

    if (run.status !== 'discarded') {
      await markBottleImprovementRunDiscarded(householdId, run.id)
      revalidatePath(`/bottles/${run.bottle_profile_id}`)
      revalidatePath(`/bottles/${run.bottle_profile_id}/improve`)
    }

    return NextResponse.json({
      ok: true,
      redirect_to: `/bottles/${run.bottle_profile_id}`,
    })
  } catch (error) {
    if (isRedirectError(error)) {
      throw error
    }

    const message = error instanceof Error ? error.message : 'Failed to discard bottle improvement.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

