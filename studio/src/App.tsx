import { useEffect, useMemo, useState } from 'react'
import { LayoutGrid, FileStack, Palette, UtensilsCrossed, Inbox, Eye, Rocket, ChevronDown, Check, Loader2, Plus, ArrowLeft, Smartphone, Monitor, Building2, RotateCcw } from 'lucide-react'
import { useStore, readHandoff } from './store'
import { ago, cx } from './lib'
import { Button, Menu, MenuItem, Segmented, Toaster, Modal } from './ui'
import { BuilderCanvas, DeviceFrame, PageSelect, SimControls, type Device } from './studio/BuilderCanvas'
import { ComponentSettings } from './studio/ComponentSettings'
import { ComponentLibrary, NewPageModal, PageManager, ThemeEditor } from './studio/LeftPanels'
import { DiningConfigurator } from './studio/DiningConfigurator'
import { Dashboard, PublishModal, RequestsView } from './studio/Views'
import { GuestPage, GuestShell } from './guest/GuestShell'

type Route = 'home' | 'builder' | 'dining' | 'requests' | 'preview' | 'guest'
type LeftTab = 'add' | 'pages' | 'design'
const ROUTES: Route[] = ['home', 'builder', 'dining', 'requests', 'preview', 'guest']
const readRoute = (): Route => { const h = location.hash.slice(1) as Route; return ROUTES.includes(h) ? h : 'home' }

function Mark() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-[30px] grid place-items-center border-[1.5px] border-forest text-forest text-[15px] font-medium pt-0.5" style={{ borderRadius: '15px 15px 3px 3px', fontFamily: '"Noto Sans Devanagari", sans-serif' }}>म</span>
      <span className="leading-none"><b className="text-[15px] font-bold tracking-tight text-ink">mehmaaan</b><span className="block text-[10.5px] text-mute font-medium tracking-wide">Studio</span></span>
    </span>
  )
}

function TopBar({ route, go, pageName, onPublish }: { route: Route; go: (r: Route) => void; pageName?: string; onPublish: () => void }) {
  const { state, portal, set, saving, savedAt, reset } = useStore()
  const [, tick] = useState(0)
  const [confirmReset, setConfirmReset] = useState(false)
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 20000); return () => clearInterval(t) }, [])
  return (
    <header className="h-14 shrink-0 bg-white border-b border-line flex items-center gap-3 px-4">
      {window.self === window.top
        ? <><button onClick={() => go('home')} className="cursor-pointer" aria-label="Studio home"><Mark /></button><span className="w-px h-6 bg-line mx-1" /></>
        : <button onClick={() => go('home')} className="h-9 px-2.5 rounded-[10px] text-[13.5px] font-semibold text-forest hover:bg-cream cursor-pointer">Studio</button>}
      <Menu width={270} trigger={(open, t) => (
        <button onClick={t} aria-expanded={open} className="h-9 pl-2 pr-2.5 rounded-[10px] hover:bg-cream inline-flex items-center gap-2 cursor-pointer">
          <span className="size-6 rounded-md grid place-items-center text-white text-[11px] font-semibold" style={{ background: portal.theme.brand }}>{portal.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
          <span className="text-left leading-tight"><b className="text-[13.5px] font-semibold block">{portal.name}</b><span className="text-[11px] text-mute">{portal.location}</span></span>
          <ChevronDown size={15} className="text-mute" />
        </button>
      )}>
        {close => <>
          <p className="text-[11px] font-semibold text-mute uppercase tracking-wide px-2.5 pt-1 pb-1.5">Properties</p>
          {state.portals.map(p => <MenuItem key={p.id} active={p.id === portal.id} icon={<Building2 size={15} />} onClick={() => { set(s => { s.currentId = p.id }); close() }}>{p.name}</MenuItem>)}
          <div className="h-px bg-line my-1" />
          <MenuItem icon={<Plus size={15} />} onClick={() => { go('home'); close() }}>New portal from template</MenuItem>
          <MenuItem icon={<RotateCcw size={15} />} onClick={() => { setConfirmReset(true); close() }}>Reset sample data</MenuItem>
        </>}
      </Menu>
      {route === 'builder' && pageName && <><span className="text-line">/</span><span className="text-[13.5px] text-mute">Pages</span><span className="text-line">/</span><b className="text-[13.5px] font-medium">{pageName}</b></>}
      {route === 'dining' && <><span className="text-line">/</span><b className="text-[13.5px] font-medium">Food & dining</b></>}
      {route === 'requests' && <><span className="text-line">/</span><b className="text-[13.5px] font-medium">Requests</b></>}
      <span className="flex-1" />
      <span className="text-[12.5px] text-mute inline-flex items-center gap-1.5" aria-live="polite">
        {saving === 'saving' ? <><Loader2 size={14} className="animate-spin" />Saving…</> : <><Check size={14} className="text-forest" />Saved {ago(savedAt)}</>}
      </span>
      {portal.published && <span className={cx('text-[11.5px] font-medium px-2 h-6 inline-flex items-center rounded-full', portal.changedSincePublish ? 'bg-amber-50 text-amber-800' : 'bg-forest-50 text-forest')}>{portal.changedSincePublish ? 'Unpublished changes' : `Live v${portal.published.version}`}</span>}
      <Button variant="ghost" icon={<Eye size={16} />} onClick={() => go('preview')}>Preview</Button>
      <Button icon={<Rocket size={16} />} onClick={onPublish}>Publish</Button>
      {confirmReset && <Modal title="Reset sample data?" onClose={() => setConfirmReset(false)} footer={<><Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button><Button variant="danger" onClick={() => { reset(); setConfirmReset(false); go('home') }}>Reset</Button></>}><p className="text-sm text-mute">Every portal, page and request goes back to the Palm Retreat sample. Changes you made in this browser are lost.</p></Modal>}
    </header>
  )
}

