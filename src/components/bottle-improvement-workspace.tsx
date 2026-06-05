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
  formatDrinkWindowStatusLabel,
  formatValueBandLabel,
} from '@/lib/inventory'
import type {
  BottleImprovementRunRecord,
} from '@/lib/bottle-improvements'
import {
  formatBottleImprovementPrimaryActionLabel,
  formatBottleImprovementRunStatus,
  formatBottleImprovementStatusHint,
} from '@/lib/bottle-improvements'

function joinList(values: string[] | null | undefined) {
  return (values ?? []).join(', ')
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

function statusLabel(name: string, value: string) {
  if (name === 'value_band') {
    return formatValueBandLabel(value as (typeof valueBandValues)[number])
  }

  if (name === 'drink_window_status') {
    return formatDrinkWindowStatusLabel(value as (typeof drinkWindowStatusValues)[number])
  }

  return value.replaceAll('_', ' ')
}

type FieldMode = 'current' | 'suggestion' | 'edit'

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

function ModePill({
  label,
  active,
  disabled = false,
  onClick,
}: {
  label: string
  active: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-9 items-center justify-center rounded-full px-3 text-xs font-medium transition ${
        active
          ? 'border border-amber-300/40 bg-amber-300/10 text-amber-100'
          : 'border border-slate-800 bg-slate-950/80 text-slate-300 hover:border-amber-300/30 hover:text-amber-100'
      } disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {label}
    </button>
  )
}

function FieldShell({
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
      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-50">{title}</p>
        {note ? <p className="text-xs leading-5 text-slate-500">{note}</p> : null}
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

function ModeRow({
  mode,
  onModeChange,
  hasSuggestion,
}: {
  mode: FieldMode
  onModeChange: (mode: FieldMode) => void
  hasSuggestion: boolean
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <ModePill label="Keep current" active={mode === 'current'} onClick={() => onModeChange('current')} />
      <ModePill
        label="Use suggestion"
        active={mode === 'suggestion'}
        disabled={!hasSuggestion}
        onClick={() => onModeChange('suggestion')}
      />
      <ModePill label="Edit final" active={mode === 'edit'} onClick={() => onModeChange('edit')} />
    </div>
  )
}

function GuidanceTextEditor({
  title,
  name,
  current,
  suggested,
  defaultValue,
  error,
  help,
  rows = 3,
}: {
  title: string
  name: string
  current: string | null
  suggested: string | null
  defaultValue: string
  error?: string
  help?: string
  rows?: number
}) {
  const currentValue = current ?? ''
  const suggestedValue = suggested ?? ''
  const hasSuggestion = suggestedValue.trim().length > 0
  const initialMode: FieldMode = hasSuggestion ? 'suggestion' : currentValue ? 'current' : 'edit'
  const [mode, setMode] = useState<FieldMode>(initialMode)
  const [value, setValue] = useState(defaultValue)

  const applyMode = (nextMode: FieldMode) => {
    setMode(nextMode)

    if (nextMode === 'current') {
      setValue(currentValue)
      return
    }

    if (nextMode === 'suggestion') {
      setValue(hasSuggestion ? suggestedValue : currentValue)
    }
  }

  return (
    <FieldShell
      title={title}
      current={currentValue || 'Not set'}
      suggested={hasSuggestion ? suggestedValue : 'No change suggested'}
      note={help}
    >
      <ModeRow mode={mode} onModeChange={applyMode} hasSuggestion={hasSuggestion} />
      <textarea
        name={name}
        rows={rows}
        value={value}
        onChange={(event) => {
          const nextValue = event.target.value
          setValue(nextValue)
          if (nextValue === currentValue) {
            setMode('current')
          } else if (nextValue === suggestedValue) {
            setMode('suggestion')
          } else {
            setMode('edit')
          }
        }}
        className="mt-3 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      />
      {error ? <p className="mt-1 text-xs text-rose-300">{error}</p> : null}
    </FieldShell>
  )
}

function GuidanceSelectEditor({
  title,
  name,
  options,
  current,
  suggested,
  defaultValue,
  error,
  help,
  displayKind = 'raw',
}: {
  title: string
  name: string
  options: readonly string[]
  current: string | null
  suggested: string | null
  defaultValue: string
  error?: string
  help?: string
  displayKind?: 'raw' | 'value_band' | 'drink_window_status'
}) {
  const currentValue = current ?? ''
  const suggestedValue = suggested ?? ''
  const hasSuggestion = suggestedValue.trim().length > 0
  const initialMode: FieldMode = hasSuggestion ? 'suggestion' : currentValue ? 'current' : 'edit'
  const [mode, setMode] = useState<FieldMode>(initialMode)
  const [value, setValue] = useState(defaultValue)
  const formatDisplayValue = (nextValue: string) => {
    if (displayKind === 'value_band') {
      return formatValueBandLabel(nextValue as (typeof valueBandValues)[number])
    }

    if (displayKind === 'drink_window_status') {
      return formatDrinkWindowStatusLabel(nextValue as (typeof drinkWindowStatusValues)[number])
    }

    return nextValue
  }

  const applyMode = (nextMode: FieldMode) => {
    setMode(nextMode)

    if (nextMode === 'current') {
      setValue(currentValue)
      return
    }

    if (nextMode === 'suggestion') {
      setValue(hasSuggestion ? suggestedValue : currentValue)
    }
  }

  return (
    <FieldShell
      title={title}
      current={currentValue ? formatDisplayValue(currentValue) : 'Not set'}
      suggested={hasSuggestion ? formatDisplayValue(suggestedValue) : 'No change suggested'}
      note={help}
    >
      <ModeRow mode={mode} onModeChange={applyMode} hasSuggestion={hasSuggestion} />
      <select
        name={name}
        value={value}
        onChange={(event) => {
          const nextValue = event.target.value
          setValue(nextValue)
          if (nextValue === currentValue) {
            setMode('current')
          } else if (nextValue === suggestedValue) {
            setMode('suggestion')
          } else {
            setMode('edit')
          }
        }}
        className="mt-3 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      >
        <option value="">Not set</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {statusLabel(name, option)}
          </option>
        ))}
      </select>
      {error ? <p className="mt-1 text-xs text-rose-300">{error}</p> : null}
    </FieldShell>
  )
}

