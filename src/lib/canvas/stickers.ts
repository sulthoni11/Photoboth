import { butterfly, cloud, heart, smiley, sparkle, star, tape } from './draw'

export type StickerKind =
  | 'heart'
  | 'star'
  | 'sparkle'
  | 'smiley'
  | 'flower'
  | 'butterfly'
  | 'cloud'
  | 'tape'

export type Sticker = {
  id: string
  kind: StickerKind
  nx: number
  ny: number
  scale: number
  rotation: number
}

export type StickerDef = {
  kind: StickerKind
  label: string
  w: number
  h: number
  draw: (ctx: CanvasRenderingContext2D) => void
}

function flower(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, petal: string, center: string) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = petal
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2
    ctx.beginPath()
    ctx.ellipse(
      Math.cos(angle) * r * 0.62,
      Math.sin(angle) * r * 0.62,
      r * 0.42,
      r * 0.56,
      angle,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }
  ctx.fillStyle = center
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

const DEFS: Record<StickerKind, StickerDef> = {
  heart: {
    kind: 'heart',
    label: 'Hati',
    w: 46,
    h: 42,
    draw: (ctx) => heart(ctx, 0, 0, 24, '#F2688A'),
  },
  star: {
    kind: 'star',
    label: 'Bintang',
    w: 48,
    h: 48,
    draw: (ctx) => star(ctx, 0, 0, 22, '#F7C948', 5, -Math.PI / 2),
  },
  sparkle: {
    kind: 'sparkle',
    label: 'Kilau',
    w: 44,
    h: 44,
    draw: (ctx) => sparkle(ctx, 0, 0, 20, '#FFD66E', Math.PI / 8),
  },
  smiley: {
    kind: 'smiley',
    label: 'Smiley',
    w: 48,
    h: 48,
    draw: (ctx) => smiley(ctx, 0, 0, 22, '#FFE066', '#4A3A2A', 'rgba(240,150,160,0.5)'),
  },
  flower: {
    kind: 'flower',
    label: 'Bunga',
    w: 56,
    h: 56,
    draw: (ctx) => flower(ctx, 0, 0, 22, '#F7C1D4', '#FFE9A8'),
  },
  butterfly: {
    kind: 'butterfly',
    label: 'Kupu-kupu',
    w: 52,
    h: 52,
    draw: (ctx) => butterfly(ctx, 0, 0, 22, '#F49AB8', '#FFE9A8', '#4A3A4E'),
  },
  cloud: {
    kind: 'cloud',
    label: 'Awan',
    w: 66,
    h: 34,
    draw: (ctx) => cloud(ctx, 0, 0, 60, '#DDE6FF'),
  },
  tape: {
    kind: 'tape',
    label: 'Washi',
    w: 64,
    h: 26,
    draw: (ctx) => {
      tape(ctx, 0, 0, 56, 16, 'rgba(244,198,208,0.86)')
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 1.2
      for (let x = -24; x <= 24; x += 8) {
        ctx.beginPath()
        ctx.moveTo(x, -7)
        ctx.lineTo(x + 4, 7)
        ctx.stroke()
      }
      ctx.restore()
    },
  },
}

export const STICKER_LIST: StickerDef[] = Object.values(DEFS)

export function getStickerDef(kind: StickerKind): StickerDef {
  return DEFS[kind]
}

const spriteCache = new Map<StickerKind, string>()

export function stickerSprite(kind: StickerKind): string {
  const cached = spriteCache.get(kind)
  if (cached) return cached
  if (typeof document === 'undefined') return ''
  const def = DEFS[kind]
  const px = 4
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(def.w * px))
  canvas.height = Math.max(1, Math.round(def.h * px))
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.scale(px, px)
  ctx.translate(def.w / 2, def.h / 2)
  def.draw(ctx)
  const url = canvas.toDataURL('image/png')
  spriteCache.set(kind, url)
  return url
}

export function drawStickers(
  ctx: CanvasRenderingContext2D,
  stickers: Sticker[],
  width: number,
  height: number,
) {
  for (const sticker of stickers) {
    const def = DEFS[sticker.kind]
    if (!def) continue
    ctx.save()
    ctx.translate(sticker.nx * width, sticker.ny * height)
    ctx.rotate(sticker.rotation)
    ctx.scale(sticker.scale, sticker.scale)
    def.draw(ctx)
    ctx.restore()
  }
}
