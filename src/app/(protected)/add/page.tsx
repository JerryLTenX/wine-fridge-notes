import Link from 'next/link'

import { AddBottleChoice } from '@/components/add-bottle-choice'

export default function AddPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Add bottle
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
            Choose manual entry or a photo draft
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-400">
            Manual add is quickest when you know the bottle already. Photo drafts are private and stay out of inventory until the later review step.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
        >
          Back to inventory
        </Link>
      </div>

      <AddBottleChoice />
    </div>
  )
}
