import { ImageResponse } from 'next/og'

export const size = {
  width: 180,
  height: 180,
}

export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          background:
            'radial-gradient(circle at 28% 22%, rgba(251, 191, 36, 0.28), transparent 34%), radial-gradient(circle at 70% 28%, rgba(56, 189, 248, 0.18), transparent 28%), linear-gradient(180deg, #020617 0%, #0f172a 100%)',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 98,
            height: 132,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            filter: 'drop-shadow(0 10px 18px rgba(2, 6, 23, 0.35))',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 2,
              left: '50%',
              width: 18,
              height: 34,
              transform: 'translateX(-50%)',
              borderRadius: '7px 7px 5px 5px',
              background: 'linear-gradient(180deg, #1f2937 0%, #0f172a 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 24,
              left: '50%',
              width: 14,
              height: 18,
              transform: 'translateX(-50%)',
              borderRadius: 5,
              background: 'linear-gradient(180deg, #fbbf24 0%, #d97706 100%)',
              opacity: 0.95,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 38,
              left: '50%',
              width: 58,
              height: 98,
              transform: 'translateX(-50%)',
              borderRadius: '18px 18px 18px 18px',
              background: 'linear-gradient(180deg, #14532d 0%, #052e16 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255, 255, 255, 0.16), inset -10px 0 16px rgba(0, 0, 0, 0.22)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 70,
              left: '50%',
              width: 44,
              height: 28,
              transform: 'translateX(-50%)',
              borderRadius: 9,
              border: '2px solid rgba(254, 240, 138, 0.92)',
              background: 'linear-gradient(180deg, #0f766e 0%, #06b6d4 100%)',
              boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.1) inset',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 48,
              left: '50%',
              width: 8,
              height: 76,
              transform: 'translateX(-10px) rotate(-7deg)',
              borderRadius: 999,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0.02))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: '50%',
              width: 72,
              height: 14,
              transform: 'translateX(-50%)',
              borderRadius: 999,
              background: 'radial-gradient(circle, rgba(148, 163, 184, 0.18), rgba(2, 6, 23, 0))',
            }}
          />
        </div>
      </div>
    ),
    {
      ...size,
    },
  )
}
