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
        'inline-flex min-h-10 flex-1 items-center justify-center rounded-2xl px-3 text-[13px] font-medium transition',
        active
          ? 'border border-slate-600 bg-slate-800/80 text-slate-50 shadow-none'
          : 'border border-transparent bg-transparent text-slate-300 hover:border-slate-700/80 hover:bg-slate-900/70 hover:text-slate-100',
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
        <div className="flex gap-2 rounded-[1.25rem] border border-slate-800/80 bg-slate-950/80 p-2.5 shadow-soft md:max-w-md md:justify-start">
          <NavButton href="/" label="Inventory" active={homeActive} />
          <NavButton href="/add" label="Add bottle" active={addActive} />
        </div>
      </div>
    </footer>
  )
}
