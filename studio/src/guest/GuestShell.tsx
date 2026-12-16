import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { Phone, ClipboardList, MessageCircle, MapPin } from 'lucide-react'
import { useStore } from '../store'
import type { Portal } from '../types'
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
      <span className={cx('absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center', waiting ? 'bg-[#d9603b] text-white' : 'bg-white text-[var(--g-brand)] ring-1 ring-black/10')}>{waiting || mine.length}</span>
    </button>
  )
}

/** Builder only: makes the header or footer selectable like a page component. */
function Pick({ id, label, children, abs }: { id: 'header' | 'footer'; label: string; children: ReactNode; abs?: boolean }) {
  const pick = usePick()
  if (!pick) return <>{children}</>
  const on = pick.selected === id
  return (
    <div data-block-id={id} className={cx('group/chr', abs ? 'absolute inset-x-0 top-0 z-10' : 'relative', id === 'header' && 'z-10 shrink-0')} onClickCapture={e => { e.preventDefault(); e.stopPropagation(); pick.onSelect(id) }}>
      {children}
      <div className={cx('pointer-events-none absolute inset-0 z-20 transition', on ? 'ring-2 ring-inset ring-[#2f6fe4]' : 'group-hover/chr:ring-1 group-hover/chr:ring-inset group-hover/chr:ring-[#2f6fe4]/60')} />
      <span className={cx('absolute right-2 z-20 h-6 px-2 rounded-md text-[11px] font-semibold bg-[#2f6fe4] text-white items-center pointer-events-none', id === 'header' ? '-bottom-3' : 'top-2', on ? 'inline-flex' : 'hidden group-hover/chr:inline-flex')}>{label} · every page</span>
    </div>
  )
}

