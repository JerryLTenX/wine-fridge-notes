import { randomUUID } from 'crypto'

import { z } from 'zod'

import {
  bottlePhotoReadUrlExpiresInSeconds,
  getBottlePhotoBucketName,
  getBottlePhotoExtension,
  isAllowedBottlePhotoMimeType,
  normalizePhotoMimeType,
  photoRoleSchema,
  photoRoleValues,
  type PhotoRole,
  validateBottlePhotoMimeType,
  validateBottlePhotoUploadSize,
  maxBottlePhotoBytes,
} from '@/lib/bottle-photos'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { normalizeString } from '@/lib/inventory'

export const draftStatusValues = [
  'uploaded',
  'ready_to_analyze',
  'analyzing',
  'needs_review',
  'ready_to_save',
  'saved',
  'failed',
  'abandoned',
  'discarded',
] as const

export const draftStatusSchema = z.enum(draftStatusValues)
export const draftPhotoRoleValues = photoRoleValues
export const draftPhotoRoleSchema = photoRoleSchema

export type DraftStatus = (typeof draftStatusValues)[number]
export type DraftPhotoRole = PhotoRole

export type DraftRecord = {
  id: string
  household_id: string
  status: DraftStatus
  analysis_model: string | null
  analysis_json: Record<string, unknown> | null
  analysis_raw_text: string | null
  analysis_error: string | null
  analysis_requested_at: string | null
  analysis_completed_at: string | null
  user_context_note: string | null
  saved_bottle_profile_id: string | null
  saved_first_lot_id: string | null
  saved_at: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type DraftPhotoRecord = {
  id: string
  household_id: string
  draft_id: string
  photo_role: DraftPhotoRole
  storage_path: string
  mime_type: string
  byte_size: number | null
  width: number | null
  height: number | null
  sort_order: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type DraftPhotoView = DraftPhotoRecord & {
  signed_url: string | null
}

export function countDraftPhotoRole(
  photos: Array<Pick<DraftPhotoView, 'photo_role'>>,
  role: DraftPhotoRole
) {
  return photos.filter((photo) => photo.photo_role === role).length
}

export function getDraftSuggestedPhotoRole(photos: Array<Pick<DraftPhotoView, 'photo_role'>>) {
  const frontLabelCount = countDraftPhotoRole(photos, 'front_label')
  const backLabelCount = countDraftPhotoRole(photos, 'back_label')

  if (frontLabelCount === 0) {
    return 'front_label' as DraftPhotoRole
  }

  if (backLabelCount === 0) {
    return 'back_label' as DraftPhotoRole
  }

  if (countDraftPhotoRole(photos, 'import_sticker') === 0) {
    return 'import_sticker' as DraftPhotoRole
  }

  return 'other' as DraftPhotoRole
}

export type DraftDetail = DraftRecord & {
  photos: DraftPhotoView[]
  has_front_label: boolean
  can_proceed_to_review: boolean
}

export type DraftPhotoUploadTicketInput = {
  fileName: string
  contentType: string
  byteSize: number
  photoRole: DraftPhotoRole
}

export type DraftPhotoUploadTicket = {
  draftId: string
  photoId: string
  storagePath: string
  uploadUrl: string
  sortOrder: number
}

function buildDraftPhotoFolder(householdId: string, draftId: string, photoRole: DraftPhotoRole) {
  return `households/${householdId}/drafts/${draftId}/${photoRole}`
}

export function buildDraftPhotoStoragePath(
  householdId: string,
  draftId: string,
  photoRole: DraftPhotoRole,
  photoId: string,
  mimeType: string
) {
  return `${buildDraftPhotoFolder(householdId, draftId, photoRole)}/${photoId}.${getBottlePhotoExtension(
    mimeType
  )}`
}

export function isDraftPhotoStoragePathForDraft(
  householdId: string,
  draftId: string,
  storagePath: string
) {
  return storagePath.startsWith(`households/${householdId}/drafts/${draftId}/`)
}

export function getDraftPhotoPreviewLabel(photoRole: DraftPhotoRole) {
  return photoRole.replaceAll('_', ' ')
}

export async function getDraftPhotoReadUrl(storagePath: string) {
  const supabase = getSupabaseServerClient()
  const bucketName = getBottlePhotoBucketName()
  const { data, error } = await supabase.storage
    .from(bucketName)
    .createSignedUrl(storagePath, bottlePhotoReadUrlExpiresInSeconds)

  if (error || !data?.signedUrl) {
    return null
  }

  return data.signedUrl
}

export async function getDraftPhotoReadUrls(storagePaths: string[]) {
  const results = await Promise.all(storagePaths.map((storagePath) => getDraftPhotoReadUrl(storagePath)))
  return results
}

async function hydrateDraftPhotoView(photo: DraftPhotoRecord): Promise<DraftPhotoView> {
  return {
    ...photo,
    signed_url: await getDraftPhotoReadUrl(photo.storage_path),
  }
}

export async function createDraft(
  householdId: string,
  input?: { userContextNote?: string | null }
): Promise<DraftRecord> {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('drafts')
    .insert({
      household_id: householdId,
      status: 'uploaded',
      user_context_note: normalizeString(input?.userContextNote ?? null),
    })
    .select('*')
    .single()

  if (error || !data) {
    throw new Error(`Failed to create draft: ${error?.message ?? 'Unknown error'}`)
  }

  return data as DraftRecord
}

export async function getDraftById(householdId: string, draftId: string): Promise<DraftRecord | null> {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('drafts')
    .select('*')
    .eq('household_id', householdId)
    .eq('id', draftId)
    .is('deleted_at', null)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load draft: ${error.message}`)
  }

  return data ? (data as DraftRecord) : null
}

export async function listDraftPhotos(
  householdId: string,
  draftId: string
): Promise<DraftPhotoRecord[]> {
  const supabase = getSupabaseServerClient()

  const { data, error } = await supabase
    .from('draft_photos')
    .select('*')
    .eq('household_id', householdId)
    .eq('draft_id', draftId)
    .is('deleted_at', null)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(`Failed to load draft photos: ${error.message}`)
  }

  return (data ?? []).map((row) => row as DraftPhotoRecord)
}

export async function getDraftDetail(
  householdId: string,
  draftId: string
): Promise<DraftDetail | null> {
  const draft = await getDraftById(householdId, draftId)

  if (!draft) {
    return null
  }

  const photos = await listDraftPhotos(householdId, draftId)
  const hydratedPhotos = await Promise.all(photos.map((photo) => hydrateDraftPhotoView(photo)))
  const hasFrontLabel = hydratedPhotos.some((photo) => photo.photo_role === 'front_label')

  return {
    ...draft,
    photos: hydratedPhotos,
    has_front_label: hasFrontLabel,
    can_proceed_to_review: hasFrontLabel && draft.status !== 'abandoned' && draft.status !== 'discarded' && draft.status !== 'saved',
  }
}

export async function createDraftPhotoUploadTicket(
  householdId: string,
  draftId: string,
  input: DraftPhotoUploadTicketInput
): Promise<DraftPhotoUploadTicket> {
  validateBottlePhotoMimeType(input.contentType)
  validateBottlePhotoUploadSize(input.byteSize)

  const supabase = getSupabaseServerClient()
  const bucketName = getBottlePhotoBucketName()

  const draft = await getDraftById(householdId, draftId)

  if (!draft) {
    throw new Error('Draft not found.')
  }

  if (draft.status === 'saved' || draft.status === 'abandoned' || draft.status === 'discarded') {
    throw new Error('This draft can no longer accept photos.')
  }

  const { count, error: countError } = await supabase
    .from('draft_photos')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', householdId)
    .eq('draft_id', draftId)
    .is('deleted_at', null)

  if (countError) {
    throw new Error(`Failed to determine draft photo order: ${countError.message}`)
  }

  const sortOrder = count ?? 0
  const photoId = randomUUID()
  const mimeType = normalizePhotoMimeType(input.contentType)
  const storagePath = buildDraftPhotoStoragePath(
    householdId,
    draftId,
    input.photoRole,
    photoId,
    mimeType
  )

  const { data, error } = await supabase.storage.from(bucketName).createSignedUploadUrl(storagePath)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Failed to create draft photo upload ticket.')
  }

  return {
    draftId,
    photoId,
    storagePath: data.path,
    uploadUrl: data.signedUrl,
    sortOrder,
  }
}

export async function verifyDraftPhotoUpload(
  householdId: string,
  draftId: string,
  storagePath: string,
  expectedMimeType?: string,
  expectedByteSize?: number
) {
  if (!isDraftPhotoStoragePathForDraft(householdId, draftId, storagePath)) {
    throw new Error('Photo path does not match this draft.')
  }

  const draft = await getDraftById(householdId, draftId)

  if (!draft) {
    throw new Error('Draft not found.')
  }

  if (draft.status === 'saved' || draft.status === 'abandoned' || draft.status === 'discarded') {
    throw new Error('This draft can no longer be verified.')
  }

  const supabase = getSupabaseServerClient()
  const bucketName = getBottlePhotoBucketName()
  const folder = storagePath.split('/').slice(0, -1).join('/')
  const fileName = storagePath.split('/').pop() ?? storagePath

  const { data, error } = await supabase.storage.from(bucketName).list(folder, {
    limit: 100,
    sortBy: { column: 'name', order: 'asc' },
  })

  if (error) {
    throw new Error(`Failed to verify uploaded draft photo: ${error.message}`)
  }

  const match = (data ?? []).find((entry) => entry.name === fileName)

  if (!match?.metadata) {
    throw new Error('The draft photo upload could not be found in storage.')
  }

  const mimeType = normalizePhotoMimeType(String(match.metadata.mimetype ?? ''))

  if (!isAllowedBottlePhotoMimeType(mimeType)) {
    throw new Error('Only image files are supported for draft photos.')
  }

  if (typeof match.metadata.size === 'number' && match.metadata.size > maxBottlePhotoBytes) {
    throw new Error('This photo is too large. Please use a file under 12 MB.')
  }

  if (expectedMimeType && normalizePhotoMimeType(expectedMimeType) !== mimeType) {
    throw new Error('The uploaded draft photo type does not match the upload ticket.')
  }

  if (typeof expectedByteSize === 'number' && match.metadata.size !== expectedByteSize) {
    throw new Error('The uploaded draft photo size does not match the upload ticket.')
  }

  return {
    storagePath,
    fileName,
    mimeType,
    byteSize: typeof match.metadata.size === 'number' ? match.metadata.size : null,
  }
}

export async function updateDraftPhotoStatusFromInventory(
  householdId: string,
  draftId: string
) {
  const supabase = getSupabaseServerClient()
  const photos = await listDraftPhotos(householdId, draftId)
  const hasFrontLabel = photos.some((photo) => photo.photo_role === 'front_label')
  const nextStatus: DraftStatus = hasFrontLabel ? 'ready_to_analyze' : 'uploaded'
  const timestamp = new Date().toISOString()

  const { error } = await supabase
    .from('drafts')
    .update({
      status: nextStatus,
      analysis_model: null,
      analysis_json: null,
      analysis_raw_text: null,
      analysis_error: null,
      analysis_requested_at: null,
      analysis_completed_at: null,
      updated_at: timestamp,
    })
    .eq('household_id', householdId)
    .eq('id', draftId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to update draft status: ${error.message}`)
  }
}

