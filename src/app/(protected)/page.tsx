const featureCards = [
  {
    title: 'Visual inventory',
    body: 'Bottle cards, notes, status, and location will land here once data is wired up.',
  },
  {
    title: 'Add by photo',
    body: 'Phase 2 will add explicit photo upload and analysis review.',
  },
  {
    title: 'Choose a bottle',
    body: 'A ranked shortlist from current inventory will arrive after the core data model is in place.',
  },
]

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-[2rem] border border-slate-700/70 bg-slate-950/65 p-8 shadow-soft">
        <div className="max-w-3xl space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300/80">
            Phase 1 foundation
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">
            The private wine fridge shell is in place.
          </h1>
          <p className="text-base leading-7 text-slate-300">
            This build starts with the shared household gate and a clean app
            shell. The actual inventory, AI, and bottle workflows will land in
            later phases after the foundation is stable.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {featureCards.map((card) => (
          <article
            key={card.title}
            className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/60 p-5"
          >
            <h2 className="text-base font-semibold text-slate-50">
              {card.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">{card.body}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="rounded-[2rem] border border-slate-800/80 bg-slate-950/60 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-50">
                Inventory surface
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                This empty state will eventually become the visual bottle grid.
              </p>
            </div>
            <div className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
              Ready for Supabase
            </div>
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-700 bg-slate-950/70 p-8 text-sm leading-7 text-slate-300">
            Once the database and storage are wired up, bottles will appear as
            human-readable cards with location, quantity, and provenance. For
            now this page is only proving the app shell and gate work end to
            end.
          </div>
        </div>

        <aside className="rounded-[2rem] border border-slate-800/80 bg-slate-950/60 p-6">
          <h2 className="text-xl font-semibold text-slate-50">Phase 1 scope</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-300">
            <li>Next.js App Router scaffold</li>
            <li>Shared household passcode gate</li>
            <li>Login and logout routes</li>
            <li>Protected app shell</li>
            <li>Local env example</li>
          </ul>
        </aside>
      </section>
    </div>
  )
}

