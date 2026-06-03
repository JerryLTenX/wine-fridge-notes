import Link from 'next/link'
import { notFound } from 'next/navigation'

import { deleteBottleAction, deleteLotAction } from '@/app/(protected)/inventory-actions'
import { PhotoGallery } from '@/components/photo-gallery'
import { buildLocationLabel, displayVintage, type InventoryLotRecord } from '@/lib/inventory'
import { getBottleDetail } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

function LotRow({
  lot,
  bottleId,
}: {
  lot: InventoryLotRecord
  bottleId: string
}) {
  return (
    <article className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-200">
              {lot.quantity} bottle{lot.quantity === 1 ? '' : 's'}
            </span>
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
              {buildLocationLabel(lot)}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-300">
              {lot.source_type.replaceAll('_', ' ')}
            </span>
          </div>

          <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
            <p>
              <span className="text-slate-500">Source:</span>{' '}
              {lot.source_person_or_place ?? 'Not set'}
            </p>
            <p>
              <span className="text-slate-500">Occasion:</span>{' '}
              {lot.occasion ?? 'Not set'}
            </p>
            <p>
              <span className="text-slate-500">Acquired:</span>{' '}
              {lot.acquired_at ?? 'Not set'}
            </p>
            <p>
              <span className="text-slate-500">Gift safety:</span>{' '}
              {lot.gift_safety.replaceAll('_', ' ')}
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm leading-6 text-slate-300">
              <span className="text-slate-500">Provenance:</span>{' '}
              {lot.provenance_note ?? 'No provenance note yet.'}
            </p>
            <p className="text-sm leading-6 text-slate-300">
              <span className="text-slate-500">Social note:</span>{' '}
              {lot.social_note ?? 'No social note yet.'}
            </p>
          </div>
        </div>

        <div className="flex flex-row gap-3 md:flex-col md:items-stretch">
          <Link
            href={`/lots/${lot.id}/edit`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-4 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Edit lot
          </Link>
          <form action={deleteLotAction}>
            <input type="hidden" name="lot_id" value={lot.id} />
            <input type="hidden" name="bottle_id" value={bottleId} />
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20"
            >
              Delete lot
            </button>
          </form>
        </div>
      </div>
    </article>
  )
}

export default async function BottleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const householdId = await requireHouseholdId()
  const bottle = await getBottleDetail(householdId, id)

  if (!bottle) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-slate-700/70 bg-slate-950/65 p-6 shadow-soft sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
                {bottle.beverage_category.replaceAll('_', ' ')}
              </span>
              {bottle.favorite ? (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
                  Favorite
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
              {bottle.producer}
            </h1>
            <p className="text-xl text-slate-300">{bottle.bottle_name}</p>
            <p className="text-sm text-slate-400">
              {displayVintage(bottle.vintage)}
              {bottle.region_country ? ` - ${bottle.region_country}` : ''}
              {bottle.grape_varietal_style ? ` - ${bottle.grape_varietal_style}` : ''}
            </p>
            <p className="max-w-3xl text-sm leading-6 text-slate-300">
              {bottle.notes ?? 'No bottle notes yet.'}
            </p>
          </div>

          <div className="grid min-w-[16rem] gap-3">
            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">On hand</p>
              <p className="mt-2 text-3xl font-semibold text-slate-50">{bottle.active_quantity}</p>
              <p className="mt-1 text-sm text-slate-400">Active bottles</p>
            </div>
            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Lots</p>
              <p className="mt-2 text-3xl font-semibold text-slate-50">{bottle.active_lot_count}</p>
              <p className="mt-1 text-sm text-slate-400">Separate provenance records</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/bottles/${bottle.id}/edit`}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
          >
            Edit bottle
          </Link>
          <Link
            href={`/bottles/${bottle.id}/lots/new`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Add lot
          </Link>
          <Link
            href={`/bottles/${bottle.id}/photos`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Manage photos
          </Link>
          <form action={deleteBottleAction}>
            <input type="hidden" name="bottle_id" value={bottle.id} />
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 px-5 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20"
            >
              Archive bottle
            </button>
          </form>
        </div>
      </section>

      <section className="space-y-4 rounded-[2rem] border border-slate-800/80 bg-slate-950/70 p-6">
        <div className="space-y-1">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Photos
          </p>
          <h2 className="text-2xl font-semibold text-slate-50">Bottle photos</h2>
          <p className="text-sm leading-6 text-slate-400">
            Cover photos come from the front label first, then the first active photo. Remove any mistaken upload from the manage screen.
          </p>
        </div>

        <PhotoGallery
          bottleId={bottle.id}
          photos={bottle.photos}
          returnTo={`/bottles/${bottle.id}`}
          showActions
          variant="strip"
        />
      </section>

      <section className="space-y-4 rounded-[2rem] border border-slate-800/80 bg-slate-950/70 p-6">
        <div className="space-y-1">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Lots
          </p>
          <h2 className="text-2xl font-semibold text-slate-50">Lot-level provenance</h2>
          <p className="text-sm leading-6 text-slate-400">
            Each lot keeps its own quantity, location, and social context so gifts and purchases stay distinct.
          </p>
        </div>

        <div className="space-y-4">
          {bottle.lots.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-slate-700 bg-slate-950/70 p-6 text-sm text-slate-400">
              No active lots remain for this bottle.
            </div>
          ) : (
            bottle.lots.map((lot) => <LotRow key={lot.id} lot={lot} bottleId={bottle.id} />)
          )}
        </div>
      </section>
    </div>
  )
}
