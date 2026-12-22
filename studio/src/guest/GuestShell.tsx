import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { Phone, ClipboardList, MapPin, ChevronRight } from 'lucide-react'
import { SOCIAL, WA_GREEN, WhatsAppIcon } from './brand-icons'
import { useStore } from '../store'
import type { Block, Portal } from '../types'
import { cx, fill, headerOf, layoutOf, shows } from '../lib'
import { iconFor } from '../data/icons'
import { GuestProvider, Logo, designStyle, themeVars, useGuest } from './context'
import { BlockView } from './sections'
import { CartBar, SheetHost } from './sheets'

const PickCtx = createContext<{ selected: string | null; onSelect: (id: string) => void } | null>(null)
const usePick = () => useContext(PickCtx)

export function useMine() {
  const { state } = useStore()
  const { portal } = useGuest()
  return state.requests.filter(r => r.portalId === portal.id && r.guest === portal.booking.fullName)
}

function MineBtn({ light }: { light: boolean }) {
  const { open } = useGuest()
  const mine = useMine()
  const waiting = mine.filter(r => r.status === 'Quoted').length
  if (!mine.length) return null
  return (
    <button aria-label={`My requests, ${mine.length}`} onClick={() => open({ kind: 'mine' })} className={cx('relative size-9 rounded-full grid place-items-center cursor-pointer shrink-0', light ? 'bg-white/15' : 'g-soft')}>
      <ClipboardList size={16} />
      <span className={cx('badge-pop absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center', waiting ? 'bg-[#d9603b] text-white' : 'bg-white text-[var(--g-brand)] ring-1 ring-black/10')} key={waiting || mine.length} >{waiting || mine.length}</span>
    </button>
  )
}

/** Builder only: makes the header or footer selectable like a page component. */
function Pick({ id, children, abs }: { id: 'header' | 'footer'; label: string; children: ReactNode; abs?: boolean }) {
  const pick = usePick()
  if (!pick) return <>{children}</>
  const on = pick.selected === id
  return (
    <div data-block-id={id} className={cx('group/chr', abs ? 'absolute inset-x-0 top-0 z-10' : 'relative', id === 'header' && 'z-10 shrink-0')} onClickCapture={e => { e.preventDefault(); e.stopPropagation(); pick.onSelect(id) }}>
      {children}
      <div className={cx('pointer-events-none absolute inset-0 z-20 transition', on ? 'ring-2 ring-inset ring-[#2f6fe4]' : 'group-hover/chr:ring-1 group-hover/chr:ring-inset group-hover/chr:ring-[#2f6fe4]/60')} />
    </div>
  )
}

/** The host's brand (portals are named after it). Falls back to the portal label, then the property. */
export function useBrand() {
  const { state } = useStore()
  const { portal } = useGuest()
  return state.brand?.trim() || (portal.label || '').split('·')[0].trim() || portal.name
}

/** Logo, name or both, as the host chose in the header settings. */
export function headerMode(c: Block['content']): 'logo' | 'name' | 'both' {
  return c.brandMode || (c.showLogo === false ? 'name' : c.show?.name === false ? 'logo' : 'both')
}

export function WaButton({ size = 36, onClick }: { size?: number; onClick: () => void }) {
  return <button aria-label="WhatsApp us" onClick={onClick} style={{ width: size, height: size, background: WA_GREEN }} className="rounded-full grid place-items-center text-white cursor-pointer shrink-0 shadow-sm"><WhatsAppIcon size={Math.round(size * 0.5)} /></button>
}

