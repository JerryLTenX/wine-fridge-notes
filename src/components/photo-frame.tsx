'use client'
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react'

function PhotoFallback({
  label,
  className,
}: {
  label: string
  className?: string
}) {
  return (
    <div
      className={[
        'flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit] border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 text-center',
        className ?? '',
      ].join(' ')}
    >
      <div className="space-y-1 px-4">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
          Photo
        </p>
        <p className="text-sm font-medium text-slate-200">{label}</p>
      </div>
    </div>
  )
}

export function PhotoFrame({
  src,
  alt,
  label,
  className = '',
}: {
  src: string | null
  alt: string
  label: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <PhotoFallback label={label} className={className} />
  }

  return (
    <img
      src={src}
      alt={alt}
      className={[
        'h-full w-full rounded-[inherit] object-cover',
        className,
      ].join(' ')}
      onError={() => setFailed(true)}
    />
  )
}
