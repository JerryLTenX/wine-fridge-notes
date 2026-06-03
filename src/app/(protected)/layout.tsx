import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { LogoutButton } from '@/components/logout-button'
import { ProtectedFooterNav } from '@/components/protected-footer-nav'
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth'

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!verifySessionToken(sessionToken)) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800/80 bg-slate-950/35 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-300/80">
              Wine Fridge Notes
            </p>
            <p className="text-sm text-slate-300">
              Private household inventory shell
            </p>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 sm:pb-32 lg:px-8 md:pb-8">
        {children}
      </main>

      <ProtectedFooterNav />
    </div>
  )
}
