export type GridMode = 1 | 3 | 4 | 6

export type Rect = { x: number; y: number; w: number; h: number }

export type Layout = {
  mode: GridMode
  width: number
  height: number
  pad: number
  top: number
  gap: number
  photoW: number
  photoH: number
  footerH: number
  footerTop: number
  slots: Rect[]
}

/** Lebar desain. Semua angka frame memakai ruang koordinat ini, lalu diskalakan. */
export const DESIGN_WIDTH = 600
const PAD = 34
const TOP = 72
const GAP = 14

/** Rasio slot (lebar / tinggi) per mode. */
export const PHOTO_ASPECT: Record<GridMode, number> = { 1: 1, 3: 0.82, 4: 1, 6: 1 }

/** Mode 6 disusun 2 kolom × 3 baris; mode lain satu kolom. */
const COLUMNS: Record<GridMode, number> = { 1: 1, 3: 1, 4: 1, 6: 2 }

export function createLayout(mode: GridMode): Layout {
  const footerH = mode === 1 ? 148 : 108
  const columns = COLUMNS[mode]
  const rows = Math.ceil(mode / columns)
  const photoW = (DESIGN_WIDTH - PAD * 2 - GAP * (columns - 1)) / columns
  const photoH = Math.round(photoW / PHOTO_ASPECT[mode])
  const slots: Rect[] = Array.from({ length: mode }, (_, i) => {
    const column = i % columns
    const row = Math.floor(i / columns)
    return {
      x: PAD + column * (photoW + GAP),
      y: TOP + row * (photoH + GAP),
      w: photoW,
      h: photoH,
    }
  })
  const height = TOP + rows * photoH + (rows - 1) * GAP + footerH
  return {
    mode,
    width: DESIGN_WIDTH,
    height,
    pad: PAD,
    top: TOP,
    gap: GAP,
    photoW,
    photoH,
    footerH,
    footerTop: height - footerH,
    slots,
  }
}