function GuidanceListEditor({
  title,
  name,
  current,
  suggested,
  defaultValue,
  error,
  help,
}: {
  title: string
  name: string
  current: string[] | null
  suggested: string[] | null
  defaultValue: string
  error?: string
  help?: string
}) {
  const currentValue = (current ?? []).join(', ')
  const suggestedValue = (suggested ?? []).join(', ')
  const hasSuggestion = suggestedValue.trim().length > 0
  const initialMode: FieldMode = hasSuggestion ? 'suggestion' : currentValue ? 'current' : 'edit'
  const [mode, setMode] = useState<FieldMode>(initialMode)
  const [value, setValue] = useState(defaultValue)

  const applyMode = (nextMode: FieldMode) => {
    setMode(nextMode)

    if (nextMode === 'current') {
      setValue(currentValue)
      return
    }

    if (nextMode === 'suggestion') {
      setValue(hasSuggestion ? suggestedValue : currentValue)
    }
  }

  return (
    <FieldShell
      title={title}
      current={currentValue || 'Not set'}
      suggested={hasSuggestion ? suggestedValue : 'No change suggested'}
      note={help}
    >
      <ModeRow mode={mode} onModeChange={applyMode} hasSuggestion={hasSuggestion} />
      <textarea
        name={name}
        rows={4}
        value={value}
        onChange={(event) => {
          const nextValue = event.target.value
          setValue(nextValue)
          if (nextValue === currentValue) {
            setMode('current')
          } else if (nextValue === suggestedValue) {
            setMode('suggestion')
          } else {
            setMode('edit')
          }
        }}
        className="mt-3 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      />
      {error ? <p className="mt-1 text-xs text-rose-300">{error}</p> : null}
    </FieldShell>
  )
}

