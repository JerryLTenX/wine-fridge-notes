import Link from 'next/link'

import { InventoryGrid } from '@/components/inventory-grid'
import { getBottleSummaries } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

export default async function HomePage() {
  const householdId = await requireHouseholdId()
  const bottles = await getBottleSummaries(householdId)
  const totalQuantity = bottles.reduce((sum, bottle) => sum + bottle.active_quantity, 0)
  const totalLots = bottles.reduce((sum, bottle) => sum + bottle.active_lot_count, 0)
  const hasBottles = bottles.length > 0

  return (
    <div className="space-y-8">
      {hasBottles ? (
        <section className="space-y-4">
          <div className="flex flex-col gap-4 rounded-[1.5rem] border border-slate-700/70 bg-slate-950/65 p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Inventory
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                {bottles.length} bottle{bottles.length === 1 ? '' : 's'} ready to browse
              </h1>
              <p className="text-sm leading-6 text-slate-400">
                {totalQuantity} on hand · {totalLots} lots
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200">
                {bottles.length} profiles
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200">
                {totalQuantity} bottles
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200">
                {totalLots} lots
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/bottles/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
            >
              Add bottle
            </Link>
            <p className="text-sm leading-6 text-slate-400 sm:self-center">
              Add the bottle profile and first lot together, then edit or add lots
              as the fridge changes.
            </p>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-[2rem] border border-slate-700/70 bg-slate-950/65 p-6 shadow-soft sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Private household inventory
              </p>
              <h1 className="text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">
                Your fridge, organized by bottle and by lot.
              </h1>
              <p className="text-base leading-7 text-slate-300">
                This is the manual Phase 2 foundation: a visual inventory, bottle
                profiles, structured locations, and provenance that stays attached
                to the lot that created it.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 lg:max-w-[28rem]">
              <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200">
                {bottles.length} profiles
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200">
                {totalQuantity} bottles
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs font-medium text-slate-200">
                {totalLots} lots
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/bottles/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
            >
              Add bottle
            </Link>
            <p className="text-sm leading-6 text-slate-400 sm:self-center">
              Add the bottle profile and first lot together, then edit or add lots
              as the fridge changes.
            </p>
          </div>
        </section>
      )}

      <InventoryGrid bottles={bottles} />
    </div>
  )
}
