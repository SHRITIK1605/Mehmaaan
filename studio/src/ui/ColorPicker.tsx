import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Pipette, Plus, X } from 'lucide-react'
import { cx } from '../lib'
import { useStore } from '../store'
import type { Portal } from '../types'

/** Colours that are actually on the portal: the theme, the base text and card colours, and every colour set on a component. */
export function portalColors(p: Portal): string[] {
  const t = p.theme, out = [t.brand, t.secondary, t.bg, t.iconColor || '', '#FFFFFF', '#1F2622']
  for (const b of [p.header, p.footer, ...p.pages.flatMap(pg => pg.blocks)]) { const d = b?.design; if (d) out.push(d.bg, d.text, d.icon || '', d.head || '', d.sub || '') }
  return [...new Set(out.map(c => norm(c || '')).filter(Boolean))].slice(0, 18)
}

/* ---------- saved colours: shared by every colour field in the Studio ---------- */
const KEY = 'mehmaaan-studio-colors'
let saved: string[] = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } })()
const subs = new Set<() => void>()
const setSaved = (v: string[]) => { saved = v; try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* blocked */ } subs.forEach(f => f()) }
export function useSavedColors() {
  const list = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => saved)
  return {
    list,
    add: (c: string) => { const h = norm(c); if (h && !saved.includes(h)) setSaved([...saved, h].slice(-24)) },
    remove: (c: string) => setSaved(saved.filter(x => x !== c)),
  }
}

/* ---------- colour maths ---------- */
export const norm = (v: string) => {
  let h = v.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{3}$/.test(h)) h = h.split('').map(c => c + c).join('')
  return /^[0-9a-f]{6}$/.test(h) ? '#' + h : ''
}
function hexToHsv(hex: string): [number, number, number] {
  const n = parseInt((norm(hex) || '#244d39').slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b)
  let h = 0
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, max ? d / max : 0, max]
}
function hsvToHex(h: number, s: number, v: number) {
  const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255) }
  return '#' + [f(5), f(3), f(1)].map(x => x.toString(16).padStart(2, '0')).join('')
}

