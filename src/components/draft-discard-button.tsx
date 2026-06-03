'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function DraftDiscardButton({ draftId }: { draftId: string }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDiscard = async () => {
    if (isPending) {
      return
    }

    setIsPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/drafts/${draftId}/discard`, {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(payload?.error ?? 'Could not discard the draft.')
      }

      router.push('/')
      router.refresh()
    } catch (discardError) {
      setError(discardError instanceof Error ? discardError.message : 'Could not discard the draft.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleDiscard}
        disabled={isPending}
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 px-5 text-sm font-semibold text-rose-100 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? 'Discarding...' : 'Discard draft'}
      </button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  )
}
