'use client'

import { useActionState } from 'react'

import { updateBottleAction } from '@/app/(protected)/inventory-actions'
import {
  beverageCategoryValues,
} from '@/lib/inventory'
import type { BottleProfileRecord } from '@/lib/inventory'
import { initialInventoryActionState } from '@/lib/inventory-action-state'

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
}: {
  label: string
  name: string
  defaultValue?: string | number
  type?: string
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
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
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
}: {
  label: string
  name: string
  defaultValue?: string | null
  error?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <textarea
        name={name}
        rows={4}
        defaultValue={defaultValue ?? ''}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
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
}: {
  label: string
  name: string
  options: readonly string[]
  defaultValue?: string
  error?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue ?? options[0]}
        className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
      >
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

export function BottleEditForm({ bottle }: { bottle: BottleProfileRecord }) {
  const [state, formAction, pending] = useActionState(
    updateBottleAction,
    initialInventoryActionState
  )

  const formState = state ?? initialInventoryActionState
  const errors = formState.fieldErrors

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="bottle_id" value={bottle.id} />

      {formState.message ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {formState.message}
        </div>
      ) : null}

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Bottle
          </p>
          <h2 className="text-lg font-semibold text-slate-50">Edit identity</h2>
          <p className="text-sm leading-6 text-slate-400">
            These fields describe the wine itself, not the owned lot.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Producer"
            name="producer"
            defaultValue={bottle.producer}
            required
            error={errors.producer}
          />
          <Input
            label="Bottle name"
            name="bottle_name"
            defaultValue={bottle.bottle_name}
            required
            error={errors.bottle_name}
          />
          <Input
            label="Vintage"
            name="vintage"
            type="number"
            defaultValue={bottle.vintage ?? ''}
            error={errors.vintage}
          />
          <Select
            label="Category"
            name="beverage_category"
            options={beverageCategoryValues}
            defaultValue={bottle.beverage_category}
            error={errors.beverage_category}
          />
          <Input
            label="Region / country"
            name="region_country"
            defaultValue={bottle.region_country ?? ''}
            error={errors.region_country}
          />
          <Input
            label="Varietal / style"
            name="grape_varietal_style"
            defaultValue={bottle.grape_varietal_style ?? ''}
            error={errors.grape_varietal_style}
          />
        </div>

        <Textarea
          label="Bottle notes"
          name="notes"
          defaultValue={bottle.notes}
          error={errors.notes}
        />

        <label className="inline-flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-200">
          <input
            name="favorite"
            type="checkbox"
            defaultChecked={bottle.favorite}
            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-300 focus:ring-amber-300/40"
          />
          Favorite bottle
        </label>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-400">
          Changes update the bottle profile immediately.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}
