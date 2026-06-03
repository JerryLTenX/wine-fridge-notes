'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

function NavButton({
  href,
  label,
  active,
}: {
  href: string
  label: string
  active: boolean
}) {
  return (
    <Link
      href={href}
      className={[
        'inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-medium transition',
        active
          ? 'bg-amber-300 text-slate-950 shadow-soft'
          : 'border border-slate-700 bg-slate-950 text-slate-100 hover:border-amber-300/40 hover:text-amber-200',
      ].join(' ')}
    >
      {label}
    </Link>
  )
}

export function ProtectedFooterNav() {
  const pathname = usePathname()

  const homeActive = pathname === '/'
  const addActive =
    pathname === '/add' ||
    pathname.startsWith('/bottles/add-by-photo') ||
    pathname.startsWith('/drafts/')

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/80 bg-slate-950/90 backdrop-blur md:static md:border-t-0 md:bg-transparent md:backdrop-blur-0">
      <div className="mx-auto max-w-6xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 lg:px-8 md:pb-8 md:pt-0">
        <div className="flex gap-3 rounded-[1.5rem] border border-slate-800/80 bg-slate-950/80 p-3 shadow-soft md:max-w-md md:justify-start">
          <NavButton href="/" label="Inventory" active={homeActive} />
          <NavButton href="/add" label="Add bottle" active={addActive} />
        </div>
      </div>
    </footer>
  )
}