export function Header({ overlay }: { overlay: boolean }) {
  const { portal, desktop, pageId, go, act, mode } = useGuest()
  const blk = portal.header, c = blk.content, show = c.show || {}
  const off = blk.vis.hidden || (mode === 'guest' && !shows(blk, portal))
  if (off && mode === 'guest') return null
  const h = headerOf(portal.theme, desktop)
  const nav = portal.pages.filter(p => p.inNav && !p.disabled)
  const light = overlay || h === 'solid'
  const round = cx('size-9 rounded-full grid place-items-center cursor-pointer shrink-0', light ? 'bg-white/15' : 'g-soft')
  const name = fill(c.title || '', portal).trim() || portal.name
  const minimal = h === 'minimal' && !overlay
  return (
    <Pick id="header" label="Header" abs={overlay}>
      <header style={designStyle(blk.design, !overlay)}
        className={cx('z-10 flex items-center gap-3 px-4 @2xl:px-10', off && 'opacity-35',
          overlay ? 'absolute inset-x-0 top-0 h-16 text-white bg-gradient-to-b from-black/40 to-transparent'
            : h === 'solid' ? 'relative h-14 g-bgbrand shrink-0' : 'relative h-14 bg-white/90 backdrop-blur border-b border-black/5 shrink-0',
          minimal && 'justify-center')}>
        {c.showLogo !== false && !minimal && <Logo size={30} light={light} />}
        {(show.name !== false || minimal) && <b className={cx('g-h text-[16px] truncate', minimal ? 'tracking-[.18em] uppercase text-[13px] font-semibold' : '')}>{name}</b>}
        {desktop && show.links !== false && (
          <nav className={cx('flex gap-1', !minimal && 'ml-auto')} aria-label="Portal pages">
            {nav.map(p => <button key={p.id} onClick={() => go(p.id)} className={cx('px-3 h-8 rounded-full text-[13px] font-medium cursor-pointer', p.id === pageId ? (light ? 'bg-white/20' : 'g-soft') : 'opacity-80 hover:opacity-100')}>{p.name}</button>)}
          </nav>
        )}
        <span className={cx('flex items-center gap-2', (!desktop || show.links === false) && !minimal && 'ml-auto', minimal && 'absolute right-4 top-1/2 -translate-y-1/2', desktop && show.links !== false && !minimal && 'ml-2')}>
          {show.requests !== false && <MineBtn light={light} />}
          {show.whatsapp && <button aria-label="WhatsApp us" onClick={() => act('whatsapp')} className={round}><MessageCircle size={16} /></button>}
          {show.call !== false && <button aria-label="Call reception" onClick={() => act('call')} className={round}><Phone size={16} /></button>}
        </span>
      </header>
    </Pick>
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
  const blk = portal.footer, c = blk.content, show = c.show || {}
  const off = blk.vis.hidden || (mode === 'guest' && !shows(blk, portal))
  if (off && mode === 'guest') return null
  const line = fill(c.title || '', portal).trim() || `${portal.name} · ${portal.location}`
  const links = show.links !== false ? (c.items || []).filter(i => i.title) : []
  const maps = `https://maps.google.com/?q=${encodeURIComponent(portal.name + ' ' + portal.location)}`
  const contact: [string, ReactNode, () => void][] = [
    ...(show.call !== false ? [['Call', <Phone size={14} />, () => act('call')] as [string, ReactNode, () => void]] : []),
    ...(show.whatsapp !== false ? [['WhatsApp', <MessageCircle size={14} />, () => act('whatsapp')] as [string, ReactNode, () => void]] : []),
    ...(show.directions !== false ? [['Directions', <MapPin size={14} />, () => { if (mode === 'guest') window.open(maps, '_blank', 'noopener') }] as [string, ReactNode, () => void]] : []),
  ]
  const credit = show.credit !== false && <p className="text-[11px] opacity-60 mt-4">Guest portal by Mehmaaan</p>
  const L = layoutOf(blk, desktop)
  return (
    <Pick id="footer" label="Footer">
      <footer style={designStyle(blk.design)} className={cx('px-4 @2xl:px-10 pt-7 pb-8 text-[13px] border-t border-black/5', off && 'opacity-35', L !== 2 && 'text-center')}>
        {L === 2 ? (
          <div className="text-left">
            <div className="grid grid-cols-2 gap-5 @2xl:gap-12">
              <div className="min-w-0"><div className="flex items-center gap-2.5"><Logo size={30} /><b className="g-h text-[15px] truncate">{portal.name}</b></div>
                <p className="g-mute mt-2 leading-relaxed">{line}</p>{c.description && <p className="g-mute mt-1 leading-relaxed">{fill(c.description, portal)}</p>}</div>
              <div className="min-w-0">{links.length > 0 && <><p className="font-semibold mb-2">Quick links</p><ul className="space-y-1.5">{links.map(i => <li key={i.id}><button onClick={() => act(i.link)} className="g-mute hover:underline cursor-pointer text-left">{i.title}</button></li>)}</ul></>}</div>
            </div>
            {contact.length > 0 && <div className="flex gap-2 mt-5">{contact.map(([l, ic, f]) => <button key={l} onClick={f} className="g-btn sm ghost flex-1 @2xl:flex-none @2xl:min-w-[140px]">{ic}{l}</button>)}</div>}
            {credit}
          </div>
        ) : <>
          <b className="g-h text-[15px] block">{line}</b>
          {c.description && <p className="g-mute mt-1 leading-relaxed max-w-[44ch] mx-auto">{fill(c.description, portal)}</p>}
          {contact.length > 0 && (L === 1
            ? <div className="flex gap-2 mt-4 justify-center">{contact.map(([l, ic, f]) => <button key={l} onClick={f} className="g-btn sm ghost flex-1 max-w-[150px]">{ic}{l}</button>)}</div>
            : <div className="flex gap-4 mt-3 justify-center font-semibold g-brand">{contact.map(([l, ic, f]) => <button key={l} onClick={f} className="inline-flex items-center gap-1.5 cursor-pointer">{ic}{l}</button>)}</div>)}
          {links.length > 0 && <div className={cx('flex flex-wrap justify-center mt-4', L === 1 ? 'gap-1.5' : 'gap-x-4 gap-y-1 g-mute')}>{links.map(i => <button key={i.id} onClick={() => act(i.link)} className={cx('cursor-pointer', L === 1 ? 'g-chip h-8 px-3 bg-white border border-black/10' : 'hover:underline')}>{i.title}</button>)}</div>}
          {credit}
        </>}
      </footer>
    </Pick>
  )
}

function Body({ children, overlayRef }: { children: ReactNode; overlayRef: React.RefObject<HTMLDivElement | null> }) {
  const { pageId } = useGuest()
  useEffect(() => { overlayRef.current?.scrollTo({ top: 0 }) }, [pageId, overlayRef])
  return <div ref={overlayRef} className="flex-1 overflow-y-auto overflow-x-hidden scroll-thin relative">{children}<Footer /></div>
}

/** The guest-facing portal frame. Pass the page body as children (guest view or builder view). */
export function GuestShell({ portal, pageId, go, mode, desktop, children, pick = null }: { portal: Portal; pageId: string; go: (id: string) => void; mode: 'builder' | 'guest'; desktop: boolean; children: ReactNode; pick?: { selected: string | null; onSelect: (id: string) => void } | null }) {
  const scroll = useRef<HTMLDivElement>(null)
  const found = portal.pages.find(p => p.id === pageId)
  const page = found && !(found.disabled && mode === 'guest') ? found : portal.pages[0]
  const first = page.blocks.find(b => mode === 'builder' ? !b.vis.hidden : shows(b, portal))
  const overlay = headerOf(portal.theme, desktop) === 'transparent' && !portal.header.vis.hidden && first?.type === 'hero' && layoutOf(first, desktop) === 0
  return (
    <GuestProvider portal={portal} mode={mode} desktop={desktop} pageId={page.id} go={go}>
      <PickCtx.Provider value={pick}>
      <div className="g-root relative h-full flex flex-col overflow-hidden" style={themeVars(portal.theme)}>
        <Header overlay={overlay} />
        <Body overlayRef={scroll}>{children}</Body>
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
