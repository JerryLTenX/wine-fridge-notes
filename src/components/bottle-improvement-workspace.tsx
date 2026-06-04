'use client'
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import {
  drinkWindowStatusValues,
  valueBandValues,
  type BottleDetail,
} from '@/lib/inventory'
import type { BottleImprovementRunRecord } from '@/lib/bottle-improvements'

function statusLabel(value: string) {
  return value.replaceAll('_', ' ')
}

function displayValue(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return 'Not set'
  }

  return String(value)
}

function joinLines(values: string[] | null | undefined) {
  return (values ?? []).join('\n')
}

function photoRoleLabel(value: string) {
  return value.replaceAll('_', ' ')
}

function chooseGuidanceValue<T>(suggested: T | null | undefined, current: T | null | undefined) {
  return suggested ?? current ?? null
}

function chooseListValue(suggested: string[] | null | undefined, current: string[] | null | undefined) {
  if (suggested && suggested.length > 0) {
    return suggested
  }

  return current ?? []
}

function Chip({
  label,
  value,
}: {
  label: string
  value: string | null
}) {
  if (!value) {
    return null
  }

  return (
    <div className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-300">
      <span className="text-slate-500">{label}:</span>{' '}
      <span className="font-medium text-slate-100">{value}</span>
    </div>
  )
}

function ComparisonCard({
  title,
  current,
  suggested,
  children,
  note,
}: {
  title: string
  current: string
  suggested: string
  children: ReactNode
  note?: string
}) {
  return (
    <article className="space-y-3 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/70 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-50">{title}</p>
          {note ? <p className="text-xs leading-5 text-slate-500">{note}</p> : null}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 px-3 py-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Current</p>
          <p className="mt-1 text-sm leading-6 text-slate-200">{current}</p>
        </div>
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 px-3 py-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-amber-200/80">Suggested</p>
          <p className="mt-1 text-sm leading-6 text-amber-50">{suggested}</p>
        </div>
      </div>

      {children}
    </article>
  )
}

function LabelValueComparison({
  label,
  current,
  suggested,
}: {
  label: string
  current: string | null
  suggested: string | null
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 px-3 py-2">
      <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <div className="mt-1 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-300">
          Current: {current ?? 'Not set'}
        </span>
        <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-amber-100">
          Suggested: {suggested ?? 'Not set'}
        </span>
      </div>
    </div>
  )
}

