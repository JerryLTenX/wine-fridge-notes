import Link from 'next/link'
import { notFound } from 'next/navigation'

import { deleteBottleAction, deleteLotAction } from '@/app/(protected)/inventory-actions'
import { PhotoFrame } from '@/components/photo-frame'
import { PhotoGallery } from '@/components/photo-gallery'
import {
  buildCompactLocationLabel,
  buildLocationLabel,
  decisionTagToneClassName,
  displayVintage,
  formatDrinkWindowStatusLabel,
  formatValueBandLabel,
  normalizeDecisionTag,
  type InventoryLotRecord,
} from '@/lib/inventory'
import { getBottleDetail } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

function GuidanceChip({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: string | null
  tone?: 'neutral' | 'drink' | 'value'
}) {
  if (!value) {
    return null
  }

  const toneClassName =
    tone === 'drink'
      ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100'
      : tone === 'value'
        ? 'border-amber-400/20 bg-amber-400/10 text-amber-100'
        : 'border-slate-800 bg-slate-950/80 text-slate-300'

  return (
    <div className={`rounded-full px-3 py-2 text-xs ${toneClassName}`}>
      <span className="text-slate-500">{label}:</span>{' '}
      <span className="font-medium text-slate-100">{value}</span>
    </div>
  )
}

function GuidanceCard({
  title,
  value,
}: {
  title: string
  value: string | null
}) {
  if (!value) {
    return null
  }

  return (
    <div className="rounded-[1.25rem] border border-slate-800 bg-slate-950/70 px-4 py-3">
      <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{title}</p>
      <p className="mt-1 text-sm leading-6 text-slate-200">{value}</p>
    </div>
  )
}