function Rail({ route, tab, go, setTab, open, setOpen }: { route: Route; tab: LeftTab; go: (r: Route) => void; setTab: (t: LeftTab) => void; open: boolean; setOpen: (v: boolean) => void }) {
  const pick = (t: LeftTab) => { if (route === 'builder' && tab === t) setOpen(!open); else { setTab(t); setOpen(true); go('builder') } }
  const { state, portal } = useStore()
  const newReq = state.requests.filter(r => r.portalId === portal.id && r.status === 'New').length
  const items: [string, typeof Inbox, boolean, () => void, number?][] = [
    ['Add', LayoutGrid, route === 'builder' && tab === 'add' && open, () => pick('add')],
    ['Pages', FileStack, route === 'builder' && tab === 'pages' && open, () => pick('pages')],
    ['Design', Palette, route === 'builder' && tab === 'design' && open, () => pick('design')],
    ['Dining', UtensilsCrossed, route === 'dining', () => go('dining')],
    ['Requests', Inbox, route === 'requests', () => go('requests'), newReq],
  ]
  return (
    <nav aria-label="Studio" className="w-[68px] shrink-0 bg-white border-r border-line flex flex-col items-center gap-1 py-3">
      {items.map(([l, I, on, f, n], i) => (
        <div key={l} className="contents">
          {i === 3 && <span className="w-8 h-px bg-line my-1.5" />}
          <button onClick={f} aria-current={on ? 'page' : undefined} className={cx('relative w-[58px] py-2 rounded-xl flex flex-col items-center gap-1 text-[11px] font-medium transition cursor-pointer', on ? 'bg-forest-50 text-forest' : 'text-mute hover:text-ink hover:bg-cream')}>
            <I size={19} strokeWidth={on ? 2.1 : 1.8} />{l}
            {!!n && <span className="absolute top-1 right-2.5 min-w-4 h-4 px-1 rounded-full bg-forest text-white text-[10px] grid place-items-center">{n}</span>}
          </button>
        </div>
      ))}
    </nav>
  )
}

function Preview({ back }: { back: () => void }) {
  const { portal } = useStore()
  const [pageId, setPageId] = useState(portal.pages[0].id)
  const [device, setDevice] = useState<Device>('mobile')
  return (
    <div className="h-full flex flex-col bg-[#e9e8e1]">
      <div className="h-14 shrink-0 bg-white border-b border-line flex items-center gap-3 px-4">
        <Button variant="quiet" icon={<ArrowLeft size={16} />} onClick={back}>Back to editor</Button>
        <span className="w-px h-6 bg-line" />
        <b className="text-sm">Guest preview</b><span className="text-xs text-mute">Tap around like a guest. Bookings you make land in Requests.</span>
        <span className="flex-1" />
        <PageSelect pageId={pageId} setPage={setPageId} />
        <SimControls />
        <Segmented value={device} onChange={setDevice} options={[['mobile', <><Smartphone size={14} />Mobile</>], ['desktop', <><Monitor size={14} />Desktop</>]]} />
      </div>
      <div className="flex-1 min-h-0 p-6">
        <DeviceFrame device={device}>
          <GuestShell portal={portal} pageId={pageId} go={setPageId} mode="guest" desktop={device === 'desktop'}>
            <GuestPage portal={portal} pageId={pageId} />
          </GuestShell>
        </DeviceFrame>
      </div>
    </div>
  )
}

