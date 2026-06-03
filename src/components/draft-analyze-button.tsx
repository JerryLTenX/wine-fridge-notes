'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function DraftAnalyzeButton({
  draftId,
  hasFrontLabel,
}: {
  draftId: string
  hasFrontLabel: boolean
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async () => {
    if (!hasFrontLabel || isPending) {
      return
    }

    setIsPending(true)
    setError(null)

    try {
      const response = await fetch(`/api/drafts/${draftId}/analyze`, {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(payload?.error ?? 'Unable to analyze this draft.')
      }

      router.refresh()
    } catch (analysisError) {
      setError(
        analysisError instanceof Error ? analysisError.message : 'Unable to analyze this draft.'
      )
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleAnalyze}
        disabled={!hasFrontLabel || isPending}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? 'Analyzing...' : 'Analyze draft'}
      </button>
      {!hasFrontLabel ? (
        <p className="text-xs leading-5 text-slate-500">
          Upload a front label before running analysis.
        </p>
      ) : null}
      {error ? <p className="text-xs leading-5 text-rose-300">{error}</p> : null}
    </div>
  )
}