function GuidanceChipGroup({
  title,
  values,
}: {
  title: string
  values: string[] | null
}) {
  const normalizedValues = (values ?? [])
    .map((value) => normalizeDecisionTag(value))
    .filter((value): value is NonNullable<ReturnType<typeof normalizeDecisionTag>> => Boolean(value))

  if (normalizedValues.length === 0) {
    return null
  }

  const uniqueValues = Array.from(
    new Map(normalizedValues.map((value) => [value.label.toLowerCase(), value])).values()
  )
  const visibleValues = uniqueValues.slice(0, 4)
  const moreCount = Math.max(0, uniqueValues.length - visibleValues.length)

  return (
    <div className="space-y-2">
      <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-2">
        {visibleValues.map((value) => (
          <span
            key={value.label}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${decisionTagToneClassName(value.category)}`}
          >
            {value.label}
          </span>
        ))}
        {moreCount > 0 ? (
          <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-400">
            +{moreCount} more
          </span>
        ) : null}
      </div>
    </div>
  )
}

function LotRow({
  lot,
  bottleId,
}: {
  lot: InventoryLotRecord
  bottleId: string
}) {
  return (
    <article className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-200">
              {lot.quantity} bottle{lot.quantity === 1 ? '' : 's'}
            </span>
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
              {buildLocationLabel(lot)}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-300">
              {lot.source_type.replaceAll('_', ' ')}
            </span>
          </div>

          <div className="grid gap-2 text-xs text-slate-300 sm:grid-cols-2">
            <p>
              <span className="text-slate-500">Source:</span> {lot.source_person_or_place ?? 'Not set'}
            </p>
            <p>
              <span className="text-slate-500">Occasion:</span> {lot.occasion ?? 'Not set'}
            </p>
            <p>
              <span className="text-slate-500">Acquired:</span> {lot.acquired_at ?? 'Not set'}
            </p>
            <p>
              <span className="text-slate-500">Gift safety:</span> {lot.gift_safety.replaceAll('_', ' ')}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm leading-5 text-slate-300">
              <span className="text-slate-500">Provenance:</span>{' '}
              {lot.provenance_note ?? 'No provenance note yet.'}
            </p>
            <p className="text-sm leading-5 text-slate-300">
              <span className="text-slate-500">Social note:</span>{' '}
              {lot.social_note ?? 'No social note yet.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 md:flex md:flex-col md:items-stretch">
          <Link
            href={`/lots/${lot.id}/edit`}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-3 text-xs font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Edit lot
          </Link>
          <form action={deleteLotAction}>
            <input type="hidden" name="lot_id" value={lot.id} />
            <input type="hidden" name="bottle_id" value={bottleId} />
            <button
              type="submit"
              className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-100 transition hover:bg-rose-500/20"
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

  const coverPhoto = bottle.cover_photo
  const additionalPhotos = coverPhoto
    ? bottle.photos.filter((photo) => photo.id !== coverPhoto.id)
    : bottle.photos
  const hasGuidance =
    Boolean(bottle.value_band) ||
    Boolean(bottle.drink_window_status) ||
    Boolean(bottle.drink_window_note) ||
    Boolean(bottle.serving_notes) ||
    Boolean(bottle.plain_english_take) ||
    Boolean(bottle.food_pairings?.length) ||
    Boolean(bottle.good_for_tags?.length)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-300/40 hover:text-amber-200"
        >
          Back to inventory
        </Link>
      </div>

      <section className="rounded-[1.75rem] border border-slate-700/70 bg-slate-950/65 p-5 shadow-soft sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-5">
          <div className="w-full overflow-hidden rounded-[1.45rem] border border-slate-800/80 bg-slate-900/70 lg:w-[14.5rem] xl:w-[16rem]">
            <div className="aspect-[4/3] sm:aspect-[5/4]">
              <PhotoFrame
                src={coverPhoto?.signed_url ?? null}
                alt={`${bottle.producer} ${bottle.bottle_name} cover photo`}
                label="Bottle photo"
                className="rounded-none"
              />
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                {bottle.beverage_category.replaceAll('_', ' ')}
              </span>
              {bottle.favorite ? (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
                  Favorite
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              {bottle.producer}
            </h1>
            <p className="text-lg text-slate-300">{bottle.bottle_name}</p>
            <p className="text-sm leading-6 text-slate-400">
              {displayVintage(bottle.vintage)}
              {bottle.region_country ? ` - ${bottle.region_country}` : ''}
              {bottle.grape_varietal_style ? ` - ${bottle.grape_varietal_style}` : ''}
            </p>

            <div className="flex flex-wrap gap-2 text-[11px] font-medium text-slate-200">
              <span className="rounded-full border border-slate-800 bg-slate-950/70 px-2.5 py-1">
                {bottle.active_quantity} bottle{bottle.active_quantity === 1 ? '' : 's'}
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-950/70 px-2.5 py-1">
                {bottle.active_lot_count} lot{bottle.active_lot_count === 1 ? '' : 's'}
              </span>
              <span className="rounded-full border border-slate-800 bg-slate-950/70 px-2.5 py-1">
                {bottle.lots[0] ? buildCompactLocationLabel(bottle.lots[0]) : 'No active lot'}
              </span>
            </div>
          </div>
        </div>

        {hasGuidance ? (
          <section className="mt-4 space-y-3 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/60 p-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Guidance
              </p>
              <h2 className="text-lg font-semibold text-slate-50">Quick guidance</h2>
              <p className="text-sm leading-6 text-slate-400">
                The bottle summary below comes from AI review and can be edited later.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <GuidanceChip
                label="Value band"
                value={formatValueBandLabel(bottle.value_band)}
                tone="value"
              />
              <GuidanceChip
                label="Drink window"
                value={formatDrinkWindowStatusLabel(bottle.drink_window_status)}
                tone="drink"
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <GuidanceCard title="Plain English take" value={bottle.plain_english_take} />
              <GuidanceCard title="Drink window note" value={bottle.drink_window_note} />
              <GuidanceCard title="Serving notes" value={bottle.serving_notes} />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <GuidanceChipGroup title="Food pairings" values={bottle.food_pairings} />
              <GuidanceChipGroup title="Good for tags" values={bottle.good_for_tags} />
            </div>
          </section>
        ) : null}

        <div className="mt-4 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/60 p-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Bottle notes
            </p>
            <h2 className="text-lg font-semibold text-slate-50">Notes</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            {bottle.notes ?? 'No manual note yet.'}
          </p>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
          <Link
            href={`/bottles/${bottle.id}/edit`}
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-amber-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
          >
            Edit bottle
          </Link>
          <Link
            href={`/bottles/${bottle.id}/lots/new`}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-4 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Add lot
          </Link>
          <Link
            href={`/bottles/${bottle.id}/photos`}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-4 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Photos
          </Link>
          <Link
            href={`/bottles/${bottle.id}/improve`}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-amber-300/30 bg-amber-300/10 px-4 text-sm font-medium text-amber-100 transition hover:bg-amber-300/20 hover:text-amber-50"
          >
            Improve with AI
          </Link>
          <form action={deleteBottleAction}>
            <input type="hidden" name="bottle_id" value={bottle.id} />
            <button
              type="submit"
              className="inline-flex min-h-10 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20 sm:col-span-2 lg:col-span-1"
            >
              Archive bottle
            </button>
          </form>
        </div>
      </section>

      {additionalPhotos.length > 0 ? (
        <section className="space-y-3 rounded-[1.75rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Additional photos
            </p>
            <h2 className="text-xl font-semibold text-slate-50">Additional photos</h2>
          </div>

          <PhotoGallery
            bottleId={bottle.id}
            photos={additionalPhotos}
            returnTo={`/bottles/${bottle.id}`}
            showActions
            variant="strip"
          />
        </section>
      ) : null}

      <section className="space-y-3 rounded-[1.75rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Lots
          </p>
          <h2 className="text-xl font-semibold text-slate-50">Lots</h2>
        </div>

        <div className="space-y-3">
          {bottle.lots.length === 0 ? (
            <div className="rounded-[1.35rem] border border-dashed border-slate-700 bg-slate-950/70 p-4 text-sm text-slate-400">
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
