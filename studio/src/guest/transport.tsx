import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpDown, MapPin, ChevronRight, IdCard, Route as RouteIcon, CarFront, Map as MapIcon, LocateFixed, ArrowUpRight } from 'lucide-react'
import type { Block, Item, Portal } from '../types'
import { cx, fdate, fill, inr, nights } from '../lib'
import { iconFor } from '../data/icons'
import { Photo, useGuest } from './context'
import { Section, Head } from './sections'
import { Chips, Done, Frame, Stepper, useSubmit } from './sheets'
import { btnText } from '../data/registry'

/* ---------- helpers ---------- */
const stayName = (p: Portal) => p.name
const stayFull = (p: Portal) => `${p.name}, ${p.location}`
const ends = (i: Item, p: Portal) => ({ a: fill(i.from, p) || 'Pickup point', b: fill(i.to, p) || stayName(p) })
const hm = (t: string) => { const [h, m] = t.split(':').map(Number); if (isNaN(h)) return t; return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const today = () => new Date().toISOString().slice(0, 10)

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

const avail = (b: Block) => (b.content.items || []).filter(i => i.available !== false)
function Empty({ text }: { text: string }) {
  const { mode } = useGuest()
  return mode === 'builder' ? <p className="g-card p-5 text-center text-[13px] g-mute border-2 border-dashed border-black/10">{text}</p> : null
}
function Row({ icon, title, sub, price, onClick }: { icon?: string; title: string; sub: ReactNode; price?: ReactNode; onClick: () => void }) {
  const I = iconFor(icon)
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer">
      <span className="g-soft size-10 rounded-full grid place-items-center shrink-0"><I size={18} /></span>
      <div className="flex-1 min-w-0"><b className="text-[14px] block truncate">{title}</b><span className="text-[12px] g-mute block truncate">{sub}</span></div>
      {price && <span className="text-[13px] text-right shrink-0">{price}</span>}<ChevronRight size={16} className="g-mute shrink-0" />
    </button>
  )
}

/* ---------- Fixed transfers ---------- */
export function Transfers({ block }: { block: Block }) {
  const { portal, open } = useGuest()
  const routes = avail(block)
  const book = (i: Item) => open({ kind: 'route', item: i, block })
  return (
    <Section block={block}>
      <Head c={block.content} />
      {!routes.length && <Empty text="Add a route such as airport to your stay in the settings panel." />}
      {block.layout === 0 && <div className="grid gap-3 @2xl:grid-cols-3">{routes.map(i => { const { a, b } = ends(i, portal), I = iconFor(i.icon); return (
        <article key={i.id} className="g-card p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-2"><span className="g-soft size-8 rounded-lg grid place-items-center"><I size={16} /></span><b className="text-[14px] flex-1 leading-snug">{i.title}</b></div>
          <RouteLine a={a} b={b} />
          {i.desc && <p className="text-[12px] g-mute -mt-1">{i.desc}</p>}
          <div className="flex items-center justify-between mt-auto"><span><b className="text-[15px]">{inr(i.price || 0)}</b> <span className="text-[12px] g-mute">{i.unit}</span></span><button className="g-btn sm" onClick={() => book(i)}>{btnText(block.content, 'transfers')}</button></div>
        </article>) })}</div>}
      {block.layout === 1 && <div className="flex flex-col gap-2.5 @2xl:grid @2xl:grid-cols-2">{routes.map(i => { const { a, b } = ends(i, portal), I = iconFor(i.icon); return (
        <button key={i.id} onClick={() => book(i)} className="g-card overflow-hidden grid grid-cols-[34%_1fr] text-left cursor-pointer">
          <Photo src={i.image} icon={i.icon} className="min-h-[112px]" />
          <div className="p-3 flex flex-col gap-2"><span className="g-chip g-soft !h-5 text-[10.5px] self-start"><I size={11} />{i.title}</span><RouteLine a={a} b={b} small /><span className="text-[13px] mt-auto"><b>{inr(i.price || 0)}</b> <span className="g-mute text-[11.5px]">{i.unit}</span></span></div>
        </button>) })}</div>}
      {block.layout === 2 && routes.length > 0 && <div className="g-card divide-y divide-black/5">{routes.map(i => { const { a, b } = ends(i, portal); return <Row key={i.id} icon={i.icon} title={i.title} sub={`${a} → ${b}`} price={<b>{inr(i.price || 0)}</b>} onClick={() => book(i)} /> })}</div>}
    </Section>
  )
}

