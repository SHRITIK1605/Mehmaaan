import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { DEF } from '../data/registry'
import type { Block, BuffetSession, FoodItem, Item, Portal, Theme } from '../types'
import { iconFor } from '../data/icons'
import { cx } from '../lib'
import { useStore } from '../store'
import { focalOf } from '../ui/ImageCropper'

export type Sheet =
  | { kind: 'request'; item: Item; block: Block }
  | { kind: 'info'; item: Item; list?: Item[] }
  | { kind: 'buffet'; session: BuffetSession }
  | { kind: 'food'; item: FoodItem }
  | { kind: 'cart' }
  | { kind: 'dining'; view: 'buffet' | 'menu'; block: Block }
  | { kind: 'upgrades'; block: Block }
  | { kind: 'more' }
  | { kind: 'mine' }
  | { kind: 'route'; item: Item; block: Block }
  | { kind: 'trip'; block: Block }
  | { kind: 'rental'; item: Item; block: Block }
  | { kind: 'partner'; item: Item; block: Block; list?: Item[]; locked?: boolean }
  | { kind: 'photos'; list: Item[]; index: number }
  | { kind: 'contact'; via: 'call' | 'whatsapp' }
  | { kind: 'pay' }
  | { kind: 'stay'; block: Block; property?: string }

export interface CartLine { key: string; item: FoodItem; addOns: string[]; qty: number }

interface Api {
  portal: Portal
  mode: 'builder' | 'guest'
  desktop: boolean
  pageId: string
  go: (pageId: string) => void
  sheet: Sheet | null
  open: (s: Sheet | null) => void
  cart: CartLine[]
  setCart: (fn: (c: CartLine[]) => CartLine[]) => void
  /** Run a CTA or item link. */
  act: (link: string | undefined, block?: Block, item?: Item) => void
}
const Ctx = createContext<Api>(null!)
export const useGuest = () => useContext(Ctx)

export function GuestProvider({ portal, mode, desktop, pageId, go, children }: { portal: Portal; mode: Api['mode']; desktop: boolean; pageId: string; go: (id: string) => void; children: ReactNode }) {
  const [sheet, open] = useState<Sheet | null>(null)
  const [cart, setCartState] = useState<CartLine[]>([])
  const act: Api['act'] = (link, block, item) => {
    if (!link || link === 'none') return
    if (link.startsWith('page:')) { const id = link.slice(5); const pg = portal.pages.find(p => p.id === id); if (pg && !(pg.disabled && mode === 'guest')) { open(null); go(id) } return }
    if (link === 'request' && block) open({ kind: 'request', block, item: item || { id: block.id, title: block.content.title || '', desc: block.content.description, image: block.content.image } })
    if (link === 'call' || link === 'whatsapp') open({ kind: 'contact', via: link })
  }
  return <Ctx.Provider value={{ portal, mode, desktop, pageId, go, sheet, open, cart, setCart: fn => setCartState(fn), act }}>{children}</Ctx.Provider>
}

/** Sheets that only show information; everything else books, orders or requests. */
const INFO_SHEETS: Sheet['kind'][] = ['info', 'mine', 'cart', 'more', 'partner', 'photos', 'contact', 'pay']

/** Applies a component's button setting: on, disabled (greyed with a note) or hidden (information only). */
export function BlockGate({ block, children }: { block: Block; children: ReactNode }) {
  const api = useGuest()
  const st = DEF[block.type]?.btn ? block.content.btn || 'on' : 'on'
  if (st === 'on') return <>{children}</>
  const value: Api = { ...api, open: s => { if (!s || INFO_SHEETS.includes(s.kind)) api.open(s) }, act: () => {}, setCart: () => {} }
  return (
    <div className={st === 'off' ? 'g-btns-off' : 'g-btns-hidden'}>
      {st === 'off' && <div className="flex items-center gap-2 px-4 @2xl:px-10 pt-3 -mb-1 text-[12.5px] font-medium g-mute"><Lock size={13} />{block.content.btnNote?.trim() || 'Bookings are paused for now'}</div>}
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    </div>
  )
}

/** Colours a host sets on one component: text applies to everything (headings, subtitles, body); heading and subtext can override. */
export function designStyle(d: Block['design'], withBg = true): CSSProperties {
  const v: Record<string, string> = {}
  if (withBg && d.bg) v.background = d.bg
  if (d.text) { v.color = d.text; v['--g-sub'] = `color-mix(in srgb, ${d.text} 72%, transparent)` }
  if (d.sub) v['--g-sub'] = d.sub
  if (d.head) v['--g-head'] = d.head
  if (d.icon) v['--g-icon'] = d.icon
  return v as CSSProperties
}

