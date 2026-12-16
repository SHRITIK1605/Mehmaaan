import { useEffect, useMemo, useState } from 'react'
import { LayoutGrid, FileStack, Palette, UtensilsCrossed, Inbox, ArrowLeft, Smartphone, Monitor, ToggleRight, House } from 'lucide-react'
import { useStore, readHandoff } from './store'
import { cx } from './lib'
import { Button, Segmented, Toaster } from './ui'
import { BuilderCanvas, DeviceFrame, PageSelect, SimControls, type Device } from './studio/BuilderCanvas'
import { ComponentSettings } from './studio/ComponentSettings'
import { ComponentLibrary, NewPageModal, PageManager, ThemeEditor } from './studio/LeftPanels'
import { DiningConfigurator } from './studio/DiningConfigurator'
import { AvailabilityView } from './studio/Availability'
import { Dashboard, PublishModal, RequestsView } from './studio/Views'
import { GuestPage, GuestShell } from './guest/GuestShell'

type Route = 'home' | 'builder' | 'dining' | 'availability' | 'requests' | 'preview' | 'guest'
type LeftTab = 'add' | 'pages' | 'design'
const ROUTES: Route[] = ['home', 'builder', 'dining', 'availability', 'requests', 'preview', 'guest']
const readRoute = (): Route => { const h = location.hash.slice(1) as Route; return ROUTES.includes(h) ? h : 'home' }

function Rail({ route, tab, go, setTab, open, setOpen }: { route: Route; tab: LeftTab; go: (r: Route) => void; setTab: (t: LeftTab) => void; open: boolean; setOpen: (v: boolean) => void }) {
  const pick = (t: LeftTab) => { if (route === 'builder' && tab === t) setOpen(!open); else { setTab(t); setOpen(true); go('builder') } }
  const { state, portal } = useStore()
  const newReq = state.requests.filter(r => r.portalId === portal.id && r.status === 'New').length
  const items: [string, typeof Inbox, boolean, () => void, number?][] = [
    ['Home', House, route === 'home', () => go('home')],
    ['Add', LayoutGrid, route === 'builder' && tab === 'add' && open, () => pick('add')],
    ['Pages', FileStack, route === 'builder' && tab === 'pages' && open, () => pick('pages')],
    ['Design', Palette, route === 'builder' && tab === 'design' && open, () => pick('design')],
    ['Dining', UtensilsCrossed, route === 'dining', () => go('dining')],
    ['Availability', ToggleRight, route === 'availability', () => go('availability')],
    ['Requests', Inbox, route === 'requests', () => go('requests'), newReq],
  ]
  return (
    <nav aria-label="Studio" className="w-[68px] shrink-0 bg-white border-r border-line hidden sm:flex flex-col items-center gap-1 py-3">
      {items.map(([l, I, on, f, n], i) => (
        <div key={l} className="contents">
          {(i === 1 || i === 4) && <span className="w-8 h-px bg-line my-1.5" />}
          <button onClick={f} aria-current={on ? 'page' : undefined} className={cx('relative w-[58px] py-2 rounded-xl flex flex-col items-center gap-1 text-[11px] font-medium transition cursor-pointer', on ? 'bg-forest-50 text-forest' : 'text-mute hover:text-ink hover:bg-cream')}>
            <I size={19} strokeWidth={on ? 2.1 : 1.8} />{l}
            {!!n && <span className="absolute top-1 right-2.5 min-w-4 h-4 px-1 rounded-full bg-forest text-white text-[10px] grid place-items-center">{n}</span>}
          </button>
        </div>
      ))}
    </nav>
  )
}

/** On a phone the studio keeps only what a host does on the go: availability and requests. */
function MobileNav({ route, go }: { route: Route; go: (r: Route) => void }) {
  const { state, portal } = useStore()
  const n = state.requests.filter(r => r.portalId === portal.id && r.status === 'New').length
  const items: [Route, string, typeof Inbox][] = [['home', 'Home', LayoutGrid], ['availability', 'Availability', ToggleRight], ['requests', 'Requests', Inbox]]
  return (
    <nav aria-label="Studio mobile" className="sm:hidden fixed inset-x-0 bottom-0 z-30 h-14 bg-white border-t border-line grid grid-cols-3">
      {items.map(([r, l, I]) => <button key={r} onClick={() => go(r)} aria-current={route === r ? 'page' : undefined} className={cx('relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer', route === r ? 'text-forest' : 'text-mute')}><I size={19} />{l}{r === 'requests' && n > 0 && <span className="absolute top-1.5 left-1/2 ml-2 min-w-4 h-4 px-1 rounded-full bg-forest text-white text-[10px] grid place-items-center">{n}</span>}</button>)}
    </nav>
  )
}

