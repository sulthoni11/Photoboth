import type { EffectSettings } from '@/lib/canvas/effects'
import { cn } from '@/lib/utils'

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")"

/** Pratinjau efek di atas video kamera; hasil akhir digambar di canvas. */
export function EffectPreview({ effects, className }: { effects: EffectSettings; className?: string }) {
  if (!effects.lightLeak && !effects.grain && !effects.vignette) return null
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {effects.lightLeak && (
        <div
          className="absolute inset-0 mix-blend-screen"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 100% 0%, rgba(255,188,120,0.62), rgba(255,124,74,0.34) 36%, rgba(255,86,112,0.12) 66%, transparent 82%), radial-gradient(ellipse at 0% 100%, rgba(255,126,176,0.38), transparent 60%)',
          }}
        />
      )}
      {effects.vignette && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 34%, rgba(0,0,0,0.08) 62%, rgba(0,0,0,0.46) 100%)',
          }}
        />
      )}
      {effects.grain && (
        <div
          className="absolute inset-0 opacity-15 mix-blend-overlay"
          style={{ backgroundImage: GRAIN, backgroundSize: '160px 160px' }}
        />
      )}
    </div>
  )
}
