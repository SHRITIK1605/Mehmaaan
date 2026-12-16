import { useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpDown, MapPin, Navigation, ChevronRight, IdCard, Route as RouteIcon, CarFront, KeyRound } from 'lucide-react'
import type { Block, Item, Portal } from '../types'
import { cx, fdate, fill, inr, nights } from '../lib'
import { iconFor } from '../data/icons'
import { Photo, useGuest } from './context'
import { Section, Head } from './sections'
import { Chips, Done, Frame, Stepper, useSubmit } from './sheets'

/* ---------- helpers ---------- */
const stayName = (p: Portal) => p.name
const stayFull = (p: Portal) => `${p.name}, ${p.location}`
const ends = (i: Item, p: Portal) => ({ a: fill(i.from, p) || 'Pickup point', b: fill(i.to, p) || stayName(p) })
const hm = (t: string) => { const [h, m] = t.split(':').map(Number); if (isNaN(h)) return t; return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const today = () => new Date().toISOString().slice(0, 10)

export function transportParts(block: Block) {
  const c = block.content
  return {
    routes: c.routesOn !== false ? (c.items || []).filter(i => i.available !== false) : [],
    rentals: c.rentalsOn !== false ? (c.rentals || []).filter(i => i.available !== false) : [],
    trip: c.trip?.enabled ? c.trip : null,
  }
}

function RouteLine({ a, b, small }: { a: string; b: string; small?: boolean }) {
  return (
    <div className={cx('flex gap-2.5', small ? 'text-[12.5px]' : 'text-[13.5px]')}>
      <div className="flex flex-col items-center pt-[5px] pb-[3px]">
        <span className="size-2 rounded-full border-2 border-[var(--g-brand)]" />
        <span className="w-px flex-1 my-0.5 border-l border-dashed border-[color-mix(in_srgb,var(--g-brand)_45%,transparent)]" />
        <MapPin size={12} className="g-brand" />
      </div>
      <div className="flex flex-col gap-1 min-w-0"><span className="truncate">{a}</span><b className="truncate">{b}</b></div>
    </div>
  )
}

const Sub = ({ icon, children, action }: { icon: ReactNode; children: ReactNode; action?: ReactNode }) => (
  <div className="flex items-center gap-2 mb-2.5 mt-1"><span className="g-brand">{icon}</span><h3 className="text-[15px] font-semibold flex-1">{children}</h3>{action}</div>
)

/* ---------- pieces shared by the layouts ---------- */
function RouteCard({ i, block }: { i: Item; block: Block }) {
  const { portal, open } = useGuest()
  const { a, b } = ends(i, portal), I = iconFor(i.icon)
  return (
    <article className="g-card p-3.5 flex flex-col gap-3">
      <div className="flex items-center gap-2"><span className="g-soft size-8 rounded-lg grid place-items-center"><I size={16} /></span><b className="text-[14px] flex-1 leading-snug">{i.title}</b></div>
      <RouteLine a={a} b={b} />
      {i.desc && <p className="text-[12px] g-mute -mt-1">{i.desc}</p>}
      <div className="flex items-center justify-between mt-auto"><span><b className="text-[15px]">{inr(i.price || 0)}</b> <span className="text-[12px] g-mute">{i.unit}</span></span><button className="g-btn sm" onClick={() => open({ kind: 'route', item: i, block })}>Book</button></div>
    </article>
  )
}

function TripCard({ block, compact }: { block: Block; compact?: boolean }) {
  const { portal, open } = useGuest()
  const t = block.content.trip!
  return (
    <div className={cx('g-card', compact ? 'p-3.5' : 'p-4')}>
      {!compact && <><b className="text-[14.5px] block">{t.title}</b><p className="text-[12.5px] g-mute mt-0.5">{t.desc}</p></>}
      <button onClick={() => open({ kind: 'trip', block })} className={cx('w-full rounded-xl border border-black/10 bg-white text-left cursor-pointer hover:border-[var(--g-brand)] transition', !compact && 'mt-3')}>
        <div className="flex items-center gap-2.5 px-3 h-11 border-b border-black/5"><span className="size-2 rounded-full border-2 border-[var(--g-brand)] shrink-0" /><span className="text-[13px] truncate flex-1">{stayName(portal)}</span><span className="text-[11px] g-mute">From</span></div>
        <div className="flex items-center gap-2.5 px-3 h-11"><MapPin size={13} className="g-brand shrink-0" /><span className="text-[13px] g-mute flex-1">Where to?</span><ArrowRight size={15} className="g-brand" /></div>
      </button>
      <p className="text-[11.5px] g-mute mt-2">{t.fare ? `Fares from ${inr(t.fare)}. ` : ''}{t.vehicles.length ? t.vehicles.join(', ') : ''}</p>
    </div>
  )
}

function RentalCard({ i, block, wide }: { i: Item; block: Block; wide?: boolean }) {
  const { open } = useGuest()
  return (
    <article className={cx('g-card overflow-hidden flex flex-col', wide ? '' : 'w-[200px] shrink-0 @2xl:w-auto')}>
      <Photo src={i.image} icon={i.icon} className="h-28" />
      <div className="p-3 flex flex-col flex-1">
        <b className="text-[14px] leading-snug">{i.title}</b>
        <span className="text-[12px] g-mute">{i.desc}</span>
        <div className="flex items-center justify-between mt-auto pt-2.5"><span><b className="text-[14px]">{inr(i.price || 0)}</b><span className="text-[11.5px] g-mute"> /day</span></span><button className="g-btn sm ghost" onClick={() => open({ kind: 'rental', item: i, block })}>Rent</button></div>
      </div>
    </article>
  )
}

/* ---------- the component ---------- */
type TabKey = 'routes' | 'trip' | 'rentals'

export function Transport({ block }: { block: Block }) {
  const { portal, open } = useGuest()
  const c = block.content
  const { routes, rentals, trip } = transportParts(block)
  const tabs = ([['routes', 'Transfers', routes.length > 0], ['trip', 'Your trip', !!trip], ['rentals', 'Rentals', rentals.length > 0]] as [TabKey, string, boolean][]).filter(t => t[2])
  const [tab, setTab] = useState<TabKey>('routes')
  const cur = tabs.some(t => t[0] === tab) ? tab : tabs[0]?.[0]
  const empty = !tabs.length && <p className="g-card p-5 text-center text-[13px] g-mute">Transport options will show here.</p>

  if (block.layout === 0) return (
    <Section block={block}>
      <Head c={c} />
      {empty}
      <div className="flex flex-col gap-6">
        {routes.length > 0 && <div><Sub icon={<RouteIcon size={17} />}>{c.routesTitle || 'Transfers'}</Sub>
          <div className="grid gap-3 @2xl:grid-cols-3">{routes.map(i => <RouteCard key={i.id} i={i} block={block} />)}</div></div>}
        {trip && <div><Sub icon={<Navigation size={16} />}>{trip.title}</Sub><div className="@2xl:max-w-md"><TripCard block={block} compact /></div><p className="text-[12px] g-mute mt-2">{trip.desc}</p></div>}
        {rentals.length > 0 && <div><Sub icon={<KeyRound size={16} />}>{c.rentalsTitle || 'Rentals'}</Sub>
          <div className="g-snap flex gap-3 -mx-4 px-4 pb-1 @2xl:mx-0 @2xl:px-0 @2xl:grid @2xl:grid-cols-3">{rentals.map(i => <RentalCard key={i.id} i={i} block={block} />)}</div></div>}
      </div>
    </Section>
  )

  if (block.layout === 1) return (
    <Section block={block}>
      <Head c={c} />
      {empty}
      {tabs.length > 1 && <div className="flex gap-1 p-1 rounded-full bg-black/[.05] mb-3.5 @2xl:max-w-md" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={cur === k} onClick={() => setTab(k)} className={cx('flex-1 h-9 rounded-full text-[13px] font-semibold cursor-pointer transition truncate px-2', cur === k ? 'g-bgbrand shadow' : 'g-mute')}>{l}</button>)}
      </div>}
      {cur === 'routes' && <div className="flex flex-col gap-2.5 @2xl:grid @2xl:grid-cols-2">{routes.map(i => { const { a, b } = ends(i, portal), I = iconFor(i.icon); return (
        <button key={i.id} onClick={() => open({ kind: 'route', item: i, block })} className="g-card overflow-hidden grid grid-cols-[34%_1fr] text-left cursor-pointer">
          <Photo src={i.image} icon={i.icon} className="min-h-[112px]" />
          <div className="p-3 flex flex-col gap-2"><span className="g-chip g-soft !h-5 text-[10.5px] self-start"><I size={11} />{i.title}</span><RouteLine a={a} b={b} small /><span className="text-[13px] mt-auto"><b>{inr(i.price || 0)}</b> <span className="g-mute text-[11.5px]">{i.unit}</span></span></div>
        </button>) })}</div>}
      {cur === 'trip' && trip && <TripCard block={block} />}
      {cur === 'rentals' && <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-2.5">{rentals.map(i => <RentalCard key={i.id} i={i} block={block} wide />)}</div>}
    </Section>
  )

  const Row = ({ icon, title, sub, price, onClick }: { icon?: string; title: string; sub: ReactNode; price?: ReactNode; onClick: () => void }) => { const I = iconFor(icon); return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer">
      <span className="g-soft size-10 rounded-full grid place-items-center shrink-0"><I size={18} /></span>
      <div className="flex-1 min-w-0"><b className="text-[14px] block truncate">{title}</b><span className="text-[12px] g-mute block truncate">{sub}</span></div>
      {price && <span className="text-[13px] text-right shrink-0">{price}</span>}<ChevronRight size={16} className="g-mute shrink-0" />
    </button>) }
  return (
    <Section block={block}>
      <Head c={c} />
      {empty}
      <div className="flex flex-col gap-4 @2xl:grid @2xl:grid-cols-2">
        {(routes.length > 0 || trip) && <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-wider g-mute mb-1.5 px-1">{c.routesTitle || 'Transfers'}</p>
          <div className="g-card divide-y divide-black/5">
            {routes.map(i => { const { a, b } = ends(i, portal); return <Row key={i.id} icon={i.icon} title={i.title} sub={`${a} → ${b}`} price={<b>{inr(i.price || 0)}</b>} onClick={() => open({ kind: 'route', item: i, block })} /> })}
            {trip && <Row icon="route" title={trip.title} sub={`From ${stayName(portal)} to anywhere`} price={trip.fare ? <span className="g-mute text-[12px]">from <b className="text-[13px] text-[color:inherit]">{inr(trip.fare)}</b></span> : undefined} onClick={() => open({ kind: 'trip', block })} />}
          </div>
        </div>}
        {rentals.length > 0 && <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-wider g-mute mb-1.5 px-1">{c.rentalsTitle || 'Rentals'}</p>
          <div className="g-card divide-y divide-black/5">
            {rentals.map(i => <Row key={i.id} icon={i.icon} title={i.title} sub={i.desc || ''} price={<><b>{inr(i.price || 0)}</b><span className="g-mute text-[11px]"> /day</span></>} onClick={() => open({ kind: 'rental', item: i, block })} />)}
          </div>
        </div>}
      </div>
    </Section>
  )
}