export function Header({ overlay }: { overlay: boolean }) {
  const { portal, desktop, pageId, go, act, mode } = useGuest()
  const brand = useBrand()
  const blk = portal.header, c = blk.content, show = c.show || {}
  const off = blk.vis.hidden || (mode === 'guest' && !shows(blk, portal))
  if (off && mode === 'guest') return null
  const h = headerOf(portal.theme, desktop)
  const nav = portal.pages.filter(p => p.inNav && !p.disabled)
  const light = overlay || h === 'solid'
  const round = cx('size-9 rounded-full grid place-items-center cursor-pointer shrink-0', light ? 'bg-white/15' : 'g-soft')
  const name = fill(c.title || '', portal).trim() || brand
  const minimal = h === 'minimal' && !overlay
  const bm = headerMode(c), center = c.align === 'center'
  const id = (
    <span className={cx('flex items-center gap-2.5 min-w-0', center && 'justify-center')}>
      {bm !== 'name' && <Logo size={bm === 'logo' ? 36 : 30} light={light} />}
      {bm !== 'logo' && <b className={cx('g-h truncate', minimal ? 'tracking-[.18em] uppercase text-[13px] font-semibold' : 'text-[16px]')}>{name}</b>}
    </span>
  )
  const links = desktop && show.links !== false && nav.length > 0 && (
    <nav className="flex gap-1 min-w-0" aria-label="Portal pages">
      {nav.map(p => <button key={p.id} onClick={() => go(p.id)} className={cx('px-3 h-8 rounded-full text-[13px] font-medium cursor-pointer whitespace-nowrap', p.id === pageId ? (light ? 'bg-white/20' : 'g-soft') : 'opacity-80 hover:opacity-100')}>{p.name}</button>)}
    </nav>
  )
  const btns = (
    <span className="flex items-center gap-2 justify-end">
      {show.requests !== false && <MineBtn light={light} />}
      {show.call !== false && <button aria-label="Call reception" onClick={() => act('call')} className={round}><Phone size={16} /></button>}
    </span>
  )
  return (
    <Pick id="header" label="Header" abs={overlay}>
      <header style={designStyle(blk.design, !overlay)}
        className={cx('z-10 px-4 @2xl:px-10', off && 'opacity-35', center ? 'grid grid-cols-[1fr_auto_1fr] items-center gap-3' : 'flex items-center gap-3',
          overlay ? 'absolute inset-x-0 top-0 h-16 text-white bg-gradient-to-b from-black/40 to-transparent'
            : h === 'solid' ? 'relative h-14 g-bgbrand shrink-0' : cx('relative h-14 bg-white/95 backdrop-blur shrink-0', !minimal && 'border-b border-black/5'))}>
        {center ? <><span className="min-w-0 flex">{links}</span>{id}{btns}</> : <>{id}<span className="flex-1" />{links}{btns}</>}
      </header>
    </Pick>
  )
}

/** WhatsApp reception: a floating button at the bottom right of every page (switched on in Header settings). */
function WaFloat() {
  const { portal, act, mode, desktop } = useGuest()
  const h = portal.header
  if (!h.content.show?.whatsapp || (mode === 'guest' && h.vis.hidden)) return null
  return (
    <button aria-label="WhatsApp us" onClick={() => act('whatsapp')} style={{ background: WA_GREEN }}
      className={cx('absolute z-20 rounded-full grid place-items-center text-white shadow-[0_8px_24px_-6px_rgba(0,0,0,.35)] cursor-pointer hover:scale-105 transition', desktop ? 'right-6 bottom-6 size-14' : 'right-4 bottom-4 size-[52px]')}>
      <WhatsAppIcon size={desktop ? 28 : 26} />
    </button>
  )
}

