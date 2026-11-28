import { useId } from 'react'

/** A sikku-kolam inspired rosette: loops woven around a dot grid. Purely decorative. */
export function Kolam({ className = '', strokeWidth = 1.2 }: { className?: string; strokeWidth?: number }) {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45)
  return (
    <svg viewBox="-100 -100 200 200" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} aria-hidden="true">
      {petals.map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 0 C 22 -30, 22 -62, 0 -84 C -22 -62, -22 -30, 0 0 Z" />
          <path d="M0 -30 C 12 -44, 12 -58, 0 -70 C -12 -58, -12 -44, 0 -30 Z" opacity="0.6" />
          <circle cx="0" cy="-92" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="33" cy="-80" r="1.4" fill="currentColor" stroke="none" opacity="0.7" />
        </g>
      ))}
      <circle r="9" />
      <circle r="2.5" fill="currentColor" stroke="none" />
      <circle r="96" opacity="0.35" strokeDasharray="1 6" strokeLinecap="round" />
    </svg>
  )
}

/** Tiled kolam-dot texture used behind heroes and cards. */
export function KolamTexture({ className = '', opacity = 0.5 }: { className?: string; opacity?: number }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden="true" style={{ opacity }}>
      <defs>
        <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="22" cy="22" r="1.1" fill="currentColor" />
          <path d="M22 6 C 32 12, 32 32, 22 38 C 12 32, 12 12, 22 6 Z" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.55" />
          <path d="M6 22 C 12 12, 32 12, 38 22 C 32 32, 12 32, 6 22 Z" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.55" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

export function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#15112b" />
      <g fill="none" stroke="#e9b961" strokeWidth="2.2" transform="translate(32 32)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 0 C 7 -9, 7 -18, 0 -24 C -7 -18, -7 -9, 0 0 Z" />
        ))}
      </g>
      <circle cx="32" cy="32" r="3.4" fill="#d2364b" />
    </svg>
  )
}

/** Animated equaliser bars shown on the playing track. */
export function Equalizer({ playing = true, className = '' }: { playing?: boolean; className?: string }) {
  return (
    <span className={`inline-flex h-4 items-end gap-[2px] ${className}`} aria-hidden="true">
      {[0, 0.25, 0.5, 0.15].map((d, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom rounded-full bg-gold"
          style={{ height: '100%', animation: playing ? `eq ${0.8 + i * 0.13}s ease-in-out ${d}s infinite` : 'none', transform: playing ? undefined : 'scaleY(0.4)' }}
        />
      ))}
    </span>
  )
}
