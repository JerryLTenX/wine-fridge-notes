'use client'

import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'

import {
  drinkWindowStatusValues,
  giftSafetyValues,
  sourceTypeValues,
  formatDrinkWindowStatusLabel,
  formatValueBandLabel,
  valueBandValues,
  zoneValues,
  shelfPositionValues,
  beverageCategoryValues,
} from '@/lib/inventory'
import type { DraftAnalysis } from '@/lib/draft-analysis'
import { getDraftAnalysisConfirmationMap } from '@/lib/draft-analysis'
import type { DraftReviewFormDefaults } from '@/lib/draft-review'

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null
  }

  return <p className="mt-1 text-xs text-rose-300">{message}</p>
}

function ConfidenceChip({ confidence }: { confidence: string }) {
  const classes =
    confidence === 'high'
      ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
      : confidence === 'medium'
        ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
        : 'border-rose-400/30 bg-rose-400/10 text-rose-200'

  return (
    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${classes}`}>
      {confidence}
    </span>
  )
}

function TextInput({
  label,
  name,
  defaultValue,
  error,
  required = false,
  type = 'text',
  help,
}: {
  label: string
  name: string
  defaultValue?: string | number
  error?: string
  required?: boolean
  type?: string
  help?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">
        {label}
        {required ? <span className="text-amber-300"> *</span> : null}
      </span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
        required={required}
      />
      {help ? <p className="mt-1 text-xs leading-5 text-slate-500">{help}</p> : null}
      <FieldError message={error} />
    </label>
  )
}

function Textarea({
  label,
  name,
  defaultValue,
  error,
  help,
  rows = 4,
}: {
  label: string
  name: string
  defaultValue?: string
  error?: string
  help?: string
  rows?: number
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ''}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      />
      {help ? <p className="mt-1 text-xs leading-5 text-slate-500">{help}</p> : null}
      <FieldError message={error} />
    </label>
  )
}

function Select({
  label,
  name,
  options,
  defaultValue,
  error,
  allowBlank = false,
  blankLabel = 'Not set',
  help,
}: {
  label: string
  name: string
  options: readonly string[]
  defaultValue?: string
  error?: string
  allowBlank?: boolean
  blankLabel?: string
  help?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue ?? (allowBlank ? '' : options[0])}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      >
        {allowBlank ? <option value="">{blankLabel}</option> : null}
        {options.map((option) => (
          <option key={option} value={option}>
            {name === 'value_band'
              ? formatValueBandLabel(option as (typeof valueBandValues)[number])
              : name === 'drink_window_status'
                ? formatDrinkWindowStatusLabel(option as (typeof drinkWindowStatusValues)[number])
                : option.replaceAll('_', ' ')}
          </option>
        ))}
      </select>
      {help ? <p className="mt-1 text-xs leading-5 text-slate-500">{help}</p> : null}
      <FieldError message={error} />
    </label>
  )
}

function Checkbox({
  label,
  name,
  defaultChecked,
  error,
}: {
  label: string
  name: string
  defaultChecked?: boolean
  error?: string
}) {
  return (
    <label className="inline-flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-200">
      <input
        name={name}
        type="checkbox"
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-300 focus:ring-amber-300/40"
      />
      {label}
      <FieldError message={error} />
    </label>
  )
}

function ConfidenceRow({
  title,
  confidence,
  required,
  checkboxName,
  checkboxLabel,
  error,
}: {
  title: string
  confidence: string
  required: boolean
  checkboxName: string
  checkboxLabel: string
  error?: string
}) {
  if (!required) {
    return <ConfidenceChip confidence={confidence} />
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ConfidenceChip confidence={confidence} />
      <span className="text-xs text-slate-500">{title} needs confirmation or an edit.</span>
      <label className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-slate-200">
        <input
          type="checkbox"
          name={checkboxName}
          className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-300 focus:ring-amber-300/40"
        />
        {checkboxLabel}
      </label>
      <FieldError message={error} />
    </div>
  )
}

export function DraftReviewForm({
  draftId,
  analysis,
  defaults,
}: {
  draftId: string
  analysis: DraftAnalysis
  defaults: DraftReviewFormDefaults
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const confirmationMap = getDraftAnalysisConfirmationMap(analysis)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isPending) {
      return
    }

    setIsPending(true)
    setError(null)
    setFieldErrors({})

    try {
      const formData = new FormData(event.currentTarget)
      const response = await fetch(`/api/drafts/${draftId}/save`, {
        method: 'POST',
        body: formData,
      })

      const payload = (await response.json().catch(() => null)) as
        | { error?: string; field_errors?: Record<string, string>; redirect_to?: string }
        | null

      if (!response.ok) {
        setFieldErrors(payload?.field_errors ?? {})
        throw new Error(payload?.error ?? 'Unable to save this draft.')
      }

      if (payload?.redirect_to) {
        router.push(payload.redirect_to)
        router.refresh()
        return
      }

      throw new Error('The draft could not be saved.')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this draft.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Bottle identity
          </p>
          <h2 className="text-lg font-semibold text-slate-50">Confirm the extracted bottle</h2>
          <p className="text-sm leading-6 text-slate-400">
            Edit anything that looks off. If a critical field is uncertain, either edit it or check the confirmation box before saving.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <TextInput
              label="Producer"
              name="producer"
              defaultValue={defaults.producer}
              required
              error={fieldErrors.producer}
            />
            <ConfidenceRow
              title="Producer"
              confidence={analysis.identity.producer.confidence}
              required={confirmationMap.producer}
              checkboxName="confirm_producer"
              checkboxLabel="Confirmed"
              error={fieldErrors.confirm_producer}
            />
          </div>

          <div className="space-y-2">
            <TextInput
              label="Bottle name"
              name="bottle_name"
              defaultValue={defaults.bottle_name}
              required
              error={fieldErrors.bottle_name}
            />
            <ConfidenceRow
              title="Bottle name"
              confidence={analysis.identity.bottle_name.confidence}
              required={confirmationMap.bottle_name}
              checkboxName="confirm_bottle_name"
              checkboxLabel="Confirmed"
              error={fieldErrors.confirm_bottle_name}
            />
          </div>

          <div className="space-y-2">
            <TextInput
              label="Vintage"
              name="vintage"
              type="number"
              defaultValue={defaults.vintage}
              error={fieldErrors.vintage}
            />
            <ConfidenceRow
              title="Vintage"
              confidence={analysis.identity.vintage.confidence}
              required={confirmationMap.vintage}
              checkboxName="confirm_vintage"
              checkboxLabel="Confirmed"
              error={fieldErrors.confirm_vintage}
            />
          </div>

          <div className="space-y-2">
            <Select
              label="Category"
              name="beverage_category"
              options={beverageCategoryValues}
              defaultValue={defaults.beverage_category}
              error={fieldErrors.beverage_category}
            />
            <ConfidenceRow
              title="Category"
              confidence={analysis.identity.beverage_category.confidence}
              required={confirmationMap.beverage_category}
              checkboxName="confirm_beverage_category"
              checkboxLabel="Confirmed"
              error={fieldErrors.confirm_beverage_category}
            />
          </div>

          <TextInput
            label="Region / country"
            name="region_country"
            defaultValue={defaults.region_country}
            error={fieldErrors.region_country}
          />
          <TextInput
            label="Varietal / style"
            name="grape_varietal_style"
            defaultValue={defaults.grape_varietal_style}
            error={fieldErrors.grape_varietal_style}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Value band"
            name="value_band"
            options={valueBandValues}
            defaultValue={defaults.value_band}
            error={fieldErrors.value_band}
            allowBlank
            blankLabel="Not set"
          />
          <Select
            label="Drink window"
            name="drink_window_status"
            options={drinkWindowStatusValues}
            defaultValue={defaults.drink_window_status}
            error={fieldErrors.drink_window_status}
            allowBlank
            blankLabel="Not set"
          />
        </div>

        <Textarea
          label="Drink window note"
          name="drink_window_note"
          defaultValue={defaults.drink_window_note}
          error={fieldErrors.drink_window_note}
        />
        <Textarea
          label="Serving notes"
          name="serving_notes"
          defaultValue={defaults.serving_notes}
          error={fieldErrors.serving_notes}
        />
        <Textarea
          label="Food pairings"
          name="food_pairings"
          defaultValue={defaults.food_pairings}
          error={fieldErrors.food_pairings}
          help="One pairing per line, or separate with commas."
        />
        <Textarea
          label="Good for tags"
          name="good_for_tags"
          defaultValue={defaults.good_for_tags}
          error={fieldErrors.good_for_tags}
          help="One tag per line, or separate with commas."
        />
        <Textarea
          label="Plain English take"
          name="plain_english_take"
          defaultValue={defaults.plain_english_take}
          error={fieldErrors.plain_english_take}
        />
        <Textarea
          label="Bottle notes"
          name="notes"
          defaultValue=""
          error={fieldErrors.notes}
          help="Optional manual note for yourself."
        />

        <Checkbox label="Favorite bottle" name="favorite" defaultChecked={false} />
      </section>

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            First lot
          </p>
          <h2 className="text-lg font-semibold text-slate-50">Where the bottle lives now</h2>
          <p className="text-sm leading-6 text-slate-400">
            This is the acquisition lot that should appear in the fridge inventory after save.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Quantity"
            name="quantity"
            type="number"
            defaultValue={1}
            required
            error={fieldErrors.quantity}
          />
          <Select
            label="Zone"
            name="zone"
            options={zoneValues}
            defaultValue="lower"
            error={fieldErrors.zone}
          />
          <TextInput
            label="Shelf"
            name="shelf"
            defaultValue="1"
            required
            error={fieldErrors.shelf}
          />
          <Select
            label="Position"
            name="position"
            options={shelfPositionValues}
            defaultValue=""
            error={fieldErrors.position}
            allowBlank
            blankLabel="No position"
          />
          <TextInput
            label="Location note"
            name="location_note"
            defaultValue=""
            error={fieldErrors.location_note}
          />
          <Select
            label="Source type"
            name="source_type"
            options={sourceTypeValues}
            defaultValue="unknown"
            error={fieldErrors.source_type}
          />
          <TextInput
            label="From whom / where"
            name="source_person_or_place"
            defaultValue=""
            error={fieldErrors.source_person_or_place}
          />
          <TextInput label="Occasion" name="occasion" defaultValue="" error={fieldErrors.occasion} />
          <TextInput
            label="Acquired date"
            name="acquired_at"
            type="date"
            defaultValue=""
            error={fieldErrors.acquired_at}
          />
          <Select
            label="Gift safety"
            name="gift_safety"
            options={giftSafetyValues}
            defaultValue="unknown"
            error={fieldErrors.gift_safety}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Textarea
            label="Provenance note"
            name="provenance_note"
            defaultValue=""
            error={fieldErrors.provenance_note}
          />
          <Textarea
            label="Social note"
            name="social_note"
            defaultValue=""
            error={fieldErrors.social_note}
          />
        </div>
      </section>

      {analysis.warnings.length > 0 ? (
        <section className="space-y-2 rounded-[1.5rem] border border-amber-400/25 bg-amber-400/10 p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-200/80">
              Warnings
            </p>
            <h2 className="text-lg font-semibold text-amber-50">Check these before saving</h2>
          </div>
          <div className="space-y-2">
            {analysis.warnings.map((warning) => (
              <div
                key={warning}
                className="rounded-2xl border border-amber-400/25 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-amber-100"
              >
                {warning}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {analysis.import_sticker_notes.value || analysis.confidence_summary ? (
        <details className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
          <summary className="cursor-pointer list-none select-none">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
                Analysis notes
              </p>
              <h2 className="text-lg font-semibold text-slate-50">Why this result?</h2>
              <p className="text-sm leading-6 text-slate-400">
                Tap to expand the model notes and confidence summary.
              </p>
            </div>
          </summary>

          <div className="mt-4 space-y-3">
            {analysis.confidence_summary ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-slate-300">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Confidence
                  </p>
                  <ConfidenceChip confidence={analysis.confidence_summary.overall} />
                </div>
                {analysis.confidence_summary.notes.length > 0 ? (
                  <ul className="space-y-1 text-sm leading-6 text-slate-300">
                    {analysis.confidence_summary.notes.map((note) => (
                      <li key={note}>• {note}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {analysis.import_sticker_notes.value ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-slate-300">
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Sticker note
                </p>
                {analysis.import_sticker_notes.value}
              </div>
            ) : null}
          </div>
        </details>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-400">
          Saving now will create the bottle profile, first lot, and promoted photo rows together.
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? 'Saving...' : 'Save bottle'}
        </button>
      </div>

    </form>
  )
}