/* ---------- Maps ---------- */
/** Google Maps embed (no API key needed). Shows the route when both ends are set, else the one place. */
export function RouteMap({ from, to, className }: { from: string; to?: string; className?: string }) {
  const [q, setQ] = useState({ from, to })
  useEffect(() => { const t = setTimeout(() => setQ({ from, to }), 700); return () => clearTimeout(t) }, [from, to])
  const src = q.to?.trim() && q.from.trim()
    ? `https://maps.google.com/maps?saddr=${encodeURIComponent(q.from)}&daddr=${encodeURIComponent(q.to)}&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(q.from || q.to || '')}&z=13&output=embed`
  return (
    <div className={cx('relative overflow-hidden bg-[#e8ece6] g-img', className)}>
      <div className="absolute inset-0 grid place-items-center text-[12px] g-mute"><span className="inline-flex items-center gap-1.5"><MapIcon size={14} />Loading map…</span></div>
      <iframe key={src} title="Map" src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 w-full h-full border-0" />
    </div>
  )
}
export const dirUrl = (a: string, b: string) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(a)}&destination=${encodeURIComponent(b)}`

/* ---------- Guest's own trip ---------- */
export function Trip({ block }: { block: Block }) {
  const { portal, open } = useGuest()
  const c = block.content, t = c.trip || { vehicles: [], fare: 0 }
  const go = () => open({ kind: 'trip', block })
  const guide = [t.fare ? `Fares from ${inr(t.fare)}` : '', t.vehicles.join(', ')].filter(Boolean).join(' · ')
  const box = (
    <button onClick={go} className="g-act w-full rounded-xl border border-black/10 bg-white text-left cursor-pointer hover:border-[var(--g-brand)] transition">
      <div className="flex items-center gap-2.5 px-3 h-11 border-b border-black/5"><span className="size-2 rounded-full border-2 border-[var(--g-brand)] shrink-0" /><span className="text-[13px] truncate flex-1 text-[#1f2622]">{stayName(portal)}</span><span className="text-[11px] text-black/45">From</span></div>
      <div className="flex items-center gap-2.5 px-3 h-11"><MapPin size={13} className="g-brand shrink-0" /><span className="text-[13px] text-black/45 flex-1">Where to?</span><ArrowRight size={15} className="g-brand" /></div>
    </button>
  )
  if (block.layout === 0) return (
    <Section block={block}>
      <Head c={{ title: c.title }} />
      <div className="g-card overflow-hidden @2xl:grid @2xl:grid-cols-2">
        <RouteMap from={stayFull(portal)} className="h-40 @2xl:h-full !rounded-none pointer-events-none" />
        <div className="p-4">
          {c.description && <p className="text-[13px] g-mute mb-3">{fill(c.description, portal)}</p>}
          {box}
          {guide && <p className="text-[11.5px] g-mute mt-2">{guide}</p>}
        </div>
      </div>
    </Section>
  )
  if (block.layout === 1) return (
    <Section block={block}>
      <Photo src={c.image} icon="route" className="h-[230px] @2xl:h-[300px] g-card">
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10" />
        <div className="absolute inset-x-0 bottom-0 p-4 @2xl:p-6 text-white @2xl:max-w-lg">
          <h2 className="g-h text-[22px] @2xl:text-[28px]">{fill(c.title, portal)}</h2>
          {c.description && <p className="text-[12.5px] opacity-90 mb-3">{fill(c.description, portal)}</p>}
          {box}
        </div>
      </Photo>
    </Section>
  )
  return (
    <Section block={block} className="!py-3">
      <button onClick={go} className="g-act w-full g-card flex items-center gap-3 px-4 py-3.5 text-left cursor-pointer">
        <span className="g-bgbrand size-11 rounded-2xl grid place-items-center shrink-0"><RouteIcon size={20} /></span>
        <div className="flex-1 min-w-0"><b className="text-[14.5px] block">{fill(c.title, portal)}</b><span className="text-[12px] g-mute block truncate">From {stayName(portal)} to anywhere{t.fare ? ` · from ${inr(t.fare)}` : ''}</span></div>
        <ChevronRight size={18} className="g-mute" />
      </button>
    </Section>
  )
}

/* ---------- Rentals ---------- */
export function Rentals({ block }: { block: Block }) {
  const { open } = useGuest()
  const list = avail(block)
  const rent = (i: Item) => open({ kind: 'rental', item: i, block })
  const card = (i: Item, wide?: boolean) => (
    <article key={i.id} className={cx('g-card overflow-hidden flex flex-col', !wide && 'w-[200px] shrink-0 @2xl:w-auto')}>
      <Photo src={i.image} icon={i.icon} className={wide ? 'h-24' : 'h-28'} />
      <div className="p-3 flex flex-col flex-1">
        <b className="text-[14px] leading-snug">{i.title}</b>
        <span className="text-[12px] g-mute">{i.desc}</span>
        <div className="flex items-center justify-between mt-auto pt-2.5 gap-1"><span><b className="text-[14px]">{inr(i.price || 0)}</b><span className="text-[11.5px] g-mute"> /day</span></span><button className="g-btn sm ghost" onClick={() => rent(i)}>{btnText(block.content, 'rentals')}</button></div>
      </div>
    </article>
  )
  return (
    <Section block={block}>
      <Head c={block.content} />
      {!list.length && <Empty text="Add a scooter, bike or car in the settings panel." />}
      {block.layout === 0 && <div className="g-snap flex gap-3 -mx-4 px-4 pb-1 @2xl:mx-0 @2xl:px-0 @2xl:grid @2xl:grid-cols-3">{list.map(i => card(i))}</div>}
      {block.layout === 1 && <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2.5">{list.map(i => card(i, true))}</div>}
      {block.layout === 2 && list.length > 0 && <div className="g-card divide-y divide-black/5">{list.map(i => <Row key={i.id} icon={i.icon} title={i.title} sub={i.desc || ''} price={<><b>{inr(i.price || 0)}</b><span className="g-mute text-[11px]"> /day</span></>} onClick={() => rent(i)} />)}</div>}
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
  if (sent) return <Done onClose={onClose} title="Transfer request raised" text={`${x} → ${y}, ${fdate(dir === 'back' ? date2 : date)} at ${hm(time)}. Driver details come once it’s confirmed.`} />
  const send = () => {
    const when = dir === 'both' ? `${fdate(date)} and back ${fdate(date2)}` : fdate(dir === 'back' ? date2 : date)
    submit({ kind: 'Transport', title: `${x} → ${y}${dir === 'both' ? ' (return)' : ''}`, detail: ['Transfer', `${when} ${hm(time)}`, `${pax} guest${pax > 1 ? 's' : ''}`, ref && `${travel} ${ref}`].filter(Boolean).join(' · '), amount: total })
    setSent(true)
  }
  return (
    <Frame title="Request a transfer" onClose={onClose} footer={<Total amount={total}><button className="g-btn" onClick={send}>Raise request</button></Total>}>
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
  const { portal, mode } = useGuest()
  const submit = useSubmit()
  const t = block.content.trip || { vehicles: [], fare: 0 }
  const title = fill(block.content.title, portal) || 'Plan your own trip', intro = fill(block.content.description, portal)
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
  const ideas = Array.from(new Set(portal.pages.flatMap(pg => pg.blocks).filter(b => b.type === 'transfers').flatMap(b => b.content.items || []).map(i => fill(i.from, portal)).filter(Boolean).concat(['Tiger Point', 'Bhushi Dam', 'Karla Caves']))).slice(0, 5)
  const ok = !!(from.trim() && to.trim() && from.trim() !== to.trim())
  const [locating, setLocating] = useState(false), [geoErr, setGeoErr] = useState('')
  const locate = () => {
    if (mode !== 'guest' || !navigator.geolocation) { setFrom('Current location'); return }
    setLocating(true); setGeoErr('')
    navigator.geolocation.getCurrentPosition(
      p => { setLocating(false); const v = `${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; if (from === stay) setTo(v); else setFrom(v) },
      () => { setLocating(false); setGeoErr('Couldn’t get your location. Type the place instead.') },
      { enableHighAccuracy: true, timeout: 10000 })
  }
  if (sent) return <Done onClose={onClose} title="Trip request raised" text={`${from.split(',')[0]} → ${to.split(',')[0]}, ${fdate(date)} at ${hm(time)}. We’ll send the fare and driver on WhatsApp.`} />
  const send = () => {
    submit({ kind: 'Transport', title: `${from.split(',')[0]} → ${to.split(',')[0]}${ret ? ' (return)' : ''}`, detail: ['Own trip', `${fdate(date)} ${hm(time)}`, `${pax} guest${pax > 1 ? 's' : ''}`, veh, note].filter(Boolean).join(' · '), amount: 0, quote: true, route: [from, to] })
    setSent(true)
  }
  const Pin = ({ end }: { end?: boolean }) => end ? <MapPin size={14} className="g-brand shrink-0" /> : <span className="size-2.5 rounded-full border-2 border-[var(--g-brand)] shrink-0" />
  return (
    <Frame title={title} onClose={onClose} footer={<div><button className="g-btn w-full" disabled={!ok} onClick={send}>{btnText(block.content, 'trip')}</button><p className="text-[11.5px] text-center mt-2 g-mute">{t.fare ? `Fares from ${inr(t.fare)}. ` : ''}Nothing is charged until you accept the fare.</p></div>}>
      {intro && <p className="text-[13px] g-mute -mt-1 mb-3">{intro}</p>}
      <div className="relative g-card">
        <label className="flex items-center gap-3 px-3.5 h-12 border-b border-black/5"><Pin /><span className="sr-only">From</span><input value={from} onChange={e => setFrom(e.target.value)} placeholder="Pickup location" className="flex-1 bg-transparent outline-none text-[14px]" /></label>
        <label className="flex items-center gap-3 px-3.5 h-12"><Pin end /><span className="sr-only">To</span><input autoFocus value={to} onChange={e => setTo(e.target.value)} placeholder="Where to?" className="flex-1 bg-transparent outline-none text-[14px] pr-10" /></label>
        <button aria-label="Swap pickup and drop" onClick={() => { setFrom(to); setTo(from) }} className="absolute right-3 top-1/2 -translate-y-1/2 size-8 rounded-full bg-white border border-black/10 grid place-items-center shadow-sm cursor-pointer"><ArrowUpDown size={14} className="g-brand" /></button>
      </div>
      <div className="flex items-center gap-3 mt-2">
        <button onClick={locate} className="text-[12.5px] g-brand font-semibold inline-flex items-center gap-1 cursor-pointer"><LocateFixed size={13} />{locating ? 'Finding you…' : 'Use my current location'}</button>
        {ok && <a href={dirUrl(from, to)} target="_blank" rel="noopener noreferrer" onClick={e => { if (mode !== 'guest') e.preventDefault() }} className="text-[12.5px] g-brand font-semibold inline-flex items-center gap-1 ml-auto">Open in Google Maps<ArrowUpRight size={13} /></a>}
      </div>
      {geoErr && <p className="text-[12px] text-[#b4472a] mt-1">{geoErr}</p>}
      <RouteMap from={from || stay} to={ok ? to : ''} className="h-44 mt-3" />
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
  if (sent) return <Done onClose={onClose} title="Rental request raised" text={`${qty > 1 ? qty + ' × ' : ''}${item.title} from ${fdate(date)} for ${days} day${days > 1 ? 's' : ''}. ${item.extra ? 'Keep ready: ' + item.extra.toLowerCase() + '.' : ''}`} />
  const send = () => {
    submit({ kind: 'Transport', title: `${item.title} rental`, detail: ['Rental', `${fdate(date)} · ${days} day${days > 1 ? 's' : ''}`, qty > 1 && `Qty ${qty}`, how === 'stay' ? `Delivered to ${stayName(portal)}` : 'Guest picks up'].filter(Boolean).join(' · '), amount: total })
    setSent(true)
  }
  return (
    <Frame title="Rent a vehicle" onClose={onClose} footer={<Total amount={total}><button className="g-btn" onClick={send}>Raise request</button></Total>}>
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
