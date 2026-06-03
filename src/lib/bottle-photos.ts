import { randomUUID } from 'crypto'

import { z } from 'zod'

import { getSupabaseServerClient } from '@/lib/supabase/server'

export const photoRoleValues = ['front_label', 'back_label', 'import_sticker', 'other'] as const

export const photoRoleSchema = z.enum(photoRoleValues)

export const maxBottlePhotoBytes = 12 * 1024 * 1024
export const bottlePhotoReadUrlExpiresInSeconds = 60 * 60 * 24

export type PhotoRole = (typeof photoRoleValues)[number]

export type BottlePhotoUploadTicketInput = {
  fileName: string
  contentType: string
  byteSize: number
  photoRole: PhotoRole
}

export type BottlePhotoUploadTicket = {
  photoId: string
  storagePath: string
  uploadUrl: string
  sortOrder: number
}

const mimeTypeToExtension: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/avif': 'avif',
}

export function getBottlePhotoBucketName() {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'bottle-photos'
}

export function normalizePhotoMimeType(value: string) {
  const mimeType = value.trim().toLowerCase()

  if (mimeType === 'image/jpg') {
    return 'image/jpeg'
  }

  return mimeType
}

export function isAllowedBottlePhotoMimeType(value: string) {
  const mimeType = normalizePhotoMimeType(value)

  return mimeType in mimeTypeToExtension
}

export function getBottlePhotoExtension(value: string) {
  const mimeType = normalizePhotoMimeType(value)
  const extension = mimeTypeToExtension[mimeType]

  if (!extension) {
    throw new Error('Only image files are supported for bottle photos.')
  }

  return extension
}

export function buildBottlePhotoFolder(householdId: string, bottleId: string) {
  return `households/${householdId}/bottles/${bottleId}`
}

export function buildBottlePhotoStoragePath(
  householdId: string,
  bottleId: string,
  photoId: string,
  mimeType: string
) {
  return `${buildBottlePhotoFolder(householdId, bottleId)}/${photoId}.${getBottlePhotoExtension(
    mimeType
  )}`
}

export function isBottlePhotoStoragePathForBottle(
  householdId: string,
  bottleId: string,
  storagePath: string
) {
  return storagePath.startsWith(`${buildBottlePhotoFolder(householdId, bottleId)}/`)
}

export function getBottlePhotoFileName(storagePath: string) {
  const parts = storagePath.split('/')
  return parts[parts.length - 1] ?? storagePath
}

export function getBottlePhotoPreviewLabel(photoRole: PhotoRole) {
  return photoRole.replaceAll('_', ' ')
}

export function validateBottlePhotoUploadSize(byteSize: number) {
  if (!Number.isFinite(byteSize) || byteSize <= 0) {
    throw new Error('Photo file size is invalid.')
  }

  if (byteSize > maxBottlePhotoBytes) {
    throw new Error('This photo is too large. Please use a file under 12 MB.')
  }
}

export function validateBottlePhotoMimeType(mimeType: string) {
  if (!isAllowedBottlePhotoMimeType(mimeType)) {
    throw new Error('Only image files are supported for bottle photos.')
  }
}

export async function getBottlePhotoReadUrl(storagePath: string) {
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

export async function getBottlePhotoReadUrls(storagePaths: string[]) {
  const results = await Promise.all(storagePaths.map((storagePath) => getBottlePhotoReadUrl(storagePath)))
  return results
}

export async function createBottlePhotoUploadTicket(
  householdId: string,
  bottleId: string,
  input: BottlePhotoUploadTicketInput
): Promise<BottlePhotoUploadTicket> {
  validateBottlePhotoMimeType(input.contentType)
  validateBottlePhotoUploadSize(input.byteSize)

  const supabase = getSupabaseServerClient()
  const bucketName = getBottlePhotoBucketName()

  const { data: bottle, error: bottleError } = await supabase
    .from('bottle_profiles')
    .select('id')
    .eq('id', bottleId)
    .eq('household_id', householdId)
    .is('deleted_at', null)
    .maybeSingle()

  if (bottleError) {
    throw new Error(`Failed to verify bottle ownership: ${bottleError.message}`)
  }

  if (!bottle) {
    throw new Error('Bottle not found.')
  }

  const { count, error: countError } = await supabase
    .from('bottle_photos')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', householdId)
    .eq('bottle_profile_id', bottleId)
    .is('deleted_at', null)

  if (countError) {
    throw new Error(`Failed to determine photo order: ${countError.message}`)
  }

  const sortOrder = count ?? 0
  const photoId = randomUUID()
  const storagePath = buildBottlePhotoStoragePath(
    householdId,
    bottleId,
    photoId,
    input.contentType
  )

  const { data, error } = await supabase.storage.from(bucketName).createSignedUploadUrl(storagePath)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Failed to create upload ticket.')
  }

  return {
    photoId,
    storagePath: data.path,
    uploadUrl: data.signedUrl,
    sortOrder,
  }
}

export async function verifyBottlePhotoUpload(
  householdId: string,
  bottleId: string,
  storagePath: string,
  expectedMimeType?: string,
  expectedByteSize?: number
) {
  if (!isBottlePhotoStoragePathForBottle(householdId, bottleId, storagePath)) {
    throw new Error('Photo path does not match this bottle.')
  }

  const supabase = getSupabaseServerClient()
  const bucketName = getBottlePhotoBucketName()
  const folder = buildBottlePhotoFolder(householdId, bottleId)
  const fileName = getBottlePhotoFileName(storagePath)

  const { data, error } = await supabase.storage.from(bucketName).list(folder, {
    limit: 100,
    sortBy: { column: 'name', order: 'asc' },
  })

  if (error) {
    throw new Error(`Failed to verify uploaded photo: ${error.message}`)
  }

  const match = (data ?? []).find((entry) => entry.name === fileName)

  if (!match?.metadata) {
    throw new Error('The photo upload could not be found in storage.')
  }

  const mimeType = normalizePhotoMimeType(String(match.metadata.mimetype ?? ''))

  if (!isAllowedBottlePhotoMimeType(mimeType)) {
    throw new Error('Only image files are supported for bottle photos.')
  }

  if (typeof match.metadata.size === 'number' && match.metadata.size > maxBottlePhotoBytes) {
    throw new Error('This photo is too large. Please use a file under 12 MB.')
  }

  if (expectedMimeType && normalizePhotoMimeType(expectedMimeType) !== mimeType) {
    throw new Error('The uploaded photo type does not match the upload ticket.')
  }

  if (typeof expectedByteSize === 'number' && match.metadata.size !== expectedByteSize) {
    throw new Error('The uploaded photo size does not match the upload ticket.')
  }

  return {
    storagePath,
    fileName,
    mimeType,
    byteSize: typeof match.metadata.size === 'number' ? match.metadata.size : null,
  }
}
