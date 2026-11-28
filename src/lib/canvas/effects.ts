export type EffectSettings = {
  lightLeak: boolean
  grain: boolean
  vignette: boolean
}

export type EffectId = keyof EffectSettings

export const DEFAULT_EFFECTS: EffectSettings = {
  lightLeak: false,
  grain: false,
  vignette: false,
}

export const EFFECT_LIST: { id: EffectId; label: string; hint: string }[] = [
  { id: 'lightLeak', label: 'Light leak', hint: 'Kilau hangat di tepi foto' },
  { id: 'grain', label: 'Grain', hint: 'Butir halus khas film' },
  { id: 'vignette', label: 'Vignette', hint: 'Pinggiran sedikit gelap' },
]

export function hasEffects(effects: EffectSettings | undefined) {
  return Boolean(effects && (effects.lightLeak || effects.grain || effects.vignette))
}

let grainTile: HTMLCanvasElement | null = null

function getGrainTile() {
  if (grainTile) return grainTile
  if (typeof document === 'undefined') return null
  const size = 220
  const tile = document.createElement('canvas')
  tile.width = size
  tile.height = size
  const ctx = tile.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(size, size)
  let seed = 0x9e3779b9
  for (let i = 0; i < image.data.length; i += 4) {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    const value = seed >>> 24
    image.data[i] = value
    image.data[i + 1] = value
    image.data[i + 2] = value
    image.data[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  grainTile = tile
  return tile
}

/** Menggambar efek foto di atas frame; dipakai pratinjau strip dan ekspor. */
export function drawEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effects: EffectSettings | undefined,
) {
  if (!hasEffects(effects) || !effects) return
  ctx.save()

  if (effects.lightLeak) {
    ctx.globalCompositeOperation = 'screen'
    const warm = ctx.createRadialGradient(
      width * 0.98,
      height * 0.04,
      0,
      width * 0.98,
      height * 0.04,
      Math.max(width, height) * 0.64,
    )
    warm.addColorStop(0, 'rgba(255,188,120,0.62)')
    warm.addColorStop(0.34, 'rgba(255,124,74,0.34)')
    warm.addColorStop(0.68, 'rgba(255,86,112,0.12)')
    warm.addColorStop(1, 'rgba(255,86,112,0)')
    ctx.fillStyle = warm
    ctx.fillRect(0, 0, width, height)

    const rose = ctx.createRadialGradient(0, height, 0, 0, height, Math.max(width, height) * 0.48)
    rose.addColorStop(0, 'rgba(255,126,176,0.38)')
    rose.addColorStop(0.55, 'rgba(255,126,176,0.12)')
    rose.addColorStop(1, 'rgba(255,126,176,0)')
    ctx.fillStyle = rose
    ctx.fillRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'
  }

  if (effects.vignette) {
    const cx = width / 2
    const cy = height / 2
    const outer = Math.hypot(width, height) * 0.62
    const vignette = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.2, cx, cy, outer)
    vignette.addColorStop(0, 'rgba(0,0,0,0)')
    vignette.addColorStop(0.62, 'rgba(0,0,0,0.06)')
    vignette.addColorStop(1, 'rgba(0,0,0,0.46)')
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, width, height)
  }

  if (effects.grain) {
    const tile = getGrainTile()
    const pattern = tile ? ctx.createPattern(tile, 'repeat') : null
    if (pattern) {
      ctx.globalCompositeOperation = 'overlay'
      ctx.globalAlpha = 0.12
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, width, height)
    }
  }

  ctx.restore()
}