/** The real guest view, full screen. Guest details come from web check-in when available. */
function GuestView() {
  const { portal } = useStore()
  const [pageId, setPageId] = useState(portal.pages[0].id)
  const [w, setW] = useState(window.innerWidth)
  useEffect(() => { const h = () => setW(window.innerWidth); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h) }, [])
  const p = useMemo(() => { const h = readHandoff(); return h ? { ...portal, booking: { ...portal.booking, ...h } } : portal }, [portal])
  return (
    <div className="h-[100dvh]">
      <GuestShell portal={p} pageId={pageId} go={setPageId} mode="guest" desktop={w >= 900}>
        <GuestPage portal={p} pageId={pageId} />
      </GuestShell>
    </div>
  )
}

export default function App() {
  const { portal } = useStore()
  const [route, setRoute] = useState<Route>(readRoute)
  const [tab, setTab] = useState<LeftTab>('add')
  const [pageId, setPageId] = useState(portal.pages[0].id)
  const [sel, setSel] = useState<string | null>(null)
  const [device, setDevice] = useState<Device>('mobile')
  const [publish, setPublish] = useState(false)
  const [newPage, setNewPage] = useState(false)
  const [leftOpen, setLeftOpenState] = useState(() => { try { return localStorage.getItem('mehmaaan-studio-left') !== '0' } catch { return true } })
  const setLeftOpen = (v: boolean) => { setLeftOpenState(v); try { localStorage.setItem('mehmaaan-studio-left', v ? '1' : '0') } catch { /* blocked */ } }

  useEffect(() => { const h = () => setRoute(readRoute()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  useEffect(() => { if (!portal.pages.some(p => p.id === pageId)) { setPageId(portal.pages[0].id); setSel(null) } }, [portal, pageId])
  const go = (r: Route) => { if (location.hash.slice(1) !== r) location.hash = r; setRoute(r) }
  const page = portal.pages.find(p => p.id === pageId) || portal.pages[0]

  if (route === 'guest') return <GuestView />
  return (
    <div className="h-full flex flex-col">
      {route === 'preview' ? <Preview back={() => go('builder')} /> : <>
        <TopBar route={route} go={go} pageName={page.name} onPublish={() => setPublish(true)} />
        <div className="flex-1 min-h-0 flex">
          {route !== 'home' && <Rail route={route} tab={tab} go={go} setTab={setTab} open={leftOpen} setOpen={setLeftOpen} />}
          <main className="flex-1 min-w-0 min-h-0">
            {route === 'home' && <Dashboard openBuilder={() => { setTab('add'); go('builder') }} openPreview={() => go('preview')} />}
            {route === 'dining' && <DiningConfigurator />}
            {route === 'requests' && <RequestsView />}
            {route === 'builder' && (
              <div className={cx('h-full grid', leftOpen ? 'grid-cols-[228px_minmax(0,1fr)_300px] 2xl:grid-cols-[240px_minmax(0,1fr)_320px]' : 'grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_320px]')}>
                {leftOpen && <aside className="border-r border-line bg-cream min-h-0">
                  {tab === 'add' && <ComponentLibrary page={page} selected={sel} onAdded={setSel} onMinimize={() => setLeftOpen(false)} />}
                  {tab === 'pages' && <PageManager pageId={page.id} setPage={id => { setPageId(id); setSel(null) }} onNew={() => setNewPage(true)} onMinimize={() => setLeftOpen(false)} />}
                  {tab === 'design' && <ThemeEditor onMinimize={() => setLeftOpen(false)} />}
                </aside>}
                <section className="min-h-0 bg-[#efeee7]" aria-label="Page builder"><BuilderCanvas pageId={page.id} setPage={setPageId} selected={sel} onSelect={setSel} device={device} setDevice={setDevice} onNewPage={() => setNewPage(true)} /></section>
                <aside className="border-l border-line bg-white min-h-0 overflow-y-auto scroll-thin" aria-label="Settings"><ComponentSettings page={page} blockId={sel} select={setSel} goDining={() => go('dining')} device={device} setDevice={setDevice} /></aside>
              </div>
            )}
          </main>
        </div>
      </>}
      {publish && <PublishModal onClose={() => setPublish(false)} onView={() => go('preview')} />}
      {newPage && <NewPageModal onClose={() => setNewPage(false)} onCreated={id => { setPageId(id); setSel(null); go('builder') }} />}
      <Toaster />
    </div>
  )
}
