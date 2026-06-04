'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function DraftPhotoRemoveButton({
  draftId,
  photoId,
}: {
  draftId: string
  photoId: string
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRemove = async () => {
    if (isPending) {
      return
    }

    if (typeof window !== 'undefined' && !window.confirm('Remove this draft photo?')) {
      return
    }

    setIsPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/drafts/${draftId}/photos/${photoId}/remove`, {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(payload?.error ?? 'Could not remove the draft photo.')
      }

      router.refresh()
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Could not remove the draft photo.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleRemove}
        disabled={isPending}
        className="inline-flex min-h-8 items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/85 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-200 transition hover:border-rose-400/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? 'Removing' : 'Remove'}
      </button>
      {error ? <p className="text-[11px] leading-4 text-rose-300">{error}</p> : null}
    </div>
  )
}
