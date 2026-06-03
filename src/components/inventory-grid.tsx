import Link from 'next/link'

import { PhotoFrame } from '@/components/photo-frame'
import { buildLocationLabel, displayVintage, type BottleSummary } from '@/lib/inventory'

function BottleCard({ bottle }: { bottle: BottleSummary }) {
  const primaryLot = bottle.lots[0]
  const coverLabel = bottle.cover_photo ? bottle.cover_photo.photo_role.replaceAll('_', ' ') : 'Bottle photo'

  return (
    <article className="group flex h-full flex-col rounded-[1.75rem] border border-slate-800/80 bg-slate-950/70 p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-amber-300/30">
      <div className="mb-4 overflow-hidden rounded-[1.4rem] border border-slate-800 bg-slate-900/70">
        <div className="aspect-[4/3]">
          <PhotoFrame
            src={bottle.cover_photo?.signed_url ?? null}
            alt={`${bottle.producer} ${bottle.bottle_name} cover photo`}
            label={coverLabel}
            className="rounded-[1.4rem]"
          />
        </div>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-300/80">
            {bottle.beverage_category.replaceAll('_', ' ')}
          </p>
          <h3 className="text-lg font-semibold text-slate-50">
            <Link href={`/bottles/${bottle.id}`} className="transition hover:text-amber-200">
              {bottle.producer}
            </Link>
          </h3>
          <p className="text-sm leading-6 text-slate-300">{bottle.bottle_name}</p>
        </div>
        {bottle.favorite ? (
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
            Favorite
          </span>
        ) : null}
      </div>

      <div className="mt-5 grid gap-3 text-sm text-slate-300">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Vintage</p>
          <p className="mt-1 font-medium text-slate-100">{displayVintage(bottle.vintage)}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Quantity</p>
          <p className="mt-1 font-medium text-slate-100">
            {bottle.active_quantity} bottle{bottle.active_quantity === 1 ? '' : 's'} across {bottle.active_lot_count}{' '}
            lot{bottle.active_lot_count === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Photos</p>
          <p className="mt-1 font-medium text-slate-100">
            {bottle.photo_count} active photo{bottle.photo_count === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Current location</p>
          <p className="mt-1 font-medium text-slate-100">
            {primaryLot ? buildLocationLabel(primaryLot) : 'No active lot'}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 text-sm">
        <span className="text-slate-400">
          {bottle.region_country ?? 'Region not set'}
        </span>
        <Link
          href={`/bottles/${bottle.id}`}
          className="inline-flex items-center rounded-full border border-slate-700 bg-slate-950 px-4 py-2 font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
        >
          Open
        </Link>
      </div>
    </article>
  )
}

export function InventoryGrid({
  bottles,
  totalQuantity,
}: {
  bottles: BottleSummary[]
  totalQuantity: number
}) {
  if (bottles.length === 0) {
    return (
      <section className="rounded-[2rem] border border-dashed border-slate-700 bg-slate-950/70 p-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
          Empty inventory
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-slate-50">Add your first bottle</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400">
          The fridge is ready for real bottles. Create the first profile and lot to start tracking what you own.
        </p>
        <Link
          href="/bottles/new"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
        >
          Add bottle
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Profiles
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-50">{bottles.length}</p>
          <p className="mt-1 text-sm text-slate-400">Active bottle identities</p>
        </article>

        <article className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Bottles on hand
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-50">{totalQuantity}</p>
          <p className="mt-1 text-sm text-slate-400">Across active lots</p>
        </article>

        <article className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Inventory depth
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-50">
            {bottles.reduce((sum, bottle) => sum + bottle.active_lot_count, 0)}
          </p>
          <p className="mt-1 text-sm text-slate-400">Lots carrying provenance</p>
        </article>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {bottles.map((bottle) => (
          <BottleCard key={bottle.id} bottle={bottle} />
        ))}
      </div>
    </section>
  )
}
