import { PhotoFrame } from '@/components/photo-frame'
import { getDraftPhotoPreviewLabel, type DraftPhotoView } from '@/lib/drafts'
import { DraftPhotoRemoveButton } from '@/components/draft-photo-remove-button'

export function DraftPhotoGallery({
  photos,
  draftId,
  variant = 'strip',
}: {
  photos: DraftPhotoView[]
  draftId: string
  variant?: 'grid' | 'strip'
}) {
  if (photos.length === 0) {
    return (
      <div className="rounded-[1.5rem] border border-dashed border-slate-700 bg-slate-950/70 p-6 text-sm text-slate-400">
        No draft photos yet. Start with the front label.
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
                  alt={`${getDraftPhotoPreviewLabel(photo.photo_role)} draft photo ${index + 1}`}
                  label={getDraftPhotoPreviewLabel(photo.photo_role)}
                  className="rounded-none"
                />
              </div>

              <div className="absolute left-3 top-3 flex max-w-[calc(100%-5.75rem)] flex-wrap gap-2">
                <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur">
                  {getDraftPhotoPreviewLabel(photo.photo_role)}
                </span>
                {photo.photo_role === 'front_label' ? (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur">
                    Lead
                  </span>
                ) : null}
              </div>

              <div className="absolute bottom-3 right-3">
                <DraftPhotoRemoveButton draftId={draftId} photoId={photo.id} />
              </div>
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
              alt={`${getDraftPhotoPreviewLabel(photo.photo_role)} draft photo ${index + 1}`}
              label={getDraftPhotoPreviewLabel(photo.photo_role)}
              className="rounded-[1.6rem]"
            />
          </div>

          <div className="absolute left-3 top-3 flex max-w-[calc(100%-5.75rem)] flex-wrap gap-2">
            <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur">
              {getDraftPhotoPreviewLabel(photo.photo_role)}
            </span>
            {photo.photo_role === 'front_label' ? (
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur">
                Lead
              </span>
            ) : null}
          </div>

          <div className="absolute bottom-3 right-3">
            <DraftPhotoRemoveButton draftId={draftId} photoId={photo.id} />
          </div>
        </article>
      ))}
    </div>
  )
}
