'use client'

import { useActionState } from 'react'

import { createBottleAction } from '@/app/(protected)/inventory-actions'
import {
  beverageCategoryValues,
  giftSafetyValues,
  sourceTypeValues,
  zoneValues,
  shelfPositionValues,
} from '@/lib/inventory'
import { initialInventoryActionState } from '@/lib/inventory-action-state'

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null
  }

  return <p className="mt-1 text-xs text-rose-300">{message}</p>
}

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
        {eyebrow}
      </p>
      <h2 className="text-lg font-semibold text-slate-50">{title}</h2>
      <p className="text-sm leading-6 text-slate-400">{description}</p>
    </div>
  )
}

function PrimaryButton({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? 'Saving...' : label}
    </button>
  )
}

function BaseInput({
  label,
  name,
  type = 'text',
  defaultValue,
  placeholder,
  error,
  required = false,
}: {
  label: string
  name: string
  type?: string
  defaultValue?: string | number
  placeholder?: string
  error?: string
  required?: boolean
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
        placeholder={placeholder}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
        required={required}
      />
      <FieldError message={error} />
    </label>
  )
}

function BaseTextarea({
  label,
  name,
  defaultValue,
  placeholder,
  error,
}: {
  label: string
  name: string
  defaultValue?: string | null
  placeholder?: string
  error?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue ?? ''}
        placeholder={placeholder}
        rows={4}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      />
      <FieldError message={error} />
    </label>
  )
}

function SelectField({
  label,
  name,
  options,
  defaultValue,
  error,
  required = false,
  allowBlank = false,
  blankLabel = 'Not set',
}: {
  label: string
  name: string
  options: readonly string[]
  defaultValue?: string
  error?: string
  required?: boolean
  allowBlank?: boolean
  blankLabel?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">
        {label}
        {required ? <span className="text-amber-300"> *</span> : null}
      </span>
      <select
        name={name}
        defaultValue={defaultValue ?? (allowBlank ? '' : options[0])}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
        required={required}
      >
        {allowBlank ? (
          <option value="">{blankLabel}</option>
        ) : null}
        {options.map((option) => (
          <option key={option} value={option}>
            {option.replaceAll('_', ' ')}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </label>
  )
}

export function BottleCreateForm() {
  const [state, formAction, pending] = useActionState(
    createBottleAction,
    initialInventoryActionState
  )

  const formState = state ?? initialInventoryActionState
  const fieldErrors = formState.fieldErrors

  return (
    <form action={formAction} className="space-y-6">
      {formState.message ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {formState.message}
        </div>
      ) : null}

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <SectionTitle
          eyebrow="Bottle"
          title="Bottle identity"
          description="What is the wine or beverage itself?"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <BaseInput
            label="Producer"
            name="producer"
            required
            error={fieldErrors.producer}
            placeholder="Domaine, winery, producer"
          />
          <BaseInput
            label="Bottle name"
            name="bottle_name"
            required
            error={fieldErrors.bottle_name}
            placeholder="Vintage, cuvée, label"
          />
          <BaseInput
            label="Vintage"
            name="vintage"
            type="number"
            error={fieldErrors.vintage}
            placeholder="2021"
          />
          <SelectField
            label="Category"
            name="beverage_category"
            required
            options={beverageCategoryValues}
            error={fieldErrors.beverage_category}
          />
          <BaseInput
            label="Region / country"
            name="region_country"
            error={fieldErrors.region_country}
            placeholder="Burgundy, France"
          />
          <BaseInput
            label="Varietal / style"
            name="grape_varietal_style"
            error={fieldErrors.grape_varietal_style}
            placeholder="Pinot Noir, Riesling, etc."
          />
        </div>

        <BaseTextarea
          label="Bottle notes"
          name="notes"
          error={fieldErrors.notes}
          placeholder="Anything useful to remember about this bottle"
        />

        <label className="inline-flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-200">
          <input
            name="favorite"
            type="checkbox"
            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-300 focus:ring-amber-300/40"
          />
          Favorite bottle
        </label>
      </section>

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <SectionTitle
          eyebrow="Inventory lot"
          title="First acquisition lot"
          description="Capture the quantity, storage location, and provenance for the bottles you own."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <BaseInput
            label="Quantity"
            name="quantity"
            type="number"
            defaultValue={1}
            required
            error={fieldErrors.quantity}
          />
          <SelectField
            label="Zone"
            name="zone"
            required
            options={zoneValues}
            defaultValue="lower"
            error={fieldErrors.zone}
          />
          <BaseInput
            label="Shelf"
            name="shelf"
            required
            error={fieldErrors.shelf}
            placeholder="3"
          />
          <SelectField
            label="Position"
            name="position"
            options={shelfPositionValues}
            error={fieldErrors.position}
            allowBlank
            blankLabel="No position"
          />
          <BaseInput
            label="Location note"
            name="location_note"
            error={fieldErrors.location_note}
            placeholder="Back row, by the door"
          />
          <SelectField
            label="Source type"
            name="source_type"
            required
            options={sourceTypeValues}
            defaultValue="unknown"
            error={fieldErrors.source_type}
          />
          <BaseInput
            label="From whom / where"
            name="source_person_or_place"
            error={fieldErrors.source_person_or_place}
            placeholder="Friend, shop, trip, restaurant"
          />
          <BaseInput
            label="Occasion"
            name="occasion"
            error={fieldErrors.occasion}
            placeholder="Birthday, visit, pickup, etc."
          />
          <BaseInput
            label="Acquired date"
            name="acquired_at"
            type="date"
            error={fieldErrors.acquired_at}
          />
          <SelectField
            label="Gift safety"
            name="gift_safety"
            required
            options={giftSafetyValues}
            defaultValue="unknown"
            error={fieldErrors.gift_safety}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <BaseTextarea
            label="Provenance note"
            name="provenance_note"
            error={fieldErrors.provenance_note}
            placeholder="Why this lot exists, where it came from, or why it matters"
          />
          <BaseTextarea
            label="Social note"
            name="social_note"
            error={fieldErrors.social_note}
            placeholder="Gift context, who it came from, or social signals"
          />
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-400">
          This first save creates the profile and the initial lot together.
        </p>
        <PrimaryButton pending={pending} label="Save bottle" />
      </div>
    </form>
  )
}