/* ---------- sheets ---------- */
const inputCls = 'w-full h-11 px-3 rounded-xl bg-white border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]'
function When({ date, setDate, time, setTime, min }: { date: string; setDate: (v: string) => void; time: string; setTime: (v: string) => void; min?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <label className="block"><span className="text-[12.5px] font-semibold">Date</span><input type="date" value={date} min={min} onChange={e => setDate(e.target.value)} className={inputCls + ' mt-1.5'} /></label>
      <label className="block"><span className="text-[12.5px] font-semibold">Time</span><input type="time" value={time} onChange={e => setTime(e.target.value)} className={inputCls + ' mt-1.5'} /></label>
    </div>
  )
}
const Total = ({ amount, label, children }: { amount: number; label?: string; children: ReactNode }) => (
  <div className="flex items-center gap-3">{amount > 0 && <div className="flex-1"><span className="text-[11.5px] g-mute block">{label || 'Total'}</span><b className="text-[17px]">{inr(amount)}</b></div>}{children}</div>
)

export function RouteSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const { portal } = useGuest()
  const submit = useSubmit()
  const bk = portal.booking
  const { a, b } = ends(item, portal)
  const [dir, setDir] = useState<'go' | 'back' | 'both'>('go')
  const [date, setDate] = useState(bk.checkIn || today())
  const [date2, setDate2] = useState(bk.checkOut || today())
  const [time, setTime] = useState('11:00')
  const [pax, setPax] = useState(Math.max(1, bk.guests || 1))
  const [ref, setRef] = useState('')
  const [sent, setSent] = useState(false)
  const total = (item.price || 0) * (dir === 'both' ? 2 : 1)
  const [x, y] = dir === 'back' ? [b, a] : [a, b]
  const travel = /air|flight|plane/i.test(a + item.icon) ? 'Flight number' : /station|rail|train/i.test(a + item.icon) ? 'Train number' : 'Reference'
  if (sent) return <Done onClose={onClose} title="Transfer requested" text={`${x} → ${y}, ${fdate(dir === 'back' ? date2 : date)} at ${hm(time)}. Your driver’s details come on WhatsApp.`} />
  const send = () => {
    const when = dir === 'both' ? `${fdate(date)} and back ${fdate(date2)}` : fdate(dir === 'back' ? date2 : date)
    submit({ kind: 'Transport', title: `${x} → ${y}${dir === 'both' ? ' (return)' : ''}`, detail: ['Transfer', `${when} ${hm(time)}`, `${pax} guest${pax > 1 ? 's' : ''}`, ref && `${travel} ${ref}`].filter(Boolean).join(' · '), amount: total })
    setSent(true)
  }
  return (
    <Frame title="Book a transfer" onClose={onClose} footer={<Total amount={total}><button className="g-btn" onClick={send}>Confirm transfer</button></Total>}>
      <div className="g-card p-3.5"><div className="flex items-center gap-2 mb-3"><b className="text-[15px] flex-1">{item.title}</b><span className="text-[13px]"><b>{inr(item.price || 0)}</b> <span className="g-mute">{item.unit}</span></span></div><RouteLine a={x} b={y} />{item.desc && <p className="text-[12px] g-mute mt-2.5">{item.desc}</p>}</div>
      <div className="mt-4 space-y-4">
        <div><p className="text-[12.5px] font-semibold mb-2">Direction</p><Chips value={dir} set={setDir} opts={[['go', `To ${b.split(/[,(]/)[0].trim()}`], ['back', `To ${a.split(/[,(]/)[0].trim()}`], ['both', 'Both ways']]} /></div>
        <When date={dir === 'back' ? date2 : date} setDate={dir === 'back' ? setDate2 : setDate} time={time} setTime={setTime} />
        {dir === 'both' && <label className="block"><span className="text-[12.5px] font-semibold">Return date</span><input type="date" value={date2} min={date} onChange={e => setDate2(e.target.value)} className={inputCls + ' mt-1.5'} /></label>}
        <div className="g-card px-3.5"><Stepper label="Guests" value={pax} set={setPax} max={12} /></div>
        <label className="block"><span className="text-[12.5px] font-semibold">{travel} <span className="font-normal g-mute">(optional)</span></span><input value={ref} onChange={e => setRef(e.target.value)} placeholder={travel === 'Flight number' ? 'e.g. 6E 5321' : travel === 'Train number' ? 'e.g. 12127 Intercity' : ''} className={inputCls + ' mt-1.5'} /></label>
      </div>
    </Frame>
  )
}