function Select({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string
  name: string
  options: readonly string[]
  defaultValue: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      >
        <option value="">Not set</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {statusLabel(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

function Textarea({
  label,
  name,
  defaultValue,
  rows = 3,
}: {
  label: string
  name: string
  defaultValue: string
  rows?: number
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      />
    </label>
  )
}

function buildEditableGuidanceDefaults(
  bottle: BottleDetail,
  run: BottleImprovementRunRecord
): {
  value_band: string
  drink_window_status: string
  drink_window_note: string
  serving_notes: string
  food_pairings: string
  good_for_tags: string
  plain_english_take: string
} {
  const suggested = run.suggested_json?.suggested_profile_updates

  const valueBand = chooseGuidanceValue(suggested?.value_band.value, bottle.value_band)
  const drinkWindowStatus = chooseGuidanceValue(
    suggested?.drink_window_status.value,
    bottle.drink_window_status
  )
  const drinkWindowNote = chooseGuidanceValue(
    suggested?.drink_window_note.value,
    bottle.drink_window_note
  )
  const servingNotes = chooseGuidanceValue(suggested?.serving_notes.value, bottle.serving_notes)
  const foodPairings = chooseListValue(suggested?.food_pairings.value, bottle.food_pairings)
  const goodForTags = chooseListValue(suggested?.good_for_tags.value, bottle.good_for_tags)
  const plainEnglishTake = chooseGuidanceValue(
    suggested?.plain_english_take.value,
    bottle.plain_english_take
  )

  return {
    value_band: valueBand ?? '',
    drink_window_status: drinkWindowStatus ?? '',
    drink_window_note: drinkWindowNote ?? '',
    serving_notes: servingNotes ?? '',
    food_pairings: joinLines(foodPairings),
    good_for_tags: joinLines(goodForTags),
    plain_english_take: plainEnglishTake ?? '',
  }
}

function statusTone(status: BottleImprovementRunRecord['status']) {
  if (status === 'needs_review') {
    return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
  }

  if (status === 'failed') {
    return 'border-rose-400/30 bg-rose-400/10 text-rose-200'
  }

  if (status === 'analyzing') {
    return 'border-amber-400/30 bg-amber-400/10 text-amber-200'
  }

  if (status === 'applied') {
    return 'border-slate-700 bg-slate-950/80 text-slate-200'
  }

  return 'border-slate-700 bg-slate-950/80 text-slate-200'
}

function identityWatchLabel(value: string | number | null | undefined) {
  return displayValue(value)
}

function warningList({
  bottle,
  run,
}: {
  bottle: BottleDetail
  run: BottleImprovementRunRecord
}) {
  const identity = run.suggested_json?.optional_identity_warnings

  if (!identity) {
    return null
  }

  return (
    <section className="space-y-3 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/70 p-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
          Identity watch
        </p>
        <h3 className="text-base font-semibold text-slate-50">Suggestions only</h3>
        <p className="text-sm leading-6 text-slate-400">
          These fields are not auto-applied here. Use them as a caution list before making manual
          edits elsewhere.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <LabelValueComparison
          label="Producer"
          current={identityWatchLabel(bottle.producer)}
          suggested={identityWatchLabel(identity.producer?.value)}
        />
        <LabelValueComparison
          label="Bottle name"
          current={identityWatchLabel(bottle.bottle_name)}
          suggested={identityWatchLabel(identity.bottle_name?.value)}
        />
        <LabelValueComparison
          label="Vintage"
          current={identityWatchLabel(bottle.vintage)}
          suggested={identityWatchLabel(identity.vintage?.value)}
        />
        <LabelValueComparison
          label="Category"
          current={identityWatchLabel(bottle.beverage_category)}
          suggested={identityWatchLabel(identity.beverage_category?.value)}
        />
        <LabelValueComparison
          label="Region / country"
          current={identityWatchLabel(bottle.region_country)}
          suggested={identityWatchLabel(identity.region_country?.value)}
        />
        <LabelValueComparison
          label="Varietal / style"
          current={identityWatchLabel(bottle.grape_varietal_style)}
          suggested={identityWatchLabel(identity.grape_varietal_style?.value)}
        />
      </div>
    </section>
  )
}

export function BottleImprovementWorkspace({
  bottle,
  run,
}: {
  bottle: BottleDetail
  run: BottleImprovementRunRecord | null
}) {
  const router = useRouter()
  const [startPending, setStartPending] = useState(false)
  const [analyzePending, setAnalyzePending] = useState(false)
  const [discardPending, setDiscardPending] = useState(false)
  const [applyPending, setApplyPending] = useState(false)
  const [error, setError] = useState<string | null>(run?.analysis_error ?? null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const suggested = run?.suggested_json ?? null
  const hasPhotos = bottle.photos.length > 0
  const defaults = run && suggested ? buildEditableGuidanceDefaults(bottle, run) : null

  const startOrRetryImprovement = async () => {
    if (startPending || !hasPhotos) {
      return
    }

    setStartPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/bottles/${bottle.id}/improvement-runs`, {
        method: 'POST',
      })

      const payload = (await response.json().catch(() => null)) as
        | { error?: string; run_id?: string }
        | null

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Could not start the improvement run.')
      }

      if (payload?.run_id) {
        router.push(`/bottles/${bottle.id}/improve?runId=${payload.run_id}`)
        router.refresh()
      } else {
        router.refresh()
      }
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : 'Could not start the improvement run.')
    } finally {
      setStartPending(false)
    }
  }

  const analyzeRun = async () => {
    if (!run || analyzePending) {
      return
    }

    setAnalyzePending(true)
    setError(null)

    try {
      const response = await fetch(`/api/bottle-improvement-runs/${run.id}/analyze`, {
        method: 'POST',
      })

      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Unable to analyze this bottle.')
      }

      router.refresh()
    } catch (analysisError) {
      setError(analysisError instanceof Error ? analysisError.message : 'Unable to analyze this bottle.')
    } finally {
      setAnalyzePending(false)
    }
  }

  const discardRun = async () => {
    if (!run || discardPending) {
      return
    }

    setDiscardPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/bottle-improvement-runs/${run.id}/discard`, {
        method: 'POST',
      })

      const payload = (await response.json().catch(() => null)) as
        | { error?: string; redirect_to?: string }
        | null

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Could not discard this improvement run.')
      }

      if (payload?.redirect_to) {
        router.push(payload.redirect_to)
      } else {
        router.push(`/bottles/${bottle.id}`)
      }

      router.refresh()
    } catch (discardError) {
      setError(discardError instanceof Error ? discardError.message : 'Could not discard this improvement run.')
    } finally {
      setDiscardPending(false)
    }
  }

  const handleApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!run || applyPending) {
      return
    }

    setApplyPending(true)
    setError(null)
    setFieldErrors({})

    try {
      const formData = new FormData(event.currentTarget)
      const response = await fetch(`/api/bottle-improvement-runs/${run.id}/apply`, {
        method: 'POST',
        body: formData,
      })

      const payload = (await response.json().catch(() => null)) as
        | { error?: string; field_errors?: Record<string, string>; redirect_to?: string }
        | null

      if (!response.ok) {
        setFieldErrors(payload?.field_errors ?? {})
        throw new Error(payload?.error ?? 'Unable to apply the bottle update.')
      }

      if (payload?.redirect_to) {
        router.push(payload.redirect_to)
        router.refresh()
        return
      }

      throw new Error('The bottle update could not be saved.')
    } catch (applyError) {
      setError(applyError instanceof Error ? applyError.message : 'Unable to apply the bottle update.')
    } finally {
      setApplyPending(false)
    }
  }

  const actionLabel =
    run?.status === 'failed'
      ? 'Retry analysis'
      : run?.status === 'analyzing'
        ? 'Analyzing...'
        : run?.status === 'needs_review'
          ? 'Re-run analysis'
          : 'Analyze guidance'

  const canAnalyze = hasPhotos && run && run.status !== 'analyzing'
  const isDiscardedRun = run?.status === 'discarded'

  return (
    <div className="space-y-5">
      {error ? (
        <div className="rounded-[1.35rem] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <section className="rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Improve with AI
              </p>
              <h2 className="text-xl font-semibold text-slate-50">Improve bottle guidance</h2>
              <p className="max-w-2xl text-sm leading-6 text-slate-400">
                This conservative mode uses the saved bottle photos and the current bottle record to
                improve practical guidance only. Identity fields remain warnings unless you edit
                them manually elsewhere.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(run?.status ?? 'created')}`}>
                {run ? statusLabel(run.status) : 'No run yet'}
              </span>
              <Chip label="Photos" value={`${bottle.photos.length}`} />
              <Chip label="Lots" value={`${bottle.active_lot_count}`} />
              <Chip label="Active bottles" value={`${bottle.active_quantity}`} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:w-[18rem]">
            <Link
              href={`/bottles/${bottle.id}`}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-4 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
            >
              Back to bottle
            </Link>
            <Link
              href={`/bottles/${bottle.id}/photos`}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-4 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
            >
              View photos
            </Link>
            {run && !isDiscardedRun ? (
              <>
                <button
                  type="button"
                  onClick={analyzeRun}
                  disabled={!canAnalyze}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {analyzePending ? 'Analyzing...' : actionLabel}
                </button>
                <button
                  type="button"
                  onClick={discardRun}
                  disabled={discardPending}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {discardPending ? 'Discarding...' : 'Discard run'}
                </button>
              </>
            ) : run && isDiscardedRun ? (
              <button
                type="button"
                onClick={startOrRetryImprovement}
                disabled={!hasPhotos || startPending}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {startPending ? 'Starting...' : 'Start a new run'}
              </button>
            ) : (
              <button
                type="button"
                onClick={startOrRetryImprovement}
                disabled={!hasPhotos || startPending}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {startPending ? 'Starting...' : 'Start improvement'}
              </button>
            )}
          </div>
        </div>

        {!hasPhotos ? (
          <div className="mt-4 rounded-[1.35rem] border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
            Add at least one saved bottle photo first. This conservative improve mode uses the
            bottle&apos;s photos rather than text alone.
          </div>
        ) : null}

        {run?.analysis_error ? (
          <div className="mt-4 rounded-[1.35rem] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            {run.analysis_error}
          </div>
        ) : null}

        {run?.suggested_json?.warnings?.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {run.suggested_json.warnings.map((warning) => (
              <span
                key={warning}
                className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-100"
              >
                {warning}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      {hasPhotos ? (
        <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Saved photos
            </p>
            <h3 className="text-lg font-semibold text-slate-50">Bottle photos</h3>
            <p className="text-sm leading-6 text-slate-400">
              The improve mode reads the saved bottle photos below.
            </p>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex gap-2.5 snap-x snap-mandatory">
              {bottle.photos.map((photo, index) => (
                <article
                  key={photo.id}
                  className="relative min-w-[11rem] max-w-[11rem] snap-start overflow-hidden rounded-[1.25rem] border border-slate-800/80 bg-slate-950/70 sm:min-w-[12.5rem] sm:max-w-[12.5rem]"
                >
                  <div className="aspect-[4/5] bg-slate-900">
                    {photo.signed_url ? (
                      <img
                        src={photo.signed_url}
                        alt={`${photoRoleLabel(photo.photo_role)} photo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-slate-400">
                        Image unavailable
                      </div>
                    )}
                  </div>

                  <div className="absolute left-3 top-3 flex max-w-[calc(100%-5.75rem)] flex-wrap gap-2">
                    <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur">
                      {photoRoleLabel(photo.photo_role)}
                    </span>
                    {photo.photo_role === 'front_label' ? (
                      <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur">
                        Lead
                      </span>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {run?.status === 'needs_review' && suggested && defaults ? (
        <form onSubmit={handleApply} className="space-y-5">
          <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Guidance review
              </p>
              <h3 className="text-lg font-semibold text-slate-50">Review and apply guidance</h3>
              <p className="text-sm leading-6 text-slate-400">
                The fields below default to the suggested values. Current values stay visible so you
                can compare before applying updates.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <ComparisonCard
                title="Value band"
                current={displayValue(bottle.value_band)}
                suggested={displayValue(suggested.suggested_profile_updates.value_band.value)}
                note="Edit the final value before applying."
              >
                <Select
                  label="Final value"
                  name="value_band"
                  options={valueBandValues}
                  defaultValue={defaults.value_band}
                />
              </ComparisonCard>

              <ComparisonCard
                title="Drink window"
                current={displayValue(bottle.drink_window_status)}
                suggested={displayValue(suggested.suggested_profile_updates.drink_window_status.value)}
              >
                <Select
                  label="Final value"
                  name="drink_window_status"
                  options={drinkWindowStatusValues}
                  defaultValue={defaults.drink_window_status}
                />
              </ComparisonCard>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <ComparisonCard
                title="Drink window note"
                current={displayValue(bottle.drink_window_note)}
                suggested={displayValue(suggested.suggested_profile_updates.drink_window_note.value)}
              >
                <Textarea
                  label="Final value"
                  name="drink_window_note"
                  defaultValue={defaults.drink_window_note}
                  rows={3}
                />
              </ComparisonCard>

              <ComparisonCard
                title="Serving notes"
                current={displayValue(bottle.serving_notes)}
                suggested={displayValue(suggested.suggested_profile_updates.serving_notes.value)}
              >
                <Textarea
                  label="Final value"
                  name="serving_notes"
                  defaultValue={defaults.serving_notes}
                  rows={3}
                />
              </ComparisonCard>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <ComparisonCard
                title="Food pairings"
                current={displayValue(joinLines(bottle.food_pairings))}
                suggested={displayValue(
                  joinLines(suggested.suggested_profile_updates.food_pairings.value)
                )}
                note="Use commas or line breaks."
              >
                <Textarea
                  label="Final value"
                  name="food_pairings"
                  defaultValue={defaults.food_pairings}
                  rows={4}
                />
              </ComparisonCard>

              <ComparisonCard
                title="Good for tags"
                current={displayValue(joinLines(bottle.good_for_tags))}
                suggested={displayValue(joinLines(suggested.suggested_profile_updates.good_for_tags.value))}
                note="Use commas or line breaks."
              >
                <Textarea
                  label="Final value"
                  name="good_for_tags"
                  defaultValue={defaults.good_for_tags}
                  rows={4}
                />
              </ComparisonCard>
            </div>

            <ComparisonCard
              title="Plain English take"
              current={displayValue(bottle.plain_english_take)}
              suggested={displayValue(suggested.suggested_profile_updates.plain_english_take.value)}
            >
              <Textarea
                label="Final value"
                name="plain_english_take"
                defaultValue={defaults.plain_english_take}
                rows={3}
              />
            </ComparisonCard>

          {warningList({ bottle, run })}
          </section>

          <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Apply updates
              </p>
              <h3 className="text-lg font-semibold text-slate-50">Save the guidance update</h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="submit"
                disabled={applyPending}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {applyPending ? 'Applying...' : 'Apply updates'}
              </button>
              <Link
                href={`/bottles/${bottle.id}`}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
              >
                Cancel
              </Link>
            </div>

            {Object.keys(fieldErrors).length > 0 ? (
              <div className="space-y-2 rounded-[1.35rem] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100">
                <p className="font-medium">Check the highlighted fields and try again.</p>
                <div className="space-y-1 text-xs text-rose-200">
                  {Object.entries(fieldErrors).map(([field, message]) => (
                    <p key={field}>
                      <span className="font-medium">{field}:</span> {message}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </form>
      ) : run && !isDiscardedRun ? (
        <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Review pending
            </p>
            <h3 className="text-lg font-semibold text-slate-50">
              {run.status === 'failed'
                ? 'Retry the run to generate suggestions again'
                : run.status === 'analyzing'
                  ? 'Analysis is running'
                  : 'Analyze to generate a review'}
            </h3>
            <p className="text-sm leading-6 text-slate-400">
              {run.status === 'failed'
                ? 'The run failed safely. You can retry analysis on this same run or discard it and start over.'
                : run.status === 'analyzing'
                  ? 'Please wait for the model to finish. Refreshing the page will keep this state.'
                  : 'Tap Analyze to generate structured guidance suggestions from the bottle photos.'}
            </p>
          </div>
        </section>
      ) : run && isDiscardedRun ? (
        <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Run closed
            </p>
            <h3 className="text-lg font-semibold text-slate-50">This run was discarded</h3>
            <p className="text-sm leading-6 text-slate-400">
              The discarded run is kept for history, but it will not be analyzed or applied again.
              Start a new run if you want fresh guidance suggestions.
            </p>
          </div>

          <button
            type="button"
            onClick={startOrRetryImprovement}
            disabled={!hasPhotos || startPending}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {startPending ? 'Starting...' : 'Start a new run'}
          </button>
        </section>
      ) : null}

    </div>
  )
}
