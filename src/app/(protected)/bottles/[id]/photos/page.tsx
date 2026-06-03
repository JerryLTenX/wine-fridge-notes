import Link from 'next/link'
import { notFound } from 'next/navigation'

import { BottlePhotoUploadForm } from '@/components/bottle-photo-upload-form'
import { PhotoGallery } from '@/components/photo-gallery'
import { getBottleDetail } from '@/lib/inventory'
import { requireHouseholdId } from '@/lib/household'

export default async function BottlePhotosPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const householdId = await requireHouseholdId()
  const bottle = await getBottleDetail(householdId, id)

  if (!bottle) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-slate-700/70 bg-slate-950/65 p-6 shadow-soft sm:p-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-300/80">
            Bottle photos
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
            Manage photos
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-slate-400">
            Add a front label, back label, or other photo. Uploads go directly to Supabase Storage using a signed URL, and mistaken photos can be removed here.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to inventory
          </Link>
          <Link
            href={`/bottles/${bottle.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to bottle
          </Link>
        </div>
      </section>

      <BottlePhotoUploadForm bottleId={bottle.id} />

      <section className="space-y-4 rounded-[2rem] border border-slate-800/80 bg-slate-950/70 p-6">
        <div className="space-y-1">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Existing photos
          </p>
          <h2 className="text-2xl font-semibold text-slate-50">Current bottle gallery</h2>
          <p className="text-sm leading-6 text-slate-400">
            Remove any photo you uploaded by mistake. Reordering and captions can wait for a later pass.
          </p>
        </div>

        <PhotoGallery
          bottleId={bottle.id}
          photos={bottle.photos}
          returnTo={`/bottles/${bottle.id}/photos`}
          showActions
        />
      </section>
    </div>
  )
}
