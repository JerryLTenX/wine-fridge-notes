import { createHmac, timingSafeEqual } from 'node:crypto'

import { z } from 'zod'

export const SESSION_COOKIE_NAME = 'wine_fridge_session'
const SESSION_TOKEN_CONTEXT = 'wine-fridge-session-v1'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

export const passcodeSchema = z.object({
  passcode: z.string().trim().min(1, 'Enter the household passcode.').max(128),
})

export function getAuthConfig() {
  const passcode = process.env.HOUSEHOLD_PASSCODE?.trim() ?? ''
  const secret = process.env.SESSION_SECRET?.trim() ?? ''

  return {
    passcode,
    secret,
    ready: passcode.length > 0 && secret.length > 0,
    missing: [
      !passcode ? 'HOUSEHOLD_PASSCODE' : null,
      !secret ? 'SESSION_SECRET' : null,
    ].filter((value): value is string => value !== null),
  }
}

export function isPasscodeValid(passcode: string) {
  const { passcode: configuredPasscode, ready } = getAuthConfig()

  if (!ready) {
    return false
  }

  const normalizedAttempt = passcode.trim()
  const expected = Buffer.from(configuredPasscode)
  const received = Buffer.from(normalizedAttempt)

  if (expected.length !== received.length) {
    return false
  }

  return timingSafeEqual(expected, received)
}

export function createSessionToken(passcode: string) {
  const { secret } = getAuthConfig()

  return createHmac('sha256', secret)
    .update(`${SESSION_TOKEN_CONTEXT}:${passcode.trim()}`)
    .digest('hex')
}

export function getExpectedSessionToken() {
  const { passcode, secret, ready } = getAuthConfig()

  if (!ready) {
    return null
  }

  return createHmac('sha256', secret)
    .update(`${SESSION_TOKEN_CONTEXT}:${passcode}`)
    .digest('hex')
}

export function verifySessionToken(token?: string | null) {
  const expected = getExpectedSessionToken()

  if (!token || !expected) {
    return false
  }

  const received = Buffer.from(token)
  const expectedBuffer = Buffer.from(expected)

  if (received.length !== expectedBuffer.length) {
    return false
  }

  return timingSafeEqual(received, expectedBuffer)
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  }
}

