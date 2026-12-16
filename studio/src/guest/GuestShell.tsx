import { useEffect, useRef, type ReactNode } from 'react'
import { MoreHorizontal, Phone, ClipboardList } from 'lucide-react'
import { useStore } from '../store'
import type { Portal } from '../types'
import { cx, shows } from '../lib'
import { iconFor } from '../data/icons'
import { GuestProvider, Logo, themeVars, useGuest } from './context'
import { BlockView } from './sections'
import { CartBar, SheetHost } from './sheets'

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

function Header({ overlay }: { overlay: boolean }) {
  const { portal, desktop, pageId, go, act } = useGuest()
  const h = portal.theme.header
  const nav = portal.pages.filter(p => p.inNav)
  const light = overlay
  return (
    <header className={cx('z-10 flex items-center gap-3 px-4 @2xl:px-10',
      overlay ? 'absolute inset-x-0 top-0 h-16 text-white bg-gradient-to-b from-black/40 to-transparent'
        : h === 'solid' ? 'relative h-14 g-bgbrand shrink-0' : 'relative h-14 bg-white/90 backdrop-blur border-b border-black/5 shrink-0',
      h === 'minimal' && !overlay && 'justify-center')}>
      {h !== 'minimal' || overlay ? <Logo size={30} light={light || h === 'solid'} /> : null}
      <b className={cx('g-h text-[16px] truncate', h === 'minimal' && !overlay ? 'tracking-[.18em] uppercase text-[13px] font-semibold' : '')}>{portal.name}</b>
      {desktop && (
        <nav className="ml-auto flex gap-1" aria-label="Portal pages">
          {nav.map(p => <button key={p.id} onClick={() => go(p.id)} className={cx('px-3 h-8 rounded-full text-[13px] font-medium cursor-pointer', p.id === pageId ? (h === 'solid' || overlay ? 'bg-white/20' : 'g-soft') : 'opacity-80 hover:opacity-100')}>{p.name}</button>)}
        </nav>
      )}
      <span className={cx(!desktop && 'ml-auto', h === 'minimal' && !overlay && 'absolute right-4 top-1/2 -translate-y-1/2')}><MineBtn light={h === 'solid' || overlay} /></span>
      {!desktop && h !== 'minimal' && <button aria-label="Call reception" onClick={() => act('call')} className={cx('size-9 rounded-full grid place-items-center cursor-pointer', h === 'solid' || overlay ? 'bg-white/15' : 'g-soft')}><Phone size={16} /></button>}
    </header>
  )
}

function TabBar() {
  const { portal, pageId, go, open, desktop } = useGuest()
  if (desktop) return null
  const nav = portal.pages.filter(p => p.inNav)
  if (nav.length < 2) return null
  const shown = nav.length > 5 ? nav.slice(0, 4) : nav
  return (
    <nav aria-label="Portal pages" className="shrink-0 bg-white border-t border-black/5 grid px-1 pb-1" style={{ gridTemplateColumns: `repeat(${shown.length + (nav.length > 5 ? 1 : 0)}, minmax(0,1fr))` }}>
      {shown.map(p => { const I = iconFor(p.icon), on = p.id === pageId; return (
        <button key={p.id} onClick={() => go(p.id)} aria-current={on ? 'page' : undefined} className={cx('flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[10.5px] font-medium cursor-pointer', on ? 'g-brand' : 'text-black/45')}>
          <I size={20} strokeWidth={on ? 2.2 : 1.8} /><span className="truncate max-w-full px-0.5">{p.name}</span>
        </button>) })}
      {nav.length > 5 && <button onClick={() => open({ kind: 'more' })} className="flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[10.5px] font-medium text-black/45 cursor-pointer"><MoreHorizontal size={20} />More</button>}
    </nav>
  )
}

function Footer() {
  const { portal } = useGuest()
  return <footer className="px-4 pt-6 pb-8 text-center text-[11.5px] g-mute">{portal.name} · {portal.location}<br /><span className="opacity-70">Guest portal by Mehmaaan</span></footer>
}

function Body({ children, overlayRef }: { children: ReactNode; overlayRef: React.RefObject<HTMLDivElement | null> }) {
  const { pageId } = useGuest()
  useEffect(() => { overlayRef.current?.scrollTo({ top: 0 }) }, [pageId, overlayRef])
  return <div ref={overlayRef} className="flex-1 overflow-y-auto overflow-x-hidden scroll-thin relative">{children}<Footer /></div>
}

/** The guest-facing portal frame. Pass the page body as children (guest view or builder view). */
export function GuestShell({ portal, pageId, go, mode, desktop, children }: { portal: Portal; pageId: string; go: (id: string) => void; mode: 'builder' | 'guest'; desktop: boolean; children: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null)
  const page = portal.pages.find(p => p.id === pageId) || portal.pages[0]
  const first = page.blocks.find(b => mode === 'builder' ? !b.vis.hidden : shows(b, portal))
  const overlay = portal.theme.header === 'transparent' && first?.type === 'hero' && first.layout === 0
  return (
    <GuestProvider portal={portal} mode={mode} desktop={desktop} pageId={page.id} go={go}>
      <div className="g-root relative h-full flex flex-col overflow-hidden" style={themeVars(portal.theme)}>
        <Header overlay={overlay} />
        <Body overlayRef={scroll}>{children}</Body>
        <CartBar />
        <TabBar />
        <SheetHost />
      </div>
    </GuestProvider>
  )
}

export function GuestPage({ portal, pageId }: { portal: Portal; pageId: string }) {
  const page = portal.pages.find(p => p.id === pageId) || portal.pages[0]
  const list = page.blocks.filter(b => shows(b, portal))
  if (!list.length) return <div className="p-10 text-center text-sm g-mute">Nothing to show on this page yet.</div>
  return <>{list.map(b => <BlockView key={b.id} block={b} />)}</>
}