/** Builder needs room for three panels. On a phone, suggest a desktop and offer what works here. */
function DesktopNudge({ go }: { go: (r: Route) => void }) {
  const [narrow, setNarrow] = useState(() => window.innerWidth < 900)
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => { const h = () => setNarrow(window.innerWidth < 900); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h) }, [])
  if (!narrow || dismissed) return null
  return (
    <div className="fixed inset-0 z-40 bg-black/40 grid place-items-end sm:place-items-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="nudge-title">
      <div className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl p-6 pb-8 sm:pb-6 shadow-xl">
        <span className="size-12 rounded-2xl bg-forest-50 text-forest grid place-items-center"><Monitor size={22} /></span>
        <h2 id="nudge-title" className="text-[18px] font-semibold mt-4">Builder works best on a desktop</h2>
        <p className="text-[13.5px] text-mute mt-1.5">Open Studio on a laptop or desktop to add components, edit pages and change the design. On your phone you can switch services on or off and answer requests.</p>
        <div className="mt-5 grid gap-2">
          <Button icon={<ToggleRight size={16} />} onClick={() => go('availability')}>Go to Availability</Button>
          <Button variant="ghost" onClick={() => go('home')}>Back to home</Button>
          <button onClick={() => setDismissed(true)} className="h-9 text-[13px] text-mute hover:text-ink underline underline-offset-2 cursor-pointer">Open builder anyway</button>
        </div>
      </div>
    </div>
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
        <div className="flex-1 min-h-0 flex">
          <Rail route={route} tab={tab} go={go} setTab={setTab} open={leftOpen} setOpen={setLeftOpen} />
          <main className="flex-1 min-w-0 min-h-0 pb-14 sm:pb-0">
            {route === 'home' && <Dashboard openBuilder={() => { setTab('add'); go('builder') }} openPreview={() => go('preview')} />}
            {route === 'dining' && <DiningConfigurator />}
            {route === 'requests' && <RequestsView />}
            {route === 'availability' && <AvailabilityView />}
            {route === 'builder' && (
              <div className={cx('h-full grid', leftOpen ? 'grid-cols-[228px_minmax(0,1fr)_300px] 2xl:grid-cols-[240px_minmax(0,1fr)_320px]' : 'grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_320px]')}>
                {leftOpen && <aside className="border-r border-line bg-cream min-h-0">
                  {tab === 'add' && <ComponentLibrary page={page} selected={sel} onAdded={setSel} onMinimize={() => setLeftOpen(false)} />}
                  {tab === 'pages' && <PageManager pageId={page.id} setPage={id => { setPageId(id); setSel(null) }} onNew={() => setNewPage(true)} onMinimize={() => setLeftOpen(false)} />}
                  {tab === 'design' && <ThemeEditor onMinimize={() => setLeftOpen(false)} />}
                </aside>}
                <section className="min-h-0 bg-[#efeee7]" aria-label="Page builder"><BuilderCanvas pageId={page.id} setPage={setPageId} selected={sel} onSelect={setSel} device={device} setDevice={setDevice} onNewPage={() => setNewPage(true)} onPreview={() => go('preview')} onPublish={() => setPublish(true)} /></section>
                <aside className="border-l border-line bg-white min-h-0 overflow-y-auto scroll-thin" aria-label="Settings"><ComponentSettings page={page} blockId={sel} select={setSel} goDining={() => go('dining')} device={device} setDevice={setDevice} /></aside>
              </div>
            )}
          </main>
        </div>
      </>}
      {route !== 'preview' && <MobileNav route={route} go={go} />}
      {route === 'builder' && <DesktopNudge go={go} />}
      {publish && <PublishModal onClose={() => setPublish(false)} onView={() => go('preview')} />}
      {newPage && <NewPageModal onClose={() => setNewPage(false)} onCreated={id => { setPageId(id); setSel(null); go('builder') }} />}
      <Toaster />
    </div>
  )
}
