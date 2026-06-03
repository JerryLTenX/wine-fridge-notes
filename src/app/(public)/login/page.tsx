import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/login-form'
import { SESSION_COOKIE_NAME, getAuthConfig, verifySessionToken } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Sign in',
}

export default async function LoginPage() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (verifySessionToken(sessionToken)) {
    redirect('/')
  }

  const authConfig = getAuthConfig()

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-[2rem] border border-slate-700/70 bg-slate-950/70 p-8 shadow-soft backdrop-blur-xl">
        <div className="space-y-3">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-300/80">
            Wine Fridge Notes
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
            Shared household passcode
          </h1>
          <p className="text-sm leading-6 text-slate-300">
            This keeps the app private for the household while we build the
            inventory and bottle flows in later phases.
          </p>
        </div>

        <div className="mt-8">
          <LoginForm authReady={authConfig.ready} missing={authConfig.missing} />
        </div>
      </div>
    </main>
  )
}