export function TripSheet({ block, onClose }: { block: Block; onClose: () => void }) {
  const { portal } = useGuest()
  const submit = useSubmit()
  const t = block.content.trip!
  const bk = portal.booking
  const [from, setFrom] = useState(stayFull(portal))
  const [to, setTo] = useState('')
  const [date, setDate] = useState(today() < bk.checkIn ? bk.checkIn : today())
  const [time, setTime] = useState('10:00')
  const [pax, setPax] = useState(Math.max(1, bk.guests || 1))
  const [veh, setVeh] = useState(t.vehicles[0] || '')
  const [ret, setRet] = useState(false)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const stay = stayFull(portal)
  const other = from === stay ? to : from
  const ideas = Array.from(new Set((block.content.items || []).map(i => fill(i.from, portal)).filter(Boolean).concat(['Tiger Point', 'Bhushi Dam', 'Karla Caves']))).slice(0, 5)
  const ok = from.trim() && to.trim() && from.trim() !== to.trim()
  if (sent) return <Done onClose={onClose} title="Trip requested" text={`${from.split(',')[0]} → ${to.split(',')[0]}, ${fdate(date)} at ${hm(time)}. We’ll send the fare and driver on WhatsApp.`} />
  const send = () => {
    submit({ kind: 'Transport', title: `${from.split(',')[0]} → ${to.split(',')[0]}${ret ? ' (return)' : ''}`, detail: ['Own trip', `${fdate(date)} ${hm(time)}`, `${pax} guest${pax > 1 ? 's' : ''}`, veh, note].filter(Boolean).join(' · '), amount: 0 })
    setSent(true)
  }
  const Pin = ({ end }: { end?: boolean }) => end ? <MapPin size={14} className="g-brand shrink-0" /> : <span className="size-2.5 rounded-full border-2 border-[var(--g-brand)] shrink-0" />
  return (
    <Frame title={t.title} onClose={onClose} footer={<div><button className="g-btn w-full" disabled={!ok} onClick={send}>Request fare</button><p className="text-[11.5px] text-center mt-2 g-mute">{t.fare ? `Fares from ${inr(t.fare)}. ` : ''}Nothing is charged until you accept the fare.</p></div>}>
      {t.desc && <p className="text-[13px] g-mute -mt-1 mb-3">{t.desc}</p>}
      <div className="relative g-card">
        <label className="flex items-center gap-3 px-3.5 h-12 border-b border-black/5"><Pin /><span className="sr-only">From</span><input value={from} onChange={e => setFrom(e.target.value)} placeholder="Pickup location" className="flex-1 bg-transparent outline-none text-[14px]" /></label>
        <label className="flex items-center gap-3 px-3.5 h-12"><Pin end /><span className="sr-only">To</span><input autoFocus value={to} onChange={e => setTo(e.target.value)} placeholder="Where to?" className="flex-1 bg-transparent outline-none text-[14px] pr-10" /></label>
        <button aria-label="Swap pickup and drop" onClick={() => { setFrom(to); setTo(from) }} className="absolute right-3 top-1/2 -translate-y-1/2 size-8 rounded-full bg-white border border-black/10 grid place-items-center shadow-sm cursor-pointer"><ArrowUpDown size={14} className="g-brand" /></button>
      </div>
      {(from !== stay && to !== stay) && <button onClick={() => (from.trim() ? setTo(stay) : setFrom(stay))} className="text-[12.5px] g-brand font-semibold mt-2 cursor-pointer">Use {stayName(portal)} as {from.trim() ? 'drop' : 'pickup'}</button>}
      {!other.trim() && <div className="flex flex-wrap gap-1.5 mt-3">{ideas.map(s => <button key={s} onClick={() => (from === stay ? setTo(s) : setFrom(s))} className="g-chip h-8 px-3 bg-white border border-black/10 cursor-pointer"><MapPin size={12} />{s}</button>)}</div>}
      <div className="mt-4 space-y-4">
        <When date={date} setDate={setDate} time={time} setTime={setTime} />
        {t.vehicles.length > 0 && <div><p className="text-[12.5px] font-semibold mb-2">Vehicle</p><Chips value={veh} set={setVeh} opts={t.vehicles.map(v => [v, v] as [string, string])} /></div>}
        <div className="g-card px-3.5 divide-y divide-black/5">
          <Stepper label="Guests" value={pax} set={setPax} max={12} />
          <label className="flex items-center justify-between py-3 text-[14px] cursor-pointer">Return trip, same day<input type="checkbox" checked={ret} onChange={e => setRet(e.target.checked)} className="size-4 accent-[var(--g-brand)]" /></label>
        </div>
        <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Stops on the way, luggage, child seat…" className="w-full min-h-[60px] p-3 rounded-xl bg-white border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]" />
      </div>
    </Frame>
  )
}

