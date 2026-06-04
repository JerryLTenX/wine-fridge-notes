import Link from 'next/link'
import { redirect } from 'next/navigation'

import { DraftDiscardButton } from '@/components/draft-discard-button'
import { DraftPhotoGallery } from '@/components/draft-photo-gallery'
import { DraftPhotoUploadForm } from '@/components/draft-photo-upload-form'
import {
  countDraftPhotoRole,
  getDraftDetail,
  getDraftSuggestedPhotoRole,
} from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

function statusLabel(value: string) {
  return value.replaceAll('_', ' ')
}

export default async function AddByPhotoPage({
  searchParams,
}: {
  searchParams: Promise<{ draftId?: string }>
}) {
  const { draftId } = await searchParams

  if (!draftId) {
    return (
      <div className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-6">
        <h1 className="text-2xl font-semibold text-slate-50">No draft selected</h1>
        <p className="text-sm leading-6 text-slate-400">
          Start from Add bottle to create a private draft first.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to inventory
          </Link>
          <Link
            href="/add"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
          >
            Back to add
          </Link>
        </div>
      </div>
    )
  }

  const householdId = await requireHouseholdId()
  const draft = await getDraftDetail(householdId, draftId)

  if (!draft) {
    return (
      <div className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-6">
        <h1 className="text-2xl font-semibold text-slate-50">Draft not found</h1>
        <p className="text-sm leading-6 text-slate-400">
          That draft may have been discarded or already saved.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to inventory
          </Link>
          <Link
            href="/add"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
          >
            Start over
          </Link>
        </div>
      </div>
    )
  }

  if (draft.saved_bottle_profile_id) {
    redirect(`/bottles/${draft.saved_bottle_profile_id}`)
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Add by photo
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
            Draft photo upload
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-400">
            Upload the front label first, then add optional back label or import sticker photos. This draft is not in inventory yet.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to inventory
          </Link>
          <Link
            href="/add"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to add
          </Link>
          <DraftDiscardButton draftId={draft.id} />
        </div>
      </div>

      <section className="space-y-4 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100">
            Draft {draft.id.slice(0, 8)}
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100">
            {statusLabel(draft.status)}
          </span>
          {draft.has_front_label ? (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
              Front label uploaded
            </span>
          ) : (
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
              Front label required
            </span>
          )}
        </div>

        {countDraftPhotoRole(draft.photos, 'front_label') > 1 ? (
          <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
            You have more than one front label. Usually only one is needed. Remove or reclassify any mistaken upload before analyzing.
          </div>
        ) : null}

        <p className="text-sm leading-6 text-slate-400">
          Nothing here is in inventory yet. Add the front label before continuing to the draft review screen.
        </p>

        <DraftPhotoUploadForm
          key={draft.updated_at}
          draftId={draft.id}
          initialPhotoRole={getDraftSuggestedPhotoRole(draft.photos)}
        />
      </section>

      <section className="space-y-3 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-50">Draft photos</h2>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-100">
            {draft.photos.length} photo{draft.photos.length === 1 ? '' : 's'}
          </span>
        </div>

        <p className="text-sm leading-6 text-slate-400">
          Front label unlocks the later review step. Additional photos stay private in the draft.
        </p>

        <DraftPhotoGallery draftId={draft.id} photos={draft.photos} variant="strip" />

        {draft.can_proceed_to_review ? (
          <Link
            href={`/drafts/${draft.id}/review`}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
          >
            Continue to review
          </Link>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-slate-400">
            Continue to review becomes available once a front label is uploaded.
          </div>
        )}
      </section>
    </div>
  )
}
