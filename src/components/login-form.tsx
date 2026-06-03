'use client'

import type { FormEvent } from 'react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

type LoginFormProps = {
  authReady: boolean
  missing: string[]
}

export function LoginForm({ authReady, missing }: LoginFormProps) {
  const router = useRouter()
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!authReady) {
      setError('Set the required environment variables before trying to sign in.')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/auth/passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ passcode }),
      })

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { message?: string }
          | null
        setError(payload?.message ?? 'Could not sign in. Please try again.')
        return
      }

      router.replace('/')
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label
          className="text-sm font-medium text-slate-200"
          htmlFor="passcode"
        >
          Shared household passcode
        </label>
        <input
          id="passcode"
          name="passcode"
          type="password"
          autoComplete="current-password"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={passcode}
          onChange={(event) => setPasscode(event.target.value)}
          placeholder="Enter passcode"
          className="h-12 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-amber-400/70 focus:ring-4 focus:ring-amber-400/10"
        />
      </div>

      {error ? (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </p>
      ) : null}

      {!authReady ? (
        <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          <p className="font-medium">Auth is not configured yet.</p>
          <p className="mt-1 text-amber-100/80">
            Add these environment variables before logging in:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-100/80">
            {missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting || !authReady || passcode.trim().length === 0}
        className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-amber-400 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Checking passcode…' : 'Enter the fridge'}
      </button>
    </form>
  )
}
