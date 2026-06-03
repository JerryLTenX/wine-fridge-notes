import Link from 'next/link'

import { InventoryGrid } from '@/components/inventory-grid'
import { getBottleSummaries } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

export default async function HomePage() {
  const householdId = await requireHouseholdId()
  const bottles = await getBottleSummaries(householdId)
  const totalQuantity = bottles.reduce((sum, bottle) => sum + bottle.active_quantity, 0)

  return (
    <div className="space-y-8">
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

          <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[28rem]">
            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Profiles
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-50">{bottles.length}</p>
            </div>
            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Bottles
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-50">{totalQuantity}</p>
            </div>
            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Lots
              </p>
              <p className="mt-2 text-3xl font-semibold text-slate-50">
                {bottles.reduce((sum, bottle) => sum + bottle.active_lot_count, 0)}
              </p>
            </div>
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

      <InventoryGrid bottles={bottles} totalQuantity={totalQuantity} />
    </div>
  )
}
