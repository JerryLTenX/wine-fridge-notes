import { NextResponse } from 'next/server'

import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth'

export async function POST() {
  const response = NextResponse.json({ ok: true })

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    ...getSessionCookieOptions(),
    maxAge: 0,
  })

  return response
}