export async function softDeleteDraftPhoto(
  householdId: string,
  draftId: string,
  photoId: string
) {
  const supabase = getSupabaseServerClient()
  const draft = await getDraftById(householdId, draftId)

  if (!draft) {
    throw new Error('Draft not found.')
  }

  if (draft.status === 'saved' || draft.status === 'abandoned' || draft.status === 'discarded') {
    throw new Error('This draft can no longer be updated.')
  }

  const timestamp = new Date().toISOString()
  const { data, error } = await supabase
    .from('draft_photos')
    .update({
      deleted_at: timestamp,
      updated_at: timestamp,
    })
    .eq('household_id', householdId)
    .eq('draft_id', draftId)
    .eq('id', photoId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to delete draft photo: ${error.message}`)
  }

  if (!data) {
    throw new Error('Draft photo not found.')
  }

  await updateDraftPhotoStatusFromInventory(householdId, draftId)
}

export async function softDeleteDraft(
  householdId: string,
  draftId: string,
  nextStatus: Extract<DraftStatus, 'abandoned' | 'discarded'> = 'abandoned'
) {
  const supabase = getSupabaseServerClient()
  const timestamp = new Date().toISOString()

  const { error } = await supabase
    .from('drafts')
    .update({
      status: nextStatus,
      deleted_at: timestamp,
    })
    .eq('household_id', householdId)
    .eq('id', draftId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to delete draft: ${error.message}`)
  }
}