function TabBar() {
  const { portal, pageId, go, open, desktop } = useGuest()
  if (desktop) return null
  const nav = portal.pages.filter(p => p.inNav && !p.disabled).slice(0, 5)
  if (nav.length < 2) return null
  const shown = nav
  return (
    <nav aria-label="Portal pages" className="shrink-0 bg-white border-t border-black/5 grid px-1 pb-1" style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0,1fr))` }}>
      {shown.map(p => { const I = iconFor(p.icon), on = p.id === pageId; return (
        <button key={p.id} onClick={() => go(p.id)} aria-current={on ? 'page' : undefined} className={cx('flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[10.5px] font-medium cursor-pointer', on ? 'g-brand' : 'text-black/45')}>
          <I size={20} strokeWidth={on ? 2.2 : 1.8} /><span className="truncate max-w-full px-0.5">{p.name}</span>
        </button>) })}
    </nav>
  )
}

export function Footer() {
  const { portal, act, mode, desktop } = useGuest()
  const brand = useBrand()
  const blk = portal.footer, c = blk.content, show = c.show || {}
  const off = blk.vis.hidden || (mode === 'guest' && !shows(blk, portal))
  if (off && mode === 'guest') return null
  const line = fill(c.title || '', portal).trim() || `${portal.name} · ${portal.location}`
  const links = show.links !== false ? (c.items || []).filter(i => i.title) : []
  const maps = `https://maps.google.com/?q=${encodeURIComponent(portal.name + ' ' + portal.location)}`
  const L = layoutOf(blk, desktop)
  const social = SOCIAL.filter(([k]) => c.social?.[k]?.trim())
  const named = !!show.socialNames
  const openUrl = (u: string) => { if (mode === 'guest') window.open(/^https?:/.test(u) ? u : 'https://' + u, '_blank', 'noopener') }
  const socials = social.length > 0 && (
    <div className={cx('flex flex-wrap gap-2', L === 1 && 'justify-center')}>
      {social.map(([k, l, I]) => (
        <button key={k} onClick={() => openUrl(c.social![k])} aria-label={l} title={l} className={cx('h-9 rounded-full bg-white border border-black/10 inline-flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-[#1f2622] hover:border-[var(--g-brand)] cursor-pointer', named ? 'px-3' : 'w-9')}>
          {I({ size: 16, className: 'g-brand' })}{named && l}
        </button>))}
    </div>
  )
  const btn = 'g-btn sm w-full'
  const contact = [
    show.call !== false && <button key="c" onClick={() => act('call')} className={btn}><Phone size={14} />Call us</button>,
    show.whatsapp !== false && <button key="w" onClick={() => act('whatsapp')} className={btn} style={{ background: WA_GREEN }}><WhatsAppIcon size={15} />WhatsApp</button>,
    show.directions !== false && <button key="d" onClick={() => openUrl(maps)} className={cx(btn, '!bg-white !text-[#1f2622] border border-black/15')}><MapPin size={14} className="g-brand" />Directions</button>,
  ].filter(Boolean)
  const credit = (
    <div className={cx('mt-7 pt-4 border-t border-black/10 flex items-center gap-3 text-[11.5px] g-mute', L === 1 ? 'flex-col gap-1.5' : 'justify-between')}>
      <span>© {new Date().getFullYear()} {brand}</span>
      <span className="inline-flex items-center gap-1.5">Powered by <b className="font-bold text-[#1f2622] tracking-tight inline-flex items-center gap-1"><svg className="size-4 shrink-0" viewBox="0 0 100 100" role="img" aria-label="म"><path d="M3 88V50a47 47 0 0 1 94 0v38a9 9 0 0 1-9 9H12a9 9 0 0 1-9-9z" fill="none" stroke="currentColor" strokeWidth="6" /><path d="M62.88 40.07V73H56.89V58.34H44.06V60.23Q44.06 62.37 43.11 63.35Q42.17 64.32 40.76 64.32Q39.48 64.32 38.1 63.53Q36.73 62.74 35.54 61.48Q34.35 60.23 33.61 58.8Q32.88 57.36 32.88 56.14Q32.88 54.98 33.74 54.12Q34.59 53.27 36.85 53.27H38.07V40.07H30.62V35H68.99V40.07ZM56.89 40.07H44.06V53.27H56.89Z" fill="currentColor" /></svg>mehmaaan</b></span>
    </div>
  )
  const brandBlock = (
    <div className={cx('min-w-0', L === 1 && 'flex flex-col items-center')}>
      <div className="flex items-center gap-2.5"><Logo size={32} /><b className="g-h text-[16px] truncate">{brand}</b></div>
      <p className="g-mute mt-2.5 leading-relaxed text-[12.5px]">{line}</p>
      {c.description && <p className={cx('g-mute mt-1 leading-relaxed text-[12.5px]', L === 1 && 'max-w-[44ch]')}>{fill(c.description, portal)}</p>}
    </div>
  )
  return (
    <Pick id="footer" label="Footer">
      <footer style={designStyle(blk.design)} className={cx('px-5 @2xl:px-10 pt-8 pb-5 text-[13px] border-t border-black/5', off && 'opacity-35', L === 1 && 'text-center')}>
        {L === 0 && (
          <div className="grid grid-cols-2 @2xl:grid-cols-[1.6fr_1fr_1fr] gap-x-5 gap-y-6 @2xl:gap-12">
            <div className="min-w-0 space-y-4">{brandBlock}{socials}</div>
            {links.length > 0 && <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider g-mute mb-2.5">Quick links</p><ul className="space-y-2">{links.map(i => <li key={i.id}><button onClick={() => act(i.link)} className="text-left font-medium hover:underline cursor-pointer inline-flex items-center gap-1">{i.title}<ChevronRight size={13} className="opacity-40" /></button></li>)}</ul></div>}
            {contact.length > 0 && <div className={cx('min-w-0', links.length > 0 && 'col-span-2 @2xl:col-span-1')}><p className="text-[11px] font-semibold uppercase tracking-wider g-mute mb-2.5">Contact</p><div className={cx('grid gap-2', links.length > 0 ? 'grid-cols-3 @2xl:grid-cols-1' : 'grid-cols-1')}>{contact}</div></div>}
          </div>
        )}
        {L === 1 && <>
          {brandBlock}
          {contact.length > 0 && <div className="grid grid-cols-3 gap-2 mt-5 max-w-md mx-auto">{contact}</div>}
          {socials && <div className="mt-4">{socials}</div>}
          {links.length > 0 && <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-4 font-medium">{links.map(i => <button key={i.id} onClick={() => act(i.link)} className="hover:underline cursor-pointer">{i.title}</button>)}</div>}
        </>}
        {L === 2 && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1"><Logo size={30} /><div className="min-w-0"><b className="g-h text-[15px] block truncate">{brand}</b><span className="g-mute text-[12px] block truncate">{line}</span></div></div>
            <div className="flex items-center gap-2">
              {show.call !== false && <button aria-label="Call us" onClick={() => act('call')} className="size-9 rounded-full g-bgbrand grid place-items-center cursor-pointer"><Phone size={15} /></button>}
              {show.whatsapp !== false && <WaButton onClick={() => act('whatsapp')} />}
              {show.directions !== false && <button aria-label="Directions" onClick={() => openUrl(maps)} className="size-9 rounded-full bg-white border border-black/15 grid place-items-center cursor-pointer"><MapPin size={15} className="g-brand" /></button>}
            </div>
            {socials && <div className="w-full">{socials}</div>}
          </div>
        )}
        {credit}
      </footer>
    </Pick>
  )
}

