import { z } from 'zod'

import { buildBottleImprovementSnapshot, type BottleImprovementAnalysis } from '@/lib/bottle-improvement-analysis'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { type BottleDetail } from '@/lib/inventory'

export const bottleImprovementRunStatusValues = [
  'created',
  'analyzing',
  'needs_review',
  'applied',
  'failed',
  'discarded',
] as const

export const bottleImprovementRunStatusSchema = z.enum(bottleImprovementRunStatusValues)

export type BottleImprovementRunStatus = (typeof bottleImprovementRunStatusValues)[number]

export const bottleImprovementRunStatusLabels: Record<BottleImprovementRunStatus, string> = {
  created: 'Ready to improve',
  analyzing: 'Analyzing guidance…',
  needs_review: 'Review suggestions',
  applied: 'Applied',
  failed: 'Analysis failed — retry',
  discarded: 'Discarded',
}

export function formatBottleImprovementRunStatus(status: BottleImprovementRunStatus | 'no_run') {
  if (status === 'no_run') {
    return 'Ready to improve'
  }

  return bottleImprovementRunStatusLabels[status]
}

export function formatBottleImprovementPrimaryActionLabel(
  status: BottleImprovementRunStatus | 'no_run'
) {
  if (status === 'analyzing') {
    return 'Analyzing guidance…'
  }

  if (status === 'needs_review') {
    return 'Re-run guidance'
  }

  if (status === 'failed') {
    return 'Retry guidance'
  }

  if (status === 'applied' || status === 'discarded') {
    return 'Improve guidance again'
  }

  return 'Improve guidance'
}

export function formatBottleImprovementStatusHint(
  status: BottleImprovementRunStatus | 'no_run'
) {
  if (status === 'analyzing') {
    return 'Please wait while the saved photos are analyzed.'
  }

  if (status === 'needs_review') {
    return 'Compare the current bottle with the suggested guidance below.'
  }

  if (status === 'failed') {
    return 'The last pass failed safely. Retry this run or start a fresh one.'
  }

  if (status === 'discarded') {
    return 'This run was discarded. Start a new one if you want fresh guidance.'
  }

  if (status === 'applied') {
    return 'The latest guidance updates have already been applied. Tap Improve guidance again to start a fresh run.'
  }

  return 'Tap Improve guidance to create or reuse a run and analyze the saved photos.'
}

export type BottleImprovementRunRecord = {
  id: string
  household_id: string
  bottle_profile_id: string
  status: BottleImprovementRunStatus
  analysis_model: string | null
  input_snapshot_json: Record<string, unknown> | null
  suggested_json: BottleImprovementAnalysis | null
  analysis_raw_text: string | null
  analysis_error: string | null
  analysis_requested_at: string | null
  analysis_completed_at: string | null
  applied_at: string | null
  discarded_at: string | null
  created_at: string
  updated_at: string
}

export type BottleImprovementRunStartResult = {
  run: BottleImprovementRunRecord
  created: boolean
}

const activeRunStatuses = ['created', 'analyzing', 'needs_review'] as const

function asBottleImprovementRun(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    household_id: String(row.household_id),
    bottle_profile_id: String(row.bottle_profile_id),
    status: bottleImprovementRunStatusSchema.parse(row.status),
    analysis_model: typeof row.analysis_model === 'string' ? row.analysis_model : null,
    input_snapshot_json:
      row.input_snapshot_json && typeof row.input_snapshot_json === 'object'
        ? (row.input_snapshot_json as Record<string, unknown>)
        : null,
    suggested_json:
      row.suggested_json && typeof row.suggested_json === 'object'
        ? (row.suggested_json as BottleImprovementAnalysis)
        : null,
    analysis_raw_text: typeof row.analysis_raw_text === 'string' ? row.analysis_raw_text : null,
    analysis_error: typeof row.analysis_error === 'string' ? row.analysis_error : null,
    analysis_requested_at:
      typeof row.analysis_requested_at === 'string' ? row.analysis_requested_at : null,
    analysis_completed_at:
      typeof row.analysis_completed_at === 'string' ? row.analysis_completed_at : null,
    applied_at: typeof row.applied_at === 'string' ? row.applied_at : null,
    discarded_at: typeof row.discarded_at === 'string' ? row.discarded_at : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

export async function getBottleImprovementRunById(householdId: string, runId: string) {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('bottle_improvement_runs')
    .select('*')
    .eq('household_id', householdId)
    .eq('id', runId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load improvement run: ${error.message}`)
  }

  return data ? asBottleImprovementRun(data as Record<string, unknown>) : null
}

export async function getLatestBottleImprovementRun(
  householdId: string,
  bottleId: string
): Promise<BottleImprovementRunRecord | null> {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('bottle_improvement_runs')
    .select('*')
    .eq('household_id', householdId)
    .eq('bottle_profile_id', bottleId)
    .neq('status', 'discarded')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load improvement run: ${error.message}`)
  }

  return data ? asBottleImprovementRun(data as Record<string, unknown>) : null
}

