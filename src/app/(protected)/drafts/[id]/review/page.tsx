import Link from 'next/link'
import { redirect } from 'next/navigation'

import { DraftAnalyzeButton } from '@/components/draft-analyze-button'
import { DraftDiscardButton } from '@/components/draft-discard-button'
import { DraftPhotoGallery } from '@/components/draft-photo-gallery'
import { DraftReviewForm } from '@/components/draft-review-form'
import { draftAnalysisSchema, getDraftAnalysisFormDefaults } from '@/lib/draft-analysis'
import { countDraftPhotoRole, getDraftDetail } from '@/lib/drafts'
import { requireHouseholdId } from '@/lib/household'

function statusLabel(value: string) {
  return value.replaceAll('_', ' ')
}

export default async function DraftReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: draftId } = await params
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
            Back to add
          </Link>
        </div>
      </div>
    )
  }

  if (draft.saved_bottle_profile_id) {
    redirect(`/bottles/${draft.saved_bottle_profile_id}`)
  }

  const analysisResult =
    draft.status === 'needs_review' && draft.analysis_json
      ? draftAnalysisSchema.safeParse(draft.analysis_json)
      : null
  const analysis = analysisResult?.success ? analysisResult.data : null

  const multipleFrontLabels = countDraftPhotoRole(draft.photos, 'front_label') > 1

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Draft review
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
            Photo draft checkpoint
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-400">
            Check the photos first, then analyze, then confirm or edit the extracted bottle details before saving into inventory.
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
            href={`/bottles/add-by-photo?draftId=${draft.id}`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 bg-slate-950 px-5 text-sm font-medium text-slate-100 transition hover:border-amber-300/40 hover:text-amber-200"
          >
            Back to upload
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
              Front label still needed
            </span>
          )}
          {draft.analysis_error ? (
            <span className="rounded-full border border-rose-400/30 bg-rose-400/10 px-3 py-1 text-xs font-medium text-rose-200">
              Analysis retry needed
            </span>
          ) : null}
        </div>

        {multipleFrontLabels ? (
          <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
            You have more than one front label. Usually only one is needed. Remove or reclassify any mistaken upload before analyzing.
          </div>
        ) : null}

        {draft.analysis_error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            {draft.analysis_error}
          </div>
        ) : null}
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
          Review the private images that will feed the analysis step.
        </p>

        <DraftPhotoGallery draftId={draft.id} photos={draft.photos} variant="strip" />

        <div className="space-y-2">
          <DraftAnalyzeButton draftId={draft.id} hasFrontLabel={draft.has_front_label} />
          <p className="text-xs leading-5 text-slate-500">
            Analyze uses the current draft photos. If you remove or add a photo, rerun Analyze.
          </p>
        </div>
      </section>

      {analysis ? (
        <DraftReviewForm
          draftId={draft.id}
          analysis={analysis}
          defaults={getDraftAnalysisFormDefaults(analysis)}
        />
      ) : (
        <section className="space-y-3 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/70 p-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-50">Review form</h2>
            <p className="text-sm leading-6 text-slate-400">
              Run Analyze first. Once the model returns structured output, the editable review form will appear here.
            </p>
          </div>
        </section>
      )}
    </div>
  )
}
