import { useRef, type Dispatch, type PointerEvent as ReactPointerEvent, type SetStateAction } from 'react'
import { DESIGN_WIDTH } from '@/lib/canvas/layout'
import { getStickerDef, stickerSprite, type Sticker } from '@/lib/canvas/stickers'

type StickerLayerProps = {
  stickers: Sticker[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: Dispatch<SetStateAction<Sticker[]>>
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function StickerLayer({ stickers, selectedId, onSelect, onChange }: StickerLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ id: string; pointerId: number; dx: number; dy: number } | null>(null)

  function patch(id: string, next: Partial<Sticker>) {
    onChange((prev) => prev.map((sticker) => (sticker.id === id ? { ...sticker, ...next } : sticker)))
  }

  function startDrag(event: ReactPointerEvent<HTMLImageElement>, sticker: Sticker) {
    event.preventDefault()
    event.stopPropagation()
    onSelect(sticker.id)
    const layer = layerRef.current
    if (!layer) return
    const rect = layer.getBoundingClientRect()
    dragRef.current = {
      id: sticker.id,
      pointerId: event.pointerId,
      dx: event.clientX - (rect.left + sticker.nx * rect.width),
      dy: event.clientY - (rect.top + sticker.ny * rect.height),
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: ReactPointerEvent<HTMLImageElement>) {
    const drag = dragRef.current
    const layer = layerRef.current
    if (!drag || drag.pointerId !== event.pointerId || !layer) return
    const rect = layer.getBoundingClientRect()
    patch(drag.id, {
      nx: clamp((event.clientX - drag.dx - rect.left) / rect.width, 0.02, 0.98),
      ny: clamp((event.clientY - drag.dy - rect.top) / rect.height, 0.02, 0.98),
    })
  }

  function endDrag(event: ReactPointerEvent<HTMLImageElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <div
      ref={layerRef}
      className="absolute inset-0"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onSelect(null)
      }}
    >
      {stickers.map((sticker) => {
        const def = getStickerDef(sticker.kind)
        const selected = sticker.id === selectedId
        return (
          <img
            key={sticker.id}
            src={stickerSprite(sticker.kind)}
            alt={`Stiker ${def.label}`}
            draggable={false}
            tabIndex={0}
            onPointerDown={(event) => startDrag(event, sticker)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onFocus={() => onSelect(sticker.id)}
            onKeyDown={(event) => {
              const step = event.shiftKey ? 0.02 : 0.005
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault()
                patch(sticker.id, {
                  nx: clamp(sticker.nx + (event.key === 'ArrowRight' ? step : -step), 0.02, 0.98),
                })
              } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault()
                patch(sticker.id, {
                  ny: clamp(sticker.ny + (event.key === 'ArrowDown' ? step : -step), 0.02, 0.98),
                })
              } else if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault()
                onChange((prev) => prev.filter((item) => item.id !== sticker.id))
                onSelect(null)
              }
            }}
            className="absolute h-auto cursor-grab touch-none rounded-sm select-none focus:outline-none active:cursor-grabbing"
            style={{
              left: `${sticker.nx * 100}%`,
              top: `${sticker.ny * 100}%`,
              width: `${((def.w * sticker.scale) / DESIGN_WIDTH) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${sticker.rotation}rad)`,
              outline: selected ? '2px dashed rgba(110,86,207,0.9)' : undefined,
              outlineOffset: selected ? 3 : undefined,
            }}
          />
        )
      })}
    </div>
  )
}