function Body({ children, overlayRef, top }: { children: ReactNode; overlayRef: React.RefObject<HTMLDivElement | null>; top?: ReactNode }) {
  const { pageId } = useGuest()
  useEffect(() => { overlayRef.current?.scrollTo({ top: 0 }) }, [pageId, overlayRef])
  return <div ref={overlayRef} className="flex-1 overflow-y-auto overflow-x-hidden scroll-thin relative">{top}{children}<Footer /></div>
}

/** The guest-facing portal frame. Pass the page body as children (guest view or builder view). */
export function GuestShell({ portal, pageId, go, mode, desktop, children, pick = null }: { portal: Portal; pageId: string; go: (id: string) => void; mode: 'builder' | 'guest'; desktop: boolean; children: ReactNode; pick?: { selected: string | null; onSelect: (id: string) => void } | null }) {
  const scroll = useRef<HTMLDivElement>(null)
  const found = portal.pages.find(p => p.id === pageId)
  const page = found && !(found.disabled && mode === 'guest') ? found : portal.pages[0]
  const first = page.blocks.find(b => mode === 'builder' ? !b.vis.hidden : shows(b, portal))
  const sticky = portal.header.content.sticky !== false
  const overlay = headerOf(portal.theme, desktop) === 'transparent' && !portal.header.vis.hidden && first?.type === 'hero' && layoutOf(first, desktop) === 0
  return (
    <GuestProvider portal={portal} mode={mode} desktop={desktop} pageId={page.id} go={go}>
      <PickCtx.Provider value={pick}>
      <div className="g-root relative h-full flex flex-col overflow-hidden" style={themeVars(portal.theme)}>
        {sticky && <Header overlay={overlay} />}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <Body overlayRef={scroll} top={!sticky && <Header overlay={overlay} />}>{children}</Body>
          <WaFloat />
        </div>
        <CartBar />
        <TabBar />
        <SheetHost />
      </div>
      </PickCtx.Provider>
    </GuestProvider>
  )
}

export function GuestPage({ portal, pageId }: { portal: Portal; pageId: string }) {
  const page = portal.pages.find(p => p.id === pageId) || portal.pages[0]
  const list = page.blocks.filter(b => shows(b, portal))
  if (!list.length) return <div className="p-10 text-center text-sm g-mute">Nothing to show on this page yet.</div>
  return <>{list.map(b => <BlockView key={b.id} block={b} />)}</>
}
