'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function LogoutButton() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function onLogout() {
    setIsSubmitting(true)

    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      })
      router.replace('/login')
      router.refresh()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={isSubmitting}
      className="inline-flex h-10 items-center rounded-full border border-slate-700 bg-slate-900/80 px-4 text-sm font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isSubmitting ? 'Signing out…' : 'Sign out'}
    </button>
  )
}