function Swatch({ c, on, onPick, onRemove }: { c: string; on: boolean; onPick: () => void; onRemove?: () => void }) {
  return (
    <span className="relative group">
      <button type="button" onClick={onPick} title={c.toUpperCase()} aria-label={'Use ' + c} className={cx('size-6 rounded-md border border-black/10 cursor-pointer block', on && 'ring-2 ring-offset-1 ring-forest')} style={{ background: c }} />
      {onRemove && <button type="button" onClick={onRemove} aria-label={'Remove saved ' + c} className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-white border border-line text-mute hidden group-hover:grid place-items-center cursor-pointer"><X size={9} /></button>}
    </span>
  )
}

/** Figma-style picker: colour area, hue slider, hex input, eyedropper, theme colours and saved colours. */
export function ColorPicker({ value, onChange, onClose, anchor }: { value: string; onChange: (v: string) => void; onClose: () => void; anchor: RefObject<HTMLElement | null> }) {
  const store = useStore() as ReturnType<typeof useStore> | null
  const theme = store?.portal ? portalColors(store.portal) : []
  // Drawn above everything at the swatch's position, so narrow side panels never clip it.
  const [pos, setPos] = useState({ left: 0, top: 0 })
  useLayoutEffect(() => {
    const place = () => { const r = anchor.current?.getBoundingClientRect(); if (!r) return; const h = box.current?.offsetHeight || 380; setPos({ left: Math.max(8, Math.min(r.left, innerWidth - 240)), top: r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - 6 - h) : r.bottom + 6 }) }
    place(); addEventListener('resize', place); addEventListener('scroll', place, true)
    return () => { removeEventListener('resize', place); removeEventListener('scroll', place, true) }
  }, [anchor])
  const [hsv, setHsv] = useState(() => hexToHsv(value || '#244d39'))
  const [hex, setHex] = useState((norm(value) || '').toUpperCase())
  const area = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const { list, add, remove } = useSavedColors()
  // follow outside changes (swatch clicks, typing in the field)
  useEffect(() => { const n = norm(value); if (n && n !== hsvToHex(...hsv)) { setHsv(hexToHsv(n)); setHex(n.toUpperCase()) } }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node) && !anchor.current?.contains(e.target as Node)) onClose() }
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    setTimeout(() => document.addEventListener('mousedown', h)); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [onClose, anchor])
  const commit = (h: number, s: number, v: number) => { setHsv([h, s, v]); const x = hsvToHex(h, s, v); setHex(x.toUpperCase()); onChange(x) }
  const fromPoint = (e: React.PointerEvent) => {
    const r = area.current!.getBoundingClientRect()
    commit(hsv[0], Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)))
  }
  const cur = norm(value)
  const dropper = typeof window !== 'undefined' && 'EyeDropper' in window
  const pickScreen = async () => { try { const r = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open(); const n = norm(r.sRGBHex); if (n) { onChange(n); setHsv(hexToHsv(n)); setHex(n.toUpperCase()) } } catch { /* cancelled */ } }
  const uniqTheme = theme
  return createPortal(
    <div ref={box} style={{ left: pos.left, top: pos.top }} className="fixed z-[70] w-[232px] rounded-xl bg-white border border-line shadow-xl p-3 space-y-3 anim-pop" onClick={e => e.stopPropagation()}>
      <div ref={area} className="relative h-[140px] rounded-lg cursor-crosshair touch-none" style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv[0]} 100% 50%))` }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); fromPoint(e) }} onPointerMove={e => { if (e.buttons) fromPoint(e) }}>
        <span className="absolute size-3.5 -ml-[7px] -mt-[7px] rounded-full border-2 border-white shadow-[0_0_0_1px_#0006] pointer-events-none" style={{ left: hsv[1] * 100 + '%', top: (1 - hsv[2]) * 100 + '%', background: hsvToHex(...hsv) }} />
      </div>
      <input type="range" min={0} max={359} value={Math.round(hsv[0])} onChange={e => commit(+e.target.value, hsv[1] || 0.6, hsv[2] || 0.6)} aria-label="Hue"
        className="w-full h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_0_1.5px_#0005]"
        style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }} />
      <div className="flex items-center gap-1.5">
        <span className="size-8 rounded-md border border-line shrink-0" style={{ background: cur || '#fff' }} />
        <div className="flex-1 flex items-center h-8 rounded-md border border-line px-2 focus-within:border-forest">
          <span className="text-mute text-[12px] mr-1.5">HEX</span>
          <input value={hex.replace(/^#/, '')} maxLength={7} onChange={e => { const t = e.target.value.toUpperCase(); setHex(t); const n = norm(t); if (n) { onChange(n); setHsv(hexToHsv(n)) } }} className="w-full min-w-0 font-mono text-[12.5px] outline-none uppercase" aria-label="Hex colour" />
        </div>
        {dropper && <button type="button" onClick={pickScreen} aria-label="Pick a colour from the screen" title="Pick from screen" className="size-8 grid place-items-center rounded-md border border-line text-mute hover:text-ink cursor-pointer"><Pipette size={14} /></button>}
      </div>
      {uniqTheme.length > 0 && <div><p className="text-[11px] font-semibold text-mute uppercase tracking-wide mb-1.5">In this portal</p><div className="flex flex-wrap gap-1.5">{uniqTheme.map(c => <Swatch key={c} c={c} on={cur === c} onPick={() => onChange(c)} />)}</div></div>}
      <div>
        <p className="text-[11px] font-semibold text-mute uppercase tracking-wide mb-1.5">Saved colours</p>
        <div className="flex flex-wrap gap-1.5">
          {list.map(c => <Swatch key={c} c={c} on={cur === c} onPick={() => onChange(c)} onRemove={() => remove(c)} />)}
          <button type="button" disabled={!cur || list.includes(cur)} onClick={() => add(cur)} aria-label="Save this colour" title={cur && list.includes(cur) ? 'Already saved' : 'Save this colour'} className="size-6 rounded-md border border-dashed border-black/25 grid place-items-center text-mute hover:text-forest hover:border-forest cursor-pointer disabled:opacity-35 disabled:cursor-default"><Plus size={13} /></button>
        </div>
        {!list.length && <p className="text-[11px] text-mute mt-1.5">Tap + to keep this colour for every colour field.</p>}
      </div>
    </div>, document.body)
}