export function RentalSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const { portal } = useGuest()
  const submit = useSubmit()
  const bk = portal.booking
  const n = Math.max(1, nights(bk.checkIn, bk.checkOut))
  const [date, setDate] = useState(today() < bk.checkIn ? bk.checkIn : today())
  const [days, setDays] = useState(Math.min(n, 3))
  const [qty, setQty] = useState(1)
  const [how, setHow] = useState<'stay' | 'self'>('stay')
  const [sent, setSent] = useState(false)
  const total = (item.price || 0) * days * qty
  if (sent) return <Done onClose={onClose} title="Rental booked" text={`${qty > 1 ? qty + ' × ' : ''}${item.title} from ${fdate(date)} for ${days} day${days > 1 ? 's' : ''}. ${item.extra ? 'Keep ready: ' + item.extra.toLowerCase() + '.' : ''}`} />
  const send = () => {
    submit({ kind: 'Transport', title: `${item.title} rental`, detail: ['Rental', `${fdate(date)} · ${days} day${days > 1 ? 's' : ''}`, qty > 1 && `Qty ${qty}`, how === 'stay' ? `Delivered to ${stayName(portal)}` : 'Guest picks up'].filter(Boolean).join(' · '), amount: total })
    setSent(true)
  }
  return (
    <Frame title="Rent a vehicle" onClose={onClose} footer={<Total amount={total}><button className="g-btn" onClick={send}>Book rental</button></Total>}>
      <Photo src={item.image} icon={item.icon} className="h-40 g-img" />
      <h3 className="g-h text-[22px] mt-3">{item.title}</h3>
      {item.desc && <p className="text-[13.5px] g-mute mt-0.5">{item.desc}</p>}
      <p className="mt-1.5 text-[14px]"><b>{inr(item.price || 0)}</b> <span className="g-mute">{item.unit || 'per day'}</span></p>
      {item.extra && <div className="flex gap-2 items-start mt-3 g-soft rounded-xl px-3 py-2.5 text-[12.5px]"><IdCard size={15} className="shrink-0 mt-px" />{item.extra}</div>}
      <div className="mt-4 space-y-4">
        <label className="block"><span className="text-[12.5px] font-semibold">Start date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls + ' mt-1.5'} /></label>
        <div className="g-card px-3.5 divide-y divide-black/5">
          <Stepper label="Days" value={days} set={setDays} max={14} />
          <Stepper label="Vehicles" value={qty} set={setQty} max={4} />
        </div>
        <div><p className="text-[12.5px] font-semibold mb-2">Handover</p><Chips value={how} set={setHow} opts={[['stay', `Deliver to ${stayName(portal)}`], ['self', 'I’ll pick it up']]} /></div>
        {days > n && <p className="text-[12px] g-mute flex items-center gap-1.5"><CarFront size={13} />Longer than your {n}-night stay; that’s fine if you’re travelling on.</p>}
      </div>
    </Frame>
  )
}
