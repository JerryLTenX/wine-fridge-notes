import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { BottleImprovementWorkspace } from '@/components/bottle-improvement-workspace'
import {
  getBottleImprovementRunById,
  getLatestBottleImprovementRun,
} from '@/lib/bottle-improvements'
import { displayVintage, getBottleDetail } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

function statusLabel(value: string) {
  return value.replaceAll('_', ' ')
}

export default async function BottleImprovementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ runId?: string | string[] }>
}) {
  const { id: bottleId } = await params
  const householdId = await requireHouseholdId()
  const bottle = await getBottleDetail(householdId, bottleId)

  if (!bottle) {
    notFound()
  }

  const resolvedSearchParams = await searchParams
  const requestedRunId = Array.isArray(resolvedSearchParams.runId)
    ? resolvedSearchParams.runId[0] ?? null
    : resolvedSearchParams.runId ?? null

  let run = requestedRunId ? await getBottleImprovementRunById(householdId, requestedRunId) : null

  if (!run) {
    run = await getLatestBottleImprovementRun(householdId, bottle.id)
  }

  if (run?.status === 'applied' || run?.applied_at) {
    redirect(`/bottles/${bottle.id}`)
  }

  const hasPhotos = bottle.photos.length > 0

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Link
            href={`/bottles/${bottle.id}`}
            className="inline-flex items-center rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to bottle
          </Link>
          <div className="space-y-1">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Improve with AI
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
              Improve guidance
            </h1>
            <p className="text-sm leading-6 text-slate-300">
              {bottle.producer} - {bottle.bottle_name}
            </p>
            <p className="text-xs leading-5 text-slate-500">
              {displayVintage(bottle.vintage)}
              {bottle.region_country ? ` - ${bottle.region_country}` : ''}
              {bottle.grape_varietal_style ? ` - ${bottle.grape_varietal_style}` : ''}
            </p>
            <p className="max-w-2xl text-sm leading-6 text-slate-400">
              Use the saved bottle photos and current bottle data to improve guidance only. Identity
              stays a warning unless you manually edit it later.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100">
            {statusLabel(run?.status ?? 'no run')}
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100">
            {bottle.photos.length} photo{bottle.photos.length === 1 ? '' : 's'}
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100">
            {bottle.active_lot_count} lot{bottle.active_lot_count === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {!hasPhotos ? (
        <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Photos required
            </p>
            <h2 className="text-lg font-semibold text-slate-50">Add saved photos first</h2>
            <p className="text-sm leading-6 text-slate-400">
              Improve guidance uses the bottle&apos;s saved photos. Add at least one bottle photo,
              then come back here to start a conservative improvement run.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/bottles/${bottle.id}/photos`}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
            >
              Add photos
            </Link>
            <Link
              href={`/bottles/${bottle.id}`}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
            >
              Back to bottle
            </Link>
          </div>
        </section>
      ) : (
        <BottleImprovementWorkspace key={run?.id ?? 'no-run'} bottle={bottle} run={run} />
      )}
    </div>
  )
}
