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
}: {
  title: string
  description: string
  action: ReactNode
  tone?: 'primary' | 'secondary'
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
          title="Manual add"
          description="Fill out the bottle identity and first lot yourself. Fast and reliable when you already know the bottle."
          action={
            <Link
              href="/bottles/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
            >
              Start manual add
            </Link>
          }
        />

        <ChoiceCard
          tone="secondary"
          title="Add by photo"
          description="Start a draft, upload the front label first, then optionally add a back label or Taiwan import sticker."
          action={
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleStartPhotoFlow}
                disabled={isCreating}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-slate-100 px-5 text-sm font-semibold text-slate-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isCreating ? 'Starting draft...' : 'Start photo draft'}
              </button>
              <p className="text-xs leading-5 text-slate-500">
                This creates a private draft first. Nothing enters inventory until the later review step.
              </p>
            </div>
          }
        />
      </div>
    </div>
  )
}