const FONTS: Record<Theme['font'], [string, number]> = {
  classic: ['"Playfair Display", Georgia, serif', 600],
  warm: ['Lora, Georgia, serif', 600],
  modern: ['Inter, sans-serif', 650],
  clean: ['"DM Sans", Inter, sans-serif', 700],
}
export const FONT_LABEL: Record<Theme['font'], string> = { classic: 'Classic · Playfair Display', warm: 'Warm · Lora', modern: 'Modern · Inter', clean: 'Clean · DM Sans' }

export function themeVars(t: Theme): CSSProperties {
  const [f, w] = FONTS[t.font]
  return {
    ['--g-brand' as string]: t.brand, ['--g-sec' as string]: t.secondary, ['--g-bg' as string]: t.bg,
    ['--g-r' as string]: t.radius + 'px', ['--g-br' as string]: t.button === 'pill' ? '999px' : t.button === 'square' ? '4px' : Math.max(8, t.radius * 0.75) + 'px',
    ['--g-hfont' as string]: f, ['--g-hw' as string]: w,
    ...(t.iconColor ? { ['--g-icon' as string]: t.iconColor } : {}),
  }
}

/** Photo with a calm illustrated fallback when the image can't load (offline, blocked host). */
export function Photo({ src: desk, phone, alt = '', className, icon, children, contain }: { src?: string; phone?: string; alt?: string; className?: string; icon?: string; children?: ReactNode; contain?: boolean }) {
  const g = useContext(Ctx)
  const src = phone && g && !g.desktop ? phone : desk // the hero's own phone crop
  const [badSrc, setBad] = useState<string | undefined>()
  const bad = badSrc === src // a new src gets a fresh try
  const [loadedSrc, setLoaded] = useState<string | undefined>()
  const loading = !!src && !bad && loadedSrc !== src
  const imgRef = useRef<HTMLImageElement>(null)
  // Cached images may be complete before React attaches onLoad.
  useEffect(() => { const el = imgRef.current; if (el && el.complete && el.naturalWidth) setLoaded(src) }, [src])
  const Icon = iconFor(icon)
  return (
    <div className={cx('g-photo relative overflow-hidden bg-[color-mix(in_srgb,var(--g-sec,#91A88F)_35%,white)]', className)}>
      {loading && <div className="skel absolute inset-0" aria-hidden="true" />}
      {src && !bad
        ? <img ref={imgRef} src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setLoaded(src)} onError={() => setBad(src)} className={cx('img-in absolute inset-0 size-full', loading && 'loading', contain ? 'object-contain' : 'object-cover')} style={!contain && focalOf(src) ? { objectPosition: focalOf(src)!.join('% ') + '%' } : undefined} />
        : (
          <div className="g-ph absolute inset-0" style={{ background: 'linear-gradient(160deg, color-mix(in srgb, var(--g-sec,#91A88F) 55%, white) 0%, color-mix(in srgb, var(--g-brand,#244D39) 70%, var(--g-sec,#91A88F)) 100%)' }}>
            <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full opacity-40" aria-hidden="true">
              <path d="M0 95 L40 60 L70 80 L110 40 L150 75 L175 58 L200 72 L200 120 L0 120Z" fill="#fff" fillOpacity=".35" />
              <path d="M0 105 L50 82 L95 98 L140 76 L200 95 L200 120 L0 120Z" fill="#fff" fillOpacity=".45" />
              <circle cx="158" cy="28" r="10" fill="#fff" fillOpacity=".6" />
            </svg>
            <Icon className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 text-white/85" size={26} strokeWidth={1.6} />
          </div>
        )}
      {children}
    </div>
  )
}

export function VegMark({ veg }: { veg: boolean }) {
  return <span title={veg ? 'Vegetarian' : 'Non-vegetarian'} className={cx('inline-grid place-items-center size-3.5 border-[1.5px] rounded-[3px] shrink-0', veg ? 'border-green-700' : 'border-red-700')}><span className={cx('size-1.5 rounded-full', veg ? 'bg-green-700' : 'bg-red-700')} /></span>
}

export const logoInitials = (name: string) => name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
export function Logo({ size = 40, light }: { size?: number; light?: boolean }) {
  const { portal } = useGuest()
  const { state } = useStore()
  const brand = state.brand?.trim() || portal.name
  // Uploaded logos keep their own shape: square ones stay square, wide ones get wider (up to 4:1).
  // On dark bars a white chip keeps dark or transparent logos readable.
  if (portal.theme.logo) return (
    <span className={cx('inline-flex items-center shrink-0', light && 'bg-white rounded-md px-1.5 py-1')}>
      <img src={portal.theme.logo} alt={brand} style={{ height: light ? size - 8 : size, maxWidth: size * 4 }} className="w-auto object-contain" />
    </span>
  )
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.36, borderRadius: Math.round(size * 0.22) }} className={cx('g-h grid place-items-center shrink-0', light ? 'bg-white/20 text-white ring-1 ring-white/40 backdrop-blur' : 'g-bgbrand')}>
      {logoInitials(brand)}
    </span>
  )
}
