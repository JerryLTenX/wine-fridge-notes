'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ReactNode } from 'react'

function ChoiceCard({
  title,
  description,
  action,
  tone = 'primary',
  badge,
}: {
  title: string
  description: string
  action: ReactNode
  tone?: 'primary' | 'secondary'
  badge?: string
}) {
  return (
    <section
      className={[
        'space-y-4 rounded-[1.5rem] border p-5 shadow-soft',
        tone === 'primary'
          ? 'border-amber-300/30 bg-amber-300/8'
          : 'border-slate-800/80 bg-slate-950/70',
      ].join(' ')}
    >
      <div className="space-y-1">
        {badge ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-300/90">
            {badge}
          </p>
        ) : null}
        <h2 className="text-lg font-semibold text-slate-50">{title}</h2>
        <p className="text-sm leading-6 text-slate-400">{description}</p>
      </div>
      {action}
    </section>
  )
}

export function AddBottleChoice() {
  const router = useRouter()
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleStartPhotoFlow = async () => {
    if (isCreating) {
      return
    }

    setIsCreating(true)
    setError(null)

    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(payload?.error ?? 'Could not start a draft.')
      }

      const payload = (await response.json()) as { draft_id: string }
      router.push(`/bottles/add-by-photo?draftId=${payload.draft_id}`)
    } catch (draftError) {
      setError(draftError instanceof Error ? draftError.message : 'Could not start a draft.')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <ChoiceCard
          tone="primary"
          badge="Recommended"
          title="Add by photo"
          description="Start a private draft, upload the front label first, then optionally add a back label or Taiwan import sticker. Recommended when you want the app to read the bottle for you."
          action={
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleStartPhotoFlow}
                disabled={isCreating}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isCreating ? 'Starting draft...' : 'Start photo draft'}
              </button>
              <p className="text-xs leading-5 text-slate-500">
                This creates a private draft first. Nothing enters inventory until the later review step.
              </p>
            </div>
          }
        />

        <ChoiceCard
          tone="secondary"
          title="Manual add"
          description="Fill out the bottle identity and first lot yourself. Fast and reliable when you already know the bottle."
          action={
            <div className="space-y-3">
              <Link
                href="/bottles/new"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-semibold text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
              >
                Start manual add
              </Link>
              <p className="text-xs leading-5 text-slate-500">
                Best when you already know the bottle details and just want to enter them directly.
              </p>
            </div>
          }
        />
      </div>
    </div>
  )
}
