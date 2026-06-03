import Link from 'next/link'
import { notFound } from 'next/navigation'

import { updateLotAction } from '@/app/(protected)/inventory-actions'
import { LotForm } from '@/components/lot-form'
import { getBottleDetail, getLotById } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

export default async function EditLotPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const householdId = await requireHouseholdId()
  const lot = await getLotById(householdId, id)

  if (!lot) {
    notFound()
  }

  const bottle = await getBottleDetail(householdId, lot.bottle_profile_id)

  if (!bottle) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Edit lot
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
            Update lot for {bottle.producer}
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-400">
            This updates a single lot without touching the bottle identity.
          </p>
        </div>

        <Link
          href={`/bottles/${bottle.id}`}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
        >
          Back to bottle
        </Link>
      </div>

      <LotForm
        title="Edit acquisition lot"
        description="Adjust location, provenance, quantity, and social note here."
        bottleId={bottle.id}
        lot={lot}
        action={updateLotAction}
      />
    </div>
  )
}
