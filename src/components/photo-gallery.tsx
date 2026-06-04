import { deletePhotoAction } from '@/app/(protected)/inventory-actions'
import { PhotoFrame } from '@/components/photo-frame'
import {
  getBottlePhotoPreviewLabel,
  type PhotoRole,
} from '@/lib/bottle-photos'
import type { BottlePhotoView } from '@/lib/inventory'

function roleLabel(photoRole: PhotoRole) {
  return getBottlePhotoPreviewLabel(photoRole)
}

export function PhotoGallery({
  bottleId,
  photos,
  returnTo,
  showActions = false,
  variant = 'grid',
}: {
  bottleId: string
  photos: BottlePhotoView[]
  returnTo: string
  showActions?: boolean
  variant?: 'grid' | 'strip'
}) {
  if (photos.length === 0) {
    return (
      <div className="rounded-[1.5rem] border border-dashed border-slate-700 bg-slate-950/70 p-6 text-sm text-slate-400">
        No photos yet. Add a front label, back label, or another bottle photo.
      </div>
    )
  }

  if (variant === 'strip') {
    return (
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-2.5 snap-x snap-mandatory">
          {photos.map((photo, index) => (
            <article
              key={photo.id}
              className="relative min-w-[11rem] max-w-[11rem] snap-start overflow-hidden rounded-[1.25rem] border border-slate-800/80 bg-slate-950/70 sm:min-w-[12.5rem] sm:max-w-[12.5rem]"
            >
              <div className="aspect-[4/5]">
                <PhotoFrame
                  src={photo.signed_url}
                  alt={`${roleLabel(photo.photo_role)} photo ${index + 1}`}
                  label={roleLabel(photo.photo_role)}
                  className="rounded-none"
                />
              </div>

              <div className="absolute left-3 top-3 flex max-w-[calc(100%-5.75rem)] flex-wrap gap-2">
                <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur">
                  {roleLabel(photo.photo_role)}
                </span>
                {photo.photo_role === 'front_label' ? (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur">
                    Lead
                  </span>
                ) : null}
              </div>

              {showActions ? (
                <div className="absolute bottom-3 right-3">
                  <form action={deletePhotoAction}>
                    <input type="hidden" name="photo_id" value={photo.id} />
                    <input type="hidden" name="bottle_id" value={bottleId} />
                    <input type="hidden" name="return_to" value={returnTo} />
                    <button
                      type="submit"
                      className="inline-flex min-h-9 items-center justify-center rounded-full border border-rose-500/30 bg-slate-950/85 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-100 shadow-sm transition hover:border-rose-400/40 hover:bg-rose-500/25"
                    >
                      Remove
                    </button>
                  </form>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {photos.map((photo, index) => (
        <article
          key={photo.id}
          className="group relative overflow-hidden rounded-[1.6rem] border border-slate-800/80 bg-slate-950/70"
        >
          <div className="aspect-[4/3]">
            <PhotoFrame
              src={photo.signed_url}
              alt={`${roleLabel(photo.photo_role)} photo ${index + 1}`}
              label={roleLabel(photo.photo_role)}
              className="rounded-[1.6rem]"
            />
          </div>

          <div className="absolute left-3 top-3 flex max-w-[calc(100%-5.75rem)] flex-wrap gap-2">
            <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur">
              {roleLabel(photo.photo_role)}
            </span>
            {photo.photo_role === 'front_label' ? (
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur">
                Lead
              </span>
            ) : null}
          </div>

          {showActions ? (
            <div className="absolute bottom-3 right-3">
              <form action={deletePhotoAction}>
                <input type="hidden" name="photo_id" value={photo.id} />
                <input type="hidden" name="bottle_id" value={bottleId} />
                <input type="hidden" name="return_to" value={returnTo} />
                <button
                  type="submit"
                  className="inline-flex min-h-9 items-center justify-center rounded-full border border-rose-500/30 bg-slate-950/85 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-100 shadow-sm transition hover:border-rose-400/40 hover:bg-rose-500/25"
                >
                  Remove
                </button>
              </form>
            </div>
          ) : null}
        </article>
      ))}
    </div>
  )
}