export async function getActiveBottleImprovementRun(
  householdId: string,
  bottleId: string
): Promise<BottleImprovementRunRecord | null> {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('bottle_improvement_runs')
    .select('*')
    .eq('household_id', householdId)
    .eq('bottle_profile_id', bottleId)
    .in('status', activeRunStatuses)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load active improvement run: ${error.message}`)
  }

  return data ? asBottleImprovementRun(data as Record<string, unknown>) : null
}

export async function createBottleImprovementRun(householdId: string, bottle: BottleDetail) {
  if (bottle.photos.length === 0) {
    throw new Error('Add at least one saved bottle photo before using Improve with AI.')
  }

  const activeRun = await getActiveBottleImprovementRun(householdId, bottle.id)
  if (activeRun) {
    return { run: activeRun, created: false } satisfies BottleImprovementRunStartResult
  }

  const supabase = getSupabaseServerClient()
  const snapshot = buildBottleImprovementSnapshot(bottle)

  const { data, error } = await supabase
    .from('bottle_improvement_runs')
    .insert({
      household_id: householdId,
      bottle_profile_id: bottle.id,
      status: 'created',
      input_snapshot_json: snapshot,
    })
    .select('*')
    .single()

  if (error) {
    const activeAfterInsert = await getActiveBottleImprovementRun(householdId, bottle.id)

    if (activeAfterInsert) {
      return { run: activeAfterInsert, created: false } satisfies BottleImprovementRunStartResult
    }

    throw new Error(`Failed to create improvement run: ${error.message}`)
  }

  return { run: asBottleImprovementRun(data as Record<string, unknown>), created: true }
}

export async function markBottleImprovementRunAnalyzing(
  householdId: string,
  runId: string,
  model: string,
  snapshot: Record<string, unknown>
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_improvement_runs')
    .update({
      status: 'analyzing',
      analysis_model: model,
      input_snapshot_json: snapshot,
      suggested_json: null,
      analysis_raw_text: null,
      analysis_error: null,
      analysis_requested_at: new Date().toISOString(),
    })
    .eq('household_id', householdId)
    .eq('id', runId)
    .in('status', ['created', 'analyzing', 'needs_review', 'failed'])

  if (error) {
    throw new Error(`Failed to mark improvement run analyzing: ${error.message}`)
  }
}

export async function markBottleImprovementRunSucceeded(
  householdId: string,
  runId: string,
  model: string,
  suggestedJson: BottleImprovementAnalysis,
  rawText: string | null
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_improvement_runs')
    .update({
      status: 'needs_review',
      analysis_model: model,
      suggested_json: suggestedJson,
      analysis_raw_text: rawText,
      analysis_error: null,
      analysis_completed_at: new Date().toISOString(),
    })
    .eq('household_id', householdId)
    .eq('id', runId)
    .in('status', ['analyzing', 'created', 'needs_review'])

  if (error) {
    throw new Error(`Failed to mark improvement run succeeded: ${error.message}`)
  }
}

export async function markBottleImprovementRunFailed(
  householdId: string,
  runId: string,
  model: string | null,
  errorMessage: string,
  rawText: string | null
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_improvement_runs')
    .update({
      status: 'failed',
      analysis_model: model,
      suggested_json: null,
      analysis_raw_text: rawText,
      analysis_error: errorMessage,
      analysis_completed_at: new Date().toISOString(),
    })
    .eq('household_id', householdId)
    .eq('id', runId)
    .in('status', ['analyzing', 'created', 'needs_review', 'failed'])

  if (error) {
    throw new Error(`Failed to mark improvement run failed: ${error.message}`)
  }
}

export async function markBottleImprovementRunApplied(
  householdId: string,
  runId: string
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_improvement_runs')
    .update({
      status: 'applied',
      applied_at: new Date().toISOString(),
    })
    .eq('household_id', householdId)
    .eq('id', runId)
    .in('status', ['needs_review', 'applied'])

  if (error) {
    throw new Error(`Failed to mark improvement run applied: ${error.message}`)
  }
}

export async function markBottleImprovementRunDiscarded(
  householdId: string,
  runId: string
) {
  const supabase = getSupabaseServerClient()

  const { error } = await supabase
    .from('bottle_improvement_runs')
    .update({
      status: 'discarded',
      discarded_at: new Date().toISOString(),
    })
    .eq('household_id', householdId)
    .eq('id', runId)
    .in('status', ['created', 'analyzing', 'needs_review', 'failed', 'discarded'])

  if (error) {
    throw new Error(`Failed to discard improvement run: ${error.message}`)
  }
}
