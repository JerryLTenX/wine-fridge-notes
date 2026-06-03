'use client'

import { useActionState } from 'react'

import {
  giftSafetyValues,
  shelfPositionValues,
  sourceTypeValues,
  zoneValues,
} from '@/lib/inventory'
import type { InventoryLotRecord } from '@/lib/inventory'
import {
  initialInventoryActionState,
  type InventoryActionHandler,
} from '@/lib/inventory-action-state'

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null
  }

  return <p className="mt-1 text-xs text-rose-300">{message}</p>
}

function Input({
  label,
  name,
  defaultValue,
  type = 'text',
  error,
  required = false,
  placeholder,
}: {
  label: string
  name: string
  defaultValue?: string | number
  type?: string
  error?: string
  required?: boolean
  placeholder?: string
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

function Textarea({
  label,
  name,
  defaultValue,
  error,
  placeholder,
}: {
  label: string
  name: string
  defaultValue?: string | null
  error?: string
  placeholder?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        name={name}
        rows={4}
        defaultValue={defaultValue ?? ''}
        placeholder={placeholder}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      />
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
}: {
  label: string
  name: string
  options: readonly string[]
  defaultValue?: string
  error?: string
  allowBlank?: boolean
  blankLabel?: string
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
            {option.replaceAll('_', ' ')}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </label>
  )
}

type Props = {
  title: string
  description: string
  bottleId: string
  lot?: InventoryLotRecord | null
  action: InventoryActionHandler
}

export function LotForm({ title, description, bottleId, lot, action }: Props) {
  const [state, formAction, pending] = useActionState(
    action,
    initialInventoryActionState
  )
  const formState = state ?? initialInventoryActionState
  const errors = formState.fieldErrors

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="bottle_id" value={bottleId} />
      {lot ? <input type="hidden" name="lot_id" value={lot.id} /> : null}

      {formState.message ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {formState.message}
        </div>
      ) : null}

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Inventory lot
          </p>
          <h2 className="text-lg font-semibold text-slate-50">{title}</h2>
          <p className="text-sm leading-6 text-slate-400">{description}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Quantity"
            name="quantity"
            type="number"
            defaultValue={lot?.quantity ?? 1}
            required
            error={errors.quantity}
          />
          <Select
            label="Zone"
            name="zone"
            options={zoneValues}
            defaultValue={lot?.zone ?? 'lower'}
            error={errors.zone}
          />
          <Input
            label="Shelf"
            name="shelf"
            defaultValue={lot?.shelf ?? ''}
            required
            error={errors.shelf}
          />
          <Select
            label="Position"
            name="position"
            options={shelfPositionValues}
            defaultValue={lot?.position ?? ''}
            error={errors.position}
            allowBlank
            blankLabel="No position"
          />
          <Input
            label="Location note"
            name="location_note"
            defaultValue={lot?.location_note ?? ''}
            error={errors.location_note}
            placeholder="Back row, by the door"
          />
          <Select
            label="Source type"
            name="source_type"
            options={sourceTypeValues}
            defaultValue={lot?.source_type ?? 'unknown'}
            error={errors.source_type}
          />
          <Input
            label="From whom / where"
            name="source_person_or_place"
            defaultValue={lot?.source_person_or_place ?? ''}
            error={errors.source_person_or_place}
          />
          <Input
            label="Occasion"
            name="occasion"
            defaultValue={lot?.occasion ?? ''}
            error={errors.occasion}
          />
          <Input
            label="Acquired date"
            name="acquired_at"
            type="date"
            defaultValue={lot?.acquired_at ?? ''}
            error={errors.acquired_at}
          />
          <Select
            label="Gift safety"
            name="gift_safety"
            options={giftSafetyValues}
            defaultValue={lot?.gift_safety ?? 'unknown'}
            error={errors.gift_safety}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Textarea
            label="Provenance note"
            name="provenance_note"
            defaultValue={lot?.provenance_note ?? ''}
            error={errors.provenance_note}
          />
          <Textarea
            label="Social note"
            name="social_note"
            defaultValue={lot?.social_note ?? ''}
            error={errors.social_note}
          />
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-400">
          {lot ? 'This updates a single lot.' : 'This creates a new lot under the bottle profile.'}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? 'Saving...' : lot ? 'Save lot' : 'Add lot'}
        </button>
      </div>
    </form>
  )
}
