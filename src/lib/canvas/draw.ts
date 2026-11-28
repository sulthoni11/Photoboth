export type RGB = { r: number; g: number; b: number }

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) {
  ctx.save()
  roundRectPath(ctx, x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

export function hexToRgb(hex: string): RGB {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value
  const num = Number.parseInt(full.slice(0, 6), 16)
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 }
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

export function rgbToHex({ r, g, b }: RGB) {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
  return `#${[clamp(r), clamp(g), clamp(b)].map((n) => n.toString(16).padStart(2, '0')).join('')}`
}

/** Campur dua warna. t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number) {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  })
}

/** amt > 0 → lebih terang, amt < 0 → lebih gelap. */
export function shade(hex: string, amt: number) {
  return amt >= 0 ? mix(hex, '#ffffff', amt) : mix(hex, '#000000', -amt)
}

export function withAlpha(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function relativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function inkFor(base: string) {
  return relativeLuminance(base) > 0.42 ? '#141726' : '#ffffff'
}

export function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  spacing: number,
) {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1)
  let x = centerX - total / 2
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y)
    x += widths[i] + spacing
  }
}

let grainCache: HTMLCanvasElement | null = null

export function grainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!grainCache) {
    const size = 96
    grainCache = document.createElement('canvas')
    grainCache.width = size
    grainCache.height = size
    const gctx = grainCache.getContext('2d')
    if (!gctx) return null
    const data = gctx.createImageData(size, size)
    for (let i = 0; i < data.data.length; i += 4) {
      const v = 80 + Math.random() * 120
      data.data[i] = v
      data.data[i + 1] = v
      data.data[i + 2] = v
      data.data[i + 3] = Math.random() * 55
    }
    gctx.putImageData(data, 0, 0)
  }
  return ctx.createPattern(grainCache, 'repeat')
}

export function drawGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha: number,
) {
  const pattern = grainPattern(ctx)
  if (!pattern) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = pattern
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}

/** Gambar dengan mode cover (tidak gepeng) di dalam rect. */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  rect: { x: number; y: number; w: number; h: number },
  radius: number,
) {
  const source = image as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number }
  const iw = source.naturalWidth ?? source.width ?? rect.w
  const ih = source.naturalHeight ?? source.height ?? rect.h
  if (!iw || !ih) return

  ctx.save()
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, radius)
  ctx.clip()

  const imageRatio = iw / ih
  const boxRatio = rect.w / rect.h
  let dw: number
  let dh: number
  if (imageRatio > boxRatio) {
    dh = rect.h
    dw = dh * imageRatio
  } else {
    dw = rect.w
    dh = dw / imageRatio
  }
  ctx.drawImage(image, rect.x - (dw - rect.w) / 2, rect.y - (dh - rect.h) / 2, dw, dh)
  ctx.restore()
}

export function sparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  rotation = 0,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rotation)
  ctx.beginPath()
  ctx.moveTo(0, -size)
  ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0)
  ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size)
  ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0)
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

/** Hati vektor; size = setengah lebar. */
export function heart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  rotation = 0,
) {
  const s = size
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rotation)
  ctx.beginPath()
  ctx.moveTo(0, s * 0.5)
  ctx.bezierCurveTo(-s * 0.72, s * 0.06, -s * 0.62, -s * 0.62, 0, -s * 0.26)
  ctx.bezierCurveTo(s * 0.62, -s * 0.62, s * 0.72, s * 0.06, 0, s * 0.5)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

/** Bintang runcing (default 5 sudut). */
export function star(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  points = 5,
  rotation = -Math.PI / 2,
) {
  const inner = radius * 0.45
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rotation)
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : inner
    const angle = (Math.PI / points) * i
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

/** Stiker wajah smiley ala emoji. */
export function smiley(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  ink: string,
  blush = '',
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.ellipse(-r * 0.34, -r * 0.18, r * 0.09, r * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(r * 0.34, -r * 0.18, r * 0.09, r * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(1, r * 0.12)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, r * 0.02, r * 0.42, 0.18 * Math.PI, 0.82 * Math.PI)
  ctx.stroke()

  if (blush) {
    ctx.fillStyle = blush
    ctx.beginPath()
    ctx.arc(-r * 0.58, r * 0.16, r * 0.17, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(r * 0.58, r * 0.16, r * 0.17, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Kupu-kupu Y2K dengan empat sayap. */
export function butterfly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  wing: string,
  accent: string,
  body = '#2A2530',
) {
  const s = size
  ctx.save()
  ctx.translate(cx, cy)

  ctx.fillStyle = wing
  ctx.beginPath()
  ctx.ellipse(-s * 0.42, -s * 0.28, s * 0.42, s * 0.55, -0.55, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(s * 0.42, -s * 0.28, s * 0.42, s * 0.55, 0.55, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(-s * 0.3, s * 0.36, s * 0.3, s * 0.38, 0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(s * 0.3, s * 0.36, s * 0.3, s * 0.38, -0.35, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.arc(-s * 0.4, -s * 0.3, s * 0.12, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(s * 0.4, -s * 0.3, s * 0.12, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = body
  ctx.beginPath()
  ctx.ellipse(0, 0, s * 0.08, s * 0.55, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = body
  ctx.lineWidth = Math.max(0.8, s * 0.06)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-s * 0.02, -s * 0.45)
  ctx.quadraticCurveTo(-s * 0.22, -s * 0.75, -s * 0.36, -s * 0.72)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(s * 0.02, -s * 0.45)
  ctx.quadraticCurveTo(s * 0.22, -s * 0.75, s * 0.36, -s * 0.72)
  ctx.stroke()
  ctx.restore()
}

/** Awan pastel untuk stiker kawaii. */
export function cloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  fill: string,
) {
  const w = width
  const h = width * 0.42
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(-w * 0.25, 0, h * 0.55, 0, Math.PI * 2)
  ctx.arc(0, -h * 0.2, h * 0.75, 0, Math.PI * 2)
  ctx.arc(w * 0.28, 0, h * 0.5, 0, Math.PI * 2)
  ctx.arc(0, h * 0.22, h * 0.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Washi tape semi-transparan untuk gaya scrapbook. */
export function tape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number,
  fill: string,
  rotation = 0,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rotation)
  fillRoundRect(ctx, -width / 2, -height / 2, width, height, 1.5, fill)
  ctx.restore()
}
