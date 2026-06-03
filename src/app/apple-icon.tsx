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
              top: 0,
              left: '50%',
              width: 28,
              height: 32,
              transform: 'translateX(-50%)',
              borderRadius: '8px 8px 6px 6px',
              background: 'linear-gradient(180deg, #7c2d12 0%, #451a03 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 24,
              left: '50%',
              width: 20,
              height: 22,
              transform: 'translateX(-50%)',
              borderRadius: 7,
              background: 'linear-gradient(180deg, #fbbf24 0%, #d97706 100%)',
              opacity: 0.95,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 32,
              left: '50%',
              width: 70,
              height: 100,
              transform: 'translateX(-50%)',
              borderRadius: '24px 24px 22px 22px',
              background: 'linear-gradient(180deg, #f59e0b 0%, #b45309 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255, 255, 255, 0.18), inset -8px 0 14px rgba(0, 0, 0, 0.16)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 66,
              left: '50%',
              width: 52,
              height: 30,
              transform: 'translateX(-50%)',
              borderRadius: 10,
              border: '2px solid rgba(254, 243, 199, 0.85)',
              background: 'linear-gradient(180deg, #2dd4bf 0%, #0ea5e9 100%)',
              boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.08) inset',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 52,
              left: 28,
              width: 10,
              height: 82,
              borderRadius: 999,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0.02))',
              transform: 'rotate(-5deg)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 8,
              left: '50%',
              width: 78,
              height: 14,
              transform: 'translateX(-50%)',
              borderRadius: 999,
              background: 'radial-gradient(circle, rgba(148, 163, 184, 0.22), rgba(2, 6, 23, 0))',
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
