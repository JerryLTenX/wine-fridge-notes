import Link from 'next/link'

import { BottleCreateForm } from '@/components/bottle-create-form'

export default function NewBottlePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Add bottle
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
            Create the bottle profile and first lot
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-400">
            Keep the identity and the owned lot together so the fridge inventory
            starts accurate from the first save.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
        >
          Back to inventory
        </Link>
      </div>

      <BottleCreateForm />
    </div>
  )
}
