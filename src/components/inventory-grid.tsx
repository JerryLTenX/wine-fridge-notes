import Link from 'next/link'

import { PhotoFrame } from '@/components/photo-frame'
import {
  buildCompactLocationLabel,
  buildDecisionTags,
  displayVintage,
  formatDrinkWindowStatusLabel,
  formatValueBandLabel,
  decisionTagToneClassName,
  type BottleSummary,
} from '@/lib/inventory'

function drinkStatusToneClass(status: string | null) {
  switch (status) {
    case 'drink_now':
      return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-100'
    case 'drink_soon':
      return 'border-amber-400/25 bg-amber-400/10 text-amber-100'
    case 'hold':
      return 'border-sky-400/25 bg-sky-400/10 text-sky-100'
    case 'past_peak':
      return 'border-rose-400/25 bg-rose-400/10 text-rose-100'
    default:
      return 'border-slate-700 bg-slate-950/80 text-slate-300'
  }
}

function neutralChipClassName() {
  return 'border border-slate-700 bg-slate-950/80 text-slate-200'
}

function valueBandToneClass(value: string | null) {
  switch (value) {
    case 'everyday':
      return 'border-slate-700 bg-slate-950/80 text-slate-200'
    case 'nice_casual':
      return 'border-sky-400/20 bg-sky-400/10 text-sky-100'
    case 'nice_dinner_gift':
      return 'border-amber-400/20 bg-amber-400/10 text-amber-100'
    case 'special':
      return 'border-fuchsia-400/20 bg-fuchsia-400/10 text-fuchsia-100'
    case 'very_special':
      return 'border-rose-400/20 bg-rose-400/10 text-rose-100'
    default:
      return 'border-slate-700 bg-slate-950/80 text-slate-300'
  }
}

function BottleCard({ bottle }: { bottle: BottleSummary }) {
  const primaryLot = bottle.lots[0]
  const coverLabel = bottle.cover_photo ? bottle.cover_photo.photo_role.replaceAll('_', ' ') : 'Bottle photo'
  const decisionTags = buildDecisionTags(bottle, 4)
  const locationLabel = primaryLot ? buildCompactLocationLabel(primaryLot) : 'No active lot'
  const quantityLabel = `${bottle.active_quantity} bottle${bottle.active_quantity === 1 ? '' : 's'}`

  return (
    <Link
      href={`/bottles/${bottle.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-slate-800/80 bg-slate-950/70 shadow-soft transition hover:-translate-y-0.5 hover:border-amber-300/30 focus:outline-none focus:ring-2 focus:ring-amber-300/40"
      aria-label={`${bottle.producer} ${bottle.bottle_name}`}
    >
      <div className="overflow-hidden border-b border-slate-800 bg-slate-900/70">
        <div className="h-40 sm:h-48">
          <PhotoFrame
            src={bottle.cover_photo?.signed_url ?? null}
            alt={`${bottle.producer} ${bottle.bottle_name} cover photo`}
            label={coverLabel}
            className="rounded-none"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-300/80">
              {bottle.beverage_category.replaceAll('_', ' ')}
            </p>
            <h3 className="truncate text-base font-semibold text-slate-50 transition group-hover:text-amber-200">
              {bottle.producer}
            </h3>
            <p className="line-clamp-2 text-sm leading-5 text-slate-300">
              {bottle.bottle_name}
            </p>
            <p className="text-xs leading-5 text-slate-500">
              {displayVintage(bottle.vintage)}
              {bottle.region_country ? ` · ${bottle.region_country}` : ''}
            </p>
          </div>
          {bottle.favorite ? (
            <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
              Favorite
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] font-medium">
          <span className={`rounded-full px-2.5 py-1 ${drinkStatusToneClass(bottle.drink_window_status)}`}>
            {formatDrinkWindowStatusLabel(bottle.drink_window_status)}
          </span>
          <span className={`rounded-full px-2.5 py-1 ${valueBandToneClass(bottle.value_band)}`}>
            {formatValueBandLabel(bottle.value_band)}
          </span>
          <span className={`rounded-full px-2.5 py-1 ${neutralChipClassName()}`}>
            {locationLabel}
          </span>
          <span className={`rounded-full px-2.5 py-1 ${neutralChipClassName()}`}>
            {quantityLabel}
          </span>
        </div>

        {decisionTags.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2 text-[11px] font-medium text-slate-200">
            {decisionTags.tags.map((tag) => (
              <span
                key={tag.label}
                className={`rounded-full px-2.5 py-1 ${decisionTagToneClassName(tag.category)}`}
              >
                {tag.label}
              </span>
            ))}
            {decisionTags.moreCount > 0 ? (
              <span className="rounded-full border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-slate-400">
                +{decisionTags.moreCount} more
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  )
}

export function InventoryGrid({
  bottles,
}: {
  bottles: BottleSummary[]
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
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {bottles.map((bottle) => (
          <BottleCard key={bottle.id} bottle={bottle} />
        ))}
      </div>
    </section>
  )
}