function IdentityWarningCard({
  label,
  current,
  suggested,
  confidence,
  notes,
  ambiguous,
}: {
  label: string
  current: string
  suggested: string | null
  confidence: string
  notes: string | null | undefined
  ambiguous: boolean
}) {
  const shouldShow =
    Boolean(suggested) ||
    Boolean(notes) ||
    ambiguous ||
    confidence === 'low' ||
    confidence === 'medium'

  if (!shouldShow) {
    return null
  }

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium text-slate-100">{label}</p>
        <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-300">
          {confidence}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-300">
          Current: {current}
        </span>
        <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-amber-100">
          {suggested ? `Suggested: ${suggested}` : 'No change suggested'}
        </span>
      </div>
      {notes ? <p className="mt-2 text-sm leading-6 text-slate-400">{notes}</p> : null}
      {ambiguous ? (
        <p className="mt-2 text-xs leading-5 text-amber-200/80">This field looks ambiguous.</p>
      ) : null}
    </article>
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
    food_pairings: joinList(foodPairings),
    good_for_tags: joinList(goodForTags),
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
  if (value === null || value === undefined || value === '') {
    return 'Not set'
  }

  return typeof value === 'number' ? String(value) : value.replaceAll('_', ' ')
}

function warningList({
  bottle,
  run,
}: {
  bottle: BottleDetail
  run: BottleImprovementRunRecord
}) {
  const identity = run.suggested_json?.optional_identity_warnings
  const fields = identity
    ? [
        {
          label: 'Producer',
          current: identityWatchLabel(bottle.producer),
          suggested: identity.producer?.value ? identityWatchLabel(identity.producer.value) : null,
          confidence: identity.producer?.confidence ?? 'unknown',
          notes: identity.producer?.notes,
          ambiguous: Boolean(identity.producer?.ambiguous),
        },
        {
          label: 'Bottle name',
          current: identityWatchLabel(bottle.bottle_name),
          suggested: identity.bottle_name?.value ? identityWatchLabel(identity.bottle_name.value) : null,
          confidence: identity.bottle_name?.confidence ?? 'unknown',
          notes: identity.bottle_name?.notes,
          ambiguous: Boolean(identity.bottle_name?.ambiguous),
        },
        {
          label: 'Vintage',
          current: identityWatchLabel(bottle.vintage),
          suggested:
            identity.vintage?.value === null || identity.vintage?.value === undefined
              ? null
              : identityWatchLabel(identity.vintage.value),
          confidence: identity.vintage?.confidence ?? 'unknown',
          notes: identity.vintage?.notes,
          ambiguous: Boolean(identity.vintage?.ambiguous),
        },
        {
          label: 'Beverage type',
          current: identityWatchLabel(bottle.beverage_category),
          suggested: identity.beverage_category?.value
            ? identityWatchLabel(identity.beverage_category.value)
            : null,
          confidence: identity.beverage_category?.confidence ?? 'unknown',
          notes: identity.beverage_category?.notes,
          ambiguous: Boolean(identity.beverage_category?.ambiguous),
        },
        {
          label: 'Region / country',
          current: identityWatchLabel(bottle.region_country),
          suggested: identity.region_country?.value ? identityWatchLabel(identity.region_country.value) : null,
          confidence: identity.region_country?.confidence ?? 'unknown',
          notes: identity.region_country?.notes,
          ambiguous: Boolean(identity.region_country?.ambiguous),
        },
        {
          label: 'Varietal / style',
          current: identityWatchLabel(bottle.grape_varietal_style),
          suggested: identity.grape_varietal_style?.value
            ? identityWatchLabel(identity.grape_varietal_style.value)
            : null,
          confidence: identity.grape_varietal_style?.confidence ?? 'unknown',
          notes: identity.grape_varietal_style?.notes,
          ambiguous: Boolean(identity.grape_varietal_style?.ambiguous),
        },
      ]
    : []

  const visibleFields = fields.filter(
    (field) =>
      Boolean(field.suggested) ||
      Boolean(field.notes) ||
      field.ambiguous ||
      field.confidence === 'low' ||
      field.confidence === 'medium'
  )

  if (visibleFields.length === 0) {
    return null
  }

  return (
    <section className="space-y-3 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/70 p-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
          Identity check
        </p>
        <h3 className="text-base font-semibold text-slate-50">Only review these if something looks off</h3>
        <p className="text-sm leading-6 text-slate-400">
          These fields are warnings only. We never apply them automatically in this flow.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {visibleFields.map((field) => (
          <IdentityWarningCard
            key={field.label}
            label={field.label}
            current={field.current}
            suggested={field.suggested}
            confidence={field.confidence}
            notes={field.notes}
            ambiguous={field.ambiguous}
          />
        ))}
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
  const [improvePending, setImprovePending] = useState(false)
  const [discardPending, setDiscardPending] = useState(false)
  const [applyPending, setApplyPending] = useState(false)
  const [error, setError] = useState<string | null>(run?.analysis_error ?? null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const suggested = run?.suggested_json ?? null
  const hasPhotos = bottle.photos.length > 0
  const defaults = run && suggested ? buildEditableGuidanceDefaults(bottle, run) : null
  const runStatus = run?.status ?? 'no_run'
  const shouldStartFreshRun =
    !run || runStatus === 'failed' || runStatus === 'discarded' || runStatus === 'applied'
  const canDiscardRun = Boolean(run && ['created', 'analyzing', 'needs_review', 'failed'].includes(run.status))

  const improveGuidance = async () => {
    if (improvePending || !hasPhotos) {
      return
    }

    setImprovePending(true)
    setError(null)

    try {
      let targetRunId = shouldStartFreshRun ? null : run?.id ?? null

      if (!targetRunId) {
        const response = await fetch(`/api/bottles/${bottle.id}/improvement-runs`, {
          method: 'POST',
        })

        const payload = (await response.json().catch(() => null)) as
          | { error?: string; run_id?: string }
          | null

        if (!response.ok) {
          throw new Error(payload?.error ?? 'Could not start the improvement run.')
        }

        targetRunId = payload?.run_id ?? targetRunId
      }

      if (!targetRunId) {
        throw new Error('Could not create or load an improvement run.')
      }

      const response = await fetch(`/api/bottle-improvement-runs/${targetRunId}/analyze`, {
        method: 'POST',
      })

      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null

      if (!response.ok) {
        throw new Error(payload?.error ?? 'Unable to improve this bottle.')
      }

      router.push(`/bottles/${bottle.id}/improve?runId=${targetRunId}`)
      router.refresh()
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : 'Could not improve this bottle.')
    } finally {
      setImprovePending(false)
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
    run ? formatBottleImprovementPrimaryActionLabel(run.status) : formatBottleImprovementPrimaryActionLabel('no_run')

  const canImprove = hasPhotos && run?.status !== 'analyzing'
  const isDiscardedRun = run?.status === 'discarded'

  return (
    <div className="space-y-5">
      {error ? (
        <div className="rounded-[1.35rem] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <section className="rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(run?.status ?? 'created')}`}>
              {formatBottleImprovementRunStatus(run?.status ?? 'no_run')}
            </span>
            <Chip label="Photos" value={`${bottle.photos.length}`} />
            <Chip label="Lots" value={`${bottle.active_lot_count}`} />
            <Chip label="Active bottles" value={`${bottle.active_quantity}`} />
          </div>

          <p className="text-sm leading-6 text-slate-400">
            {formatBottleImprovementStatusHint(run?.status ?? 'no_run')}
          </p>

          <div className="flex flex-wrap gap-2">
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
            {canDiscardRun ? (
              <button
                type="button"
                onClick={discardRun}
                disabled={discardPending}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-rose-500/25 bg-rose-500/10 px-4 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {discardPending ? 'Discarding...' : 'Discard run'}
              </button>
            ) : null}
          </div>

          {!hasPhotos ? (
            <div className="rounded-[1.35rem] border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
              Add at least one saved bottle photo first. This conservative improve mode uses the
              bottle&apos;s photos rather than text alone.
            </div>
          ) : null}

          {run?.analysis_error ? (
            <div className="rounded-[1.35rem] border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {run.analysis_error}
            </div>
          ) : null}

          {run?.suggested_json?.warnings?.length ? (
            <div className="flex flex-wrap gap-2">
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

          <button
            type="button"
            onClick={improveGuidance}
            disabled={!canImprove || improvePending}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {improvePending ? 'Improving guidance...' : actionLabel}
          </button>
        </div>
      </section>

      {hasPhotos ? (
        <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
              Saved photos
            </p>
            <h3 className="text-lg font-semibold text-slate-50">Reference photos</h3>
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
              <h3 className="text-lg font-semibold text-slate-50">Current, suggested, final</h3>
              <p className="text-sm leading-6 text-slate-400">
                Choose current, use the suggestion, or edit the final value for each guidance field.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <GuidanceSelectEditor
              title="Value band"
              name="value_band"
              options={valueBandValues}
              current={bottle.value_band}
              suggested={suggested.suggested_profile_updates.value_band.value}
              defaultValue={defaults.value_band}
              error={fieldErrors.value_band}
              help="Pick the final value after comparing current and suggested."
              displayKind="value_band"
            />
            <GuidanceSelectEditor
              title="Drink window"
              name="drink_window_status"
              options={drinkWindowStatusValues}
              current={bottle.drink_window_status}
              suggested={suggested.suggested_profile_updates.drink_window_status.value}
              defaultValue={defaults.drink_window_status}
              error={fieldErrors.drink_window_status}
              help="Choose how soon the bottle should be opened."
              displayKind="drink_window_status"
            />
            </div>

            <GuidanceTextEditor
              title="Drink window note"
              name="drink_window_note"
              current={bottle.drink_window_note}
              suggested={suggested.suggested_profile_updates.drink_window_note.value}
              defaultValue={defaults.drink_window_note}
              error={fieldErrors.drink_window_note}
              help="Short note about timing or window."
              rows={3}
            />

            <GuidanceTextEditor
              title="Serving notes"
              name="serving_notes"
              current={bottle.serving_notes}
              suggested={suggested.suggested_profile_updates.serving_notes.value}
              defaultValue={defaults.serving_notes}
              error={fieldErrors.serving_notes}
              help="Keep this concise and practical."
              rows={3}
            />

            <GuidanceListEditor
              title="Food pairings"
              name="food_pairings"
              current={bottle.food_pairings ?? []}
              suggested={suggested.suggested_profile_updates.food_pairings.value}
              defaultValue={defaults.food_pairings}
              error={fieldErrors.food_pairings}
              help="Comma-separated is fine; one short pairing per item."
            />

            <GuidanceListEditor
              title="Good for tags"
              name="good_for_tags"
              current={bottle.good_for_tags ?? []}
              suggested={suggested.suggested_profile_updates.good_for_tags.value}
              defaultValue={defaults.good_for_tags}
              error={fieldErrors.good_for_tags}
              help="Use short tags like weeknight, gifting, or celebratory."
            />

            <GuidanceTextEditor
              title="Plain English take"
              name="plain_english_take"
              current={bottle.plain_english_take}
              suggested={suggested.suggested_profile_updates.plain_english_take.value}
              defaultValue={defaults.plain_english_take}
              error={fieldErrors.plain_english_take}
              help="One to three short sentences is plenty."
              rows={3}
            />

            {warningList({ bottle, run })}
          </section>

          <section className="space-y-4 rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70 p-4 sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Apply updates
              </p>
              <h3 className="text-lg font-semibold text-slate-50">Save the guidance update</h3>
              <p className="text-sm leading-6 text-slate-400">
                Applying now updates this saved bottle&apos;s guidance fields only.
              </p>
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
                ? 'Analysis failed - retry'
                : run.status === 'applied'
                  ? 'Improvement complete'
                : run.status === 'analyzing'
                  ? 'Analyzing guidance...'
                  : 'Ready to review suggestions'}
            </h3>
            <p className="text-sm leading-6 text-slate-400">
              {formatBottleImprovementStatusHint(run.status)}
            </p>
          </div>

          <button
            type="button"
            onClick={improveGuidance}
            disabled={!canImprove || improvePending}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {improvePending ? 'Improving guidance...' : actionLabel}
          </button>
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
            </p>
          </div>

          <button
            type="button"
            onClick={improveGuidance}
            disabled={!hasPhotos || improvePending}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {improvePending ? 'Improving guidance...' : 'Improve guidance'}
          </button>
        </section>
      ) : null}

    </div>
  )
}
