'use client'
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import {
  maxBottlePhotoBytes,
  photoRoleValues,
  type PhotoRole,
} from '@/lib/bottle-photos'

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`
  }

  const kib = bytes / 1024

  if (kib < 1024) {
    return `${kib.toFixed(1)} KB`
  }

  return `${(kib / 1024).toFixed(1)} MB`
}

function inferMimeType(file: File) {
  if (file.type) {
    return file.type.toLowerCase()
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

  switch (extension) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'png':
      return 'image/png'
    case 'webp':
      return 'image/webp'
    case 'heic':
      return 'image/heic'
    case 'heif':
      return 'image/heif'
    case 'avif':
      return 'image/avif'
    default:
      return ''
  }
}

function isSupportedImageType(file: File) {
  const mimeType = inferMimeType(file)
  return mimeType.startsWith('image/') && mimeType !== 'image/svg+xml'
}

export function BottlePhotoUploadForm({
  bottleId,
}: {
  bottleId: string
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [photoRole, setPhotoRole] = useState<PhotoRole>('front_label')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const previewUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  const handleFileChange = (file: File | null) => {
    setSuccess(null)
    setError(null)
    setSelectedFile(file)

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    if (!file) {
      setPreviewUrl(null)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      return
    }

    const objectUrl = URL.createObjectURL(file)
    previewUrlRef.current = objectUrl
    setPreviewUrl(objectUrl)
  }

  const handleSubmit = () => {
    const file = selectedFile
    const role = photoRole

    if (!file) {
      setError('Choose an image first.')
      return
    }

    const mimeType = inferMimeType(file)

    if (!isSupportedImageType(file) || !mimeType) {
      setError('Only image files are supported.')
      return
    }

    if (file.size > maxBottlePhotoBytes) {
      setError(`This photo is too large. Please keep it under ${formatBytes(maxBottlePhotoBytes)}.`)
      return
    }

    setIsPending(true)

    void (async () => {
      setError(null)
      setSuccess(null)

      try {
        const ticketResponse = await fetch(`/api/bottles/${bottleId}/photos/upload-ticket`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            file_name: file.name,
            content_type: mimeType,
            byte_size: file.size,
            photo_role: role,
          }),
        })

        if (!ticketResponse.ok) {
          const payload = (await ticketResponse.json().catch(() => null)) as
            | { error?: string }
            | null
          throw new Error(payload?.error ?? 'Unable to prepare the photo upload.')
        }

        const ticket = (await ticketResponse.json()) as {
          photo_id: string
          storage_path: string
          upload_url: string
          sort_order: number
        }

        const uploadResponse = await fetch(ticket.upload_url, {
          method: 'PUT',
          headers: {
            'Content-Type': mimeType,
          },
          body: file,
        })

        if (!uploadResponse.ok) {
          throw new Error('The photo upload failed. Please try again.')
        }

        const finalizeResponse = await fetch(`/api/bottles/${bottleId}/photos/finalize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            photo_id: ticket.photo_id,
            storage_path: ticket.storage_path,
            photo_role: role,
            mime_type: mimeType,
            byte_size: file.size,
            sort_order: ticket.sort_order,
          }),
        })

        if (!finalizeResponse.ok) {
          const payload = (await finalizeResponse.json().catch(() => null)) as
            | { error?: string }
            | null
          throw new Error(payload?.error ?? 'The photo could not be saved.')
        }

        setSelectedFile(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        setSuccess('Photo added.')
        router.refresh()
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.')
      } finally {
        setIsPending(false)
      }
    })()
  }

  return (
    <section className="space-y-4 rounded-[2rem] border border-slate-800/80 bg-slate-950/70 p-6">
      <div className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
          Bottle photos
        </p>
        <h2 className="text-2xl font-semibold text-slate-50">Add a photo</h2>
        <p className="text-sm leading-6 text-slate-400">
          Upload a front label, back label, or another photo. The file goes directly to Supabase Storage using a signed upload URL.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-slate-700 bg-slate-950/70 p-5 text-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-100">Tap to choose a photo</p>
            <p className="text-xs leading-5 text-slate-400">
              Phone photos up to {formatBytes(maxBottlePhotoBytes)} are accepted.
            </p>
          </div>
        </label>

        <div className="space-y-3 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-200">Photo role</span>
            <select
              value={photoRole}
              onChange={(event) => setPhotoRole(event.target.value as PhotoRole)}
              className="mt-2 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20"
            >
              {photoRoleValues.map((option) => (
                <option key={option} value={option}>
                  {option.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? 'Uploading...' : 'Upload photo'}
          </button>
        </div>
      </div>

      {selectedFile ? (
        <div className="overflow-hidden rounded-[1.5rem] border border-slate-800 bg-slate-950/70">
          <div className="aspect-[4/3] bg-slate-900">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={selectedFile.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">
                Preparing preview...
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-800 p-4 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-slate-100">{selectedFile.name}</p>
              <p className="text-xs text-slate-400">
                {formatBytes(selectedFile.size)} - {selectedFile.type || 'Unknown type'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleFileChange(null)}
              className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-4 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
            >
              Clear
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 text-sm leading-6 text-slate-400">
          Select a bottle photo to see a preview before uploading.
        </div>
      )}

      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {success}
        </div>
      ) : null}
    </section>
  )
}
