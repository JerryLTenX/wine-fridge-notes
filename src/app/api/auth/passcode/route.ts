import { NextResponse } from 'next/server'

import {
  createSessionToken,
  getAuthConfig,
  getSessionCookieOptions,
  isPasscodeValid,
  passcodeSchema,
  SESSION_COOKIE_NAME,
} from '@/lib/auth'

export async function POST(request: Request) {
  const authConfig = getAuthConfig()

  if (!authConfig.ready) {
    return NextResponse.json(
      {
        message:
          'Auth is not configured. Set HOUSEHOLD_PASSCODE and SESSION_SECRET.',
      },
      { status: 500 }
    )
  }

  const body = await request.json().catch(() => null)
  const parsed = passcodeSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Enter the household passcode.' },
      { status: 400 }
    )
  }

  if (!isPasscodeValid(parsed.data.passcode)) {
    return NextResponse.json(
      { message: 'Incorrect passcode.' },
      { status: 401 }
    )
  }

  const response = NextResponse.json({ ok: true })

  response.cookies.set(
    SESSION_COOKIE_NAME,
    createSessionToken(parsed.data.passcode),
    getSessionCookieOptions()
  )

  return response
}