export async function markDraftAnalysisRunning(
  householdId: string,
  draftId: string,
  analysisModel: string
) {
  const supabase = getSupabaseServerClient()
  const timestamp = new Date().toISOString()

  const { error } = await supabase
    .from('drafts')
    .update({
      status: 'analyzing',
      analysis_model: analysisModel,
      analysis_error: null,
      analysis_raw_text: null,
      analysis_requested_at: timestamp,
      analysis_completed_at: null,
      updated_at: timestamp,
    })
    .eq('household_id', householdId)
    .eq('id', draftId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to start draft analysis: ${error.message}`)
  }
}

export async function markDraftAnalysisSucceeded(
  householdId: string,
  draftId: string,
  analysisModel: string,
  analysisJson: Record<string, unknown>,
  rawText: string | null
) {
  const supabase = getSupabaseServerClient()
  const timestamp = new Date().toISOString()

  const { error } = await supabase
    .from('drafts')
    .update({
      status: 'needs_review',
      analysis_model: analysisModel,
      analysis_json: analysisJson,
      analysis_raw_text: rawText,
      analysis_error: null,
      analysis_completed_at: timestamp,
      updated_at: timestamp,
    })
    .eq('household_id', householdId)
    .eq('id', draftId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to store draft analysis: ${error.message}`)
  }
}

export async function markDraftAnalysisFailed(
  householdId: string,
  draftId: string,
  analysisModel: string | null,
  errorMessage: string,
  rawText: string | null = null
) {
  const supabase = getSupabaseServerClient()
  const timestamp = new Date().toISOString()

  const { error } = await supabase
    .from('drafts')
    .update({
      status: 'failed',
      analysis_model: analysisModel,
      analysis_error: errorMessage,
      analysis_raw_text: rawText,
      analysis_completed_at: timestamp,
      updated_at: timestamp,
    })
    .eq('household_id', householdId)
    .eq('id', draftId)
    .is('deleted_at', null)

  if (error) {
    throw new Error(`Failed to record draft analysis failure: ${error.message}`)
  }
}
