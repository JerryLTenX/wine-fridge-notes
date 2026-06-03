import { cookies } from 'next/headers'

import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export const DEFAULT_HOUSEHOLD_SLUG = 'default'

export type HouseholdRecord = {
  id: string
  slug: string
  display_name: string
  deleted_at: string | null
}

export async function resolveDefaultHouseholdOrThrow(): Promise<HouseholdRecord> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!verifySessionToken(sessionToken)) {
    throw new Error('Unauthorized')
  }

  const supabase = getSupabaseServerClient()
  const { data, error } = await supabase
    .from('households')
    .select('id, slug, display_name, deleted_at')
    .eq('slug', DEFAULT_HOUSEHOLD_SLUG)
    .is('deleted_at', null)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to resolve household: ${error.message}`)
  }

  if (!data) {
    throw new Error('Household not found')
  }

  return data as HouseholdRecord
}

export async function requireHouseholdId() {
  const household = await resolveDefaultHouseholdOrThrow()
  return household.id
}
