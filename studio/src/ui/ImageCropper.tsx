import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Crosshair, Monitor, Smartphone, ZoomIn, AlertTriangle } from 'lucide-react'
import { cx } from '../lib'

/** Where an image is used decides its shape and how large it is saved. */
export type ImageSlot = 'hero' | 'banner' | 'card' | 'gallery' | 'dish'
export const SLOTS: Record<ImageSlot, { label: string; aspect: number; phone: number; width: number; ratio: string; phoneWidth?: number }> = {
  /** The hero gets its own phone crop (4:5), so nothing important is cut off on mobile. */
  hero: { label: 'Cover image', aspect: 16 / 9, phone: 4 / 5, width: 2400, ratio: '16:9 desktop · 4:5 phone', phoneWidth: 1080 },
  banner: { label: 'Banner', aspect: 16 / 9, phone: 2 / 1, width: 1920, ratio: '16:9' },
  card: { label: 'Card photo', aspect: 4 / 3, phone: 4 / 3, width: 1280, ratio: '4:3' },
  gallery: { label: 'Gallery photo', aspect: 3 / 2, phone: 3 / 2, width: 1920, ratio: '3:2' },
  dish: { label: 'Dish photo', aspect: 1, phone: 1, width: 800, ratio: '1:1' },
}

/** Focal point is kept inside the image reference itself, as a #fp=x,y fragment. */
export function focalOf(src?: string): [number, number] | null {
  const m = src?.match(/#fp=(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/)
  return m ? [+m[1], +m[2]] : null
}
export function withFocal(src: string, fx: number, fy: number) {
  // A fragment keeps the image loadable (data-URL parameters would break it) and is ignored by servers.
  return src.replace(/#fp=[\d.,]+$/, '') + `#fp=${Math.round(fx)},${Math.round(fy)}`
}

const kb = (dataUrl: string) => Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75 / 1024)
export const imageInfo = (src?: string) => {
  if (!src?.startsWith('data:')) return ''
  const type = (src.match(/^data:image\/(\w+)/)?.[1] || '').replace('jpeg', 'JPEG').replace('webp', 'WebP').replace('png', 'PNG')
  return `${type} · ${kb(src)} KB`
}

function encode(c: HTMLCanvasElement) {
  const w = c.toDataURL('image/webp', 0.82)
  return w.startsWith('data:image/webp') ? w : c.toDataURL('image/jpeg', 0.82) // Safari without WebP encoding
}

export function ImageCropper({ src, slot, onDone, onCancel, step }: { src: string; slot: ImageSlot; onDone: (url: string, note: string) => void; onCancel: () => void; step?: 'desktop' | 'phone' }) {
  const S0 = SLOTS[slot]
  // A hero is cropped twice: once for desktop, once for phone.
  const S = step === 'phone' ? { ...S0, aspect: S0.phone, width: S0.phoneWidth || S0.width, ratio: '4:5' } : S0
  const dual = !!S0.phoneWidth
  const stage = useRef<HTMLDivElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [box, setBox] = useState({ w: 520, h: 520 / S.aspect })
  const [zoom, setZoom] = useState(1)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const [focal, setFocal] = useState<[number, number]>(focalOf(src) || [50, 50])
  const [mode, setMode] = useState<'move' | 'focus'>('move')
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  useEffect(() => { const i = new Image(); i.onload = () => setImg(i); i.src = src }, [src])
  useLayoutEffect(() => {
    const el = stage.current; if (!el) return
    const ro = new ResizeObserver(() => { const w = el.clientWidth; setBox({ w, h: w / S.aspect }) })
    ro.observe(el); return () => ro.disconnect()
  }, [S.aspect])

  const base = img ? Math.max(box.w / img.width, box.h / img.height) : 1
  const s = base * zoom
  const clamp = (o: { x: number; y: number }, sc = s) => img ? { x: Math.min(0, Math.max(box.w - img.width * sc, o.x)), y: Math.min(0, Math.max(box.h - img.height * sc, o.y)) } : o
  // Centre the image when it loads or the frame changes size.
  useEffect(() => { if (img) setOff(clamp({ x: (box.w - img.width * s) / 2, y: (box.h - img.height * s) / 2 })) }, [img, box.w]) // eslint-disable-line react-hooks/exhaustive-deps

  const setZ = (z: number) => {
    if (!img) return
    const ns = base * z, cx0 = box.w / 2, cy0 = box.h / 2
    setOff(clamp({ x: cx0 - (cx0 - off.x) * ns / s, y: cy0 - (cy0 - off.y) * ns / s }, ns)); setZoom(z)
  }
  // Crop rectangle in source pixels.
  const crop = img ? { x: -off.x / s, y: -off.y / s, w: box.w / s, h: box.h / s } : null
  const outW = crop ? Math.round(Math.min(S.width, crop.w)) : 0
  const soft = crop ? crop.w < Math.min(1200, S.width) : false

  const save = () => {
    if (!img || !crop) return
    const c = document.createElement('canvas')
    c.width = outW; c.height = Math.round(outW / S.aspect)
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'
    g.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, c.width, c.height)
    const url = withFocal(encode(c), focal[0], focal[1])
    onDone(url, `${c.width} × ${c.height} · ${imageInfo(url)}`)
  }

  // Preview of the crop at a given box size, shown with the focal point like the portal does.
  const Prev = ({ aspect, w, label, icon }: { aspect: number; w: number; label: string; icon: React.ReactNode }) => {
    if (!img || !crop) return null
    const h = w / aspect
    // the crop is drawn at "cover" size inside this box, positioned by the focal point
    const k = Math.max(w / crop.w, h / crop.h)
    const cw = crop.w * k, ch = crop.h * k
    const left = -(cw - w) * focal[0] / 100, top = -(ch - h) * focal[1] / 100
    return (
      <div>
        <p className="text-[11.5px] text-mute flex items-center gap-1 mb-1">{icon}{label}</p>
        <div className="relative overflow-hidden rounded-lg bg-cream border border-line" style={{ width: w, height: h }}>
          <div className="absolute" style={{ left, top, width: cw, height: ch, backgroundImage: `url("${src}")`, backgroundSize: `${img.width * k}px ${img.height * k}px`, backgroundPosition: `${-crop.x * k}px ${-crop.y * k}px` }} />
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_200px] gap-5">
      <div>
        <div ref={stage} className={cx('relative w-full overflow-hidden rounded-xl bg-[#1f2622] select-none touch-none', mode === 'move' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair')} style={{ height: box.h }}
          onPointerDown={e => {
            if (mode === 'focus') { const r = e.currentTarget.getBoundingClientRect(); setFocal([Math.round((e.clientX - r.left) / r.width * 100), Math.round((e.clientY - r.top) / r.height * 100)]); return }
            e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }
          }}
          onPointerMove={e => { const d = drag.current; if (d) setOff(clamp({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y })) }}
          onPointerUp={() => { drag.current = null }}>
          {img && <img src={src} alt="" draggable={false} className="absolute max-w-none pointer-events-none" style={{ left: off.x, top: off.y, width: img.width * s, height: img.height * s }} />}
          <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'linear-gradient(to right, transparent 33.2%, #fff6 33.3%, transparent 33.5%, transparent 66.5%, #fff6 66.6%, transparent 66.8%), linear-gradient(to bottom, transparent 33.2%, #fff6 33.3%, transparent 33.5%, transparent 66.5%, #fff6 66.6%, transparent 66.8%)' }} />
          <span className="absolute size-6 -ml-3 -mt-3 rounded-full border-2 border-white shadow-[0_0_0_2px_#0005] grid place-items-center pointer-events-none" style={{ left: focal[0] + '%', top: focal[1] + '%' }}><span className="size-1.5 rounded-full bg-white" /></span>
          {!img && <p className="absolute inset-0 grid place-items-center text-white/70 text-sm">Loading…</p>}
        </div>
        <div className="flex items-center gap-3 mt-3">
          <ZoomIn size={16} className="text-mute shrink-0" />
          <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={e => setZ(+e.target.value)} className="flex-1 accent-[#244D39]" aria-label="Zoom" />
          <div className="flex rounded-lg border border-line overflow-hidden text-[12.5px] font-medium shrink-0">
            <button type="button" onClick={() => setMode('move')} className={cx('h-8 px-3 cursor-pointer', mode === 'move' ? 'bg-forest text-white' : 'bg-white')}>Move</button>
            <button type="button" onClick={() => setMode('focus')} className={cx('h-8 px-3 inline-flex items-center gap-1 cursor-pointer', mode === 'focus' ? 'bg-forest text-white' : 'bg-white')}><Crosshair size={13} />Set focus</button>
          </div>
        </div>
        <p className="text-xs text-mute mt-2">{mode === 'move' ? 'Drag to frame the photo and zoom in if needed.' : 'Tap the most important spot. Smaller screens keep it in view.'}</p>
      </div>
      <div className="space-y-3">
        {step !== 'phone' && <Prev aspect={S.aspect} w={200} label="Desktop" icon={<Monitor size={12} />} />}
        {!dual && <Prev aspect={S.phone} w={S.phone < 1 ? 130 : 160} label="Phone" icon={<Smartphone size={12} />} />}
        {step === 'phone' && <Prev aspect={S.aspect} w={150} label="Phone" icon={<Smartphone size={12} />} />}
        {dual && step === 'desktop' && <p className="text-[11.5px] text-mute flex gap-1.5"><Smartphone size={13} className="shrink-0 mt-px" />Next, you frame the phone version.</p>}
        <div className="rounded-lg bg-cream border border-line p-2.5 text-[11.5px] text-ink/75 space-y-0.5">
          <p><b>{step === 'phone' ? 'Phone version' : step === 'desktop' ? 'Desktop version' : S.label}</b> · {step ? (step === 'phone' ? '4:5' : '16:9') : S.ratio}</p>
          <p>Saved at {outW} × {Math.round(outW / S.aspect)} as WebP</p>
          {soft && <p className="text-amber-800 flex gap-1 pt-0.5"><AlertTriangle size={12} className="shrink-0 mt-px" />Under 1200px wide after cropping. It may look soft on large screens.</p>}
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onCancel} className="flex-1 h-9 rounded-[9px] border border-line text-sm font-medium cursor-pointer hover:bg-cream">Cancel</button>
          <button type="button" onClick={save} disabled={!img} className="flex-1 h-9 rounded-[9px] bg-forest text-white text-sm font-semibold cursor-pointer disabled:opacity-50">{dual && step === 'desktop' ? 'Next' : 'Save'}</button>
        </div>
      </div>
    </div>
  )
}
