import { useState, type ReactNode } from 'react'
import { X, Check, Minus, Plus, ShoppingBag, ChevronRight, ChevronLeft } from 'lucide-react'
import type { GuestRequest, Item } from '../types'
import { useStore } from '../store'
import { cx, inr, nights, uid, fdate } from '../lib'
import { DEF } from '../data/registry'
import { iconFor } from '../data/icons'
import { Photo, VegMark, useGuest, type Sheet } from './context'
import { BuffetCard, Menu, dayText, hours } from './dining'
import { RentalSheet, RouteSheet, TripSheet } from './transport'
import { useMine } from './GuestShell'
import { ago } from '../lib'

export function Frame({ title, onClose, children, footer }: { title?: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const { desktop } = useGuest()
  return (
    <div className={cx('absolute inset-0 z-30 bg-black/40 flex anim-fade', desktop ? 'items-center justify-center p-6' : 'items-end')} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title || 'Details'} className={cx('g-root bg-[var(--g-bg)] w-full max-h-[88%] flex flex-col shadow-2xl', desktop ? 'max-w-lg rounded-2xl anim-pop' : 'rounded-t-[22px] anim-up')}>
        <div className="flex items-center gap-2 px-4 pt-3 pb-2">
          {!desktop && <span className="absolute left-1/2 -translate-x-1/2 top-1.5 w-10 h-1 rounded-full bg-black/15" />}
          <b className="flex-1 text-[15px] pt-1">{title}</b>
          <button aria-label="Close" onClick={onClose} className="size-8 grid place-items-center rounded-full bg-black/5 cursor-pointer"><X size={16} /></button>
        </div>
        <div className="overflow-y-auto px-4 pb-4 flex-1">{children}</div>
        {footer && <div className="px-4 py-3 border-t border-black/5 bg-white">{footer}</div>}
      </div>
    </div>
  )
}

export function Stepper({ value, set, min = 1, max = 20, label }: { value: number; set: (n: number) => void; min?: number; max?: number; label: string }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-[14px]">{label}</span>
      <div className="flex items-center gap-3">
        <button aria-label={'Fewer ' + label} disabled={value <= min} onClick={() => set(value - 1)} className="size-8 rounded-full border border-black/15 grid place-items-center disabled:opacity-30 cursor-pointer"><Minus size={14} /></button>
        <b className="w-5 text-center text-[15px]">{value}</b>
        <button aria-label={'More ' + label} disabled={value >= max} onClick={() => set(value + 1)} className="size-8 rounded-full border border-black/15 grid place-items-center disabled:opacity-30 cursor-pointer"><Plus size={14} /></button>
      </div>
    </div>
  )
}

export function Chips<T extends string>({ value, set, opts }: { value: T; set: (v: T) => void; opts: [T, string][] }) {
  return <div className="flex flex-wrap gap-1.5">{opts.map(([v, l]) => <button key={v} onClick={() => set(v)} className={cx('g-chip h-8 px-3 cursor-pointer', value === v ? 'g-bgbrand' : 'bg-white border border-black/10')}>{l}</button>)}</div>
}

export function Done({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const { open, mode } = useGuest()
  return (
    <Frame onClose={onClose}>
      <div className="text-center py-6">
        <span className="g-bgbrand size-14 rounded-full grid place-items-center mx-auto anim-pop"><Check size={26} /></span>
        <h3 className="g-h text-[22px] mt-4">{title}</h3>
        <p className="text-[13.5px] g-mute mt-1.5 max-w-[30ch] mx-auto">{text}</p>
        <div className="flex flex-col items-center gap-2 mt-5">
          <button className="g-btn" onClick={onClose}>Back to your stay</button>
          {mode === 'guest' && <button className="text-[13px] font-semibold g-brand cursor-pointer h-9" onClick={() => open({ kind: 'mine' })}>Track it in My requests</button>}
        </div>
      </div>
    </Frame>
  )
}

export function useSubmit() {
  const { portal, mode } = useGuest()
  const { set } = useStore()
  return (r: Pick<GuestRequest, 'kind' | 'title' | 'detail' | 'amount' | 'quote'>) => {
    if (mode !== 'guest') return
    set(s => { s.requests.unshift({ id: uid('r'), portalId: portal.id, at: Date.now(), guest: portal.booking.fullName, room: portal.booking.room, status: 'New', ...r }) })
  }
}

const SLOTS = ['07:00', '09:00', '11:00', '14:00', '16:00', '18:00', '20:00']
export const t12 = (t: string) => { const [h] = t.split(':').map(Number); return `${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}` }

function RequestSheet({ item, blockType, confirm, onClose }: { item: Item; blockType: string; confirm?: string; onClose: () => void }) {
  const { portal } = useGuest()
  const submit = useSubmit()
  const b = portal.booking
  const kind = (DEF[blockType as keyof typeof DEF]?.kind || 'Service') as GuestRequest['kind']
  const n = nights(b.checkIn, b.checkOut)
  const [day, setDay] = useState<'today' | 'tomorrow' | 'later'>('today')
  const [time, setTime] = useState(kind === 'Assistance' ? 'asap' : '09:00')
  const [qty, setQty] = useState(kind === 'Experience' ? b.guests : 1)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const perPerson = /person/.test(item.unit || '')
  const total = kind === 'Room upgrade' ? (item.price || 0) * n : (item.price || 0) * qty
  if (sent) return <Done onClose={onClose} title={kind === 'Room upgrade' && confirm === 'instant' ? 'You’re upgraded!' : 'Request sent'} text={kind === 'Room upgrade' && confirm === 'instant' ? `Enjoy the ${item.title}. Reception will move your bags.` : `${portal.name} will confirm on WhatsApp shortly. ${total ? 'Charges are added to your room bill.' : ''}`} />
  const Icon = iconFor(item.icon)
  const send = () => {
    const when = kind === 'Room upgrade' ? `${n} night${n > 1 ? 's' : ''} · from ${b.roomType}` : kind === 'Assistance' ? (time === 'asap' ? 'As soon as possible' : `Today ${t12(time)}`) : `${perPerson || kind === 'Experience' ? `${qty} guest${qty > 1 ? 's' : ''}` : `Qty ${qty}`} · ${day === 'later' ? 'later in stay' : day} ${t12(time)}`
    submit({ kind, title: item.title, detail: [when, note].filter(Boolean).join(' · '), amount: total })
    setSent(true)
  }
  return (
    <Frame title={kind === 'Assistance' ? 'Request' : kind === 'Room upgrade' ? 'Room upgrade' : 'Book'} onClose={onClose}
      footer={<div className="flex items-center gap-3">{total > 0 && <div className="flex-1"><span className="text-[11.5px] g-mute block">Total</span><b className="text-[17px]">{inr(total)}</b></div>}<button className={cx('g-btn', !total && 'w-full')} onClick={send}>{kind === 'Room upgrade' ? (confirm === 'instant' ? 'Upgrade now' : 'Request upgrade') : kind === 'Assistance' ? 'Send request' : 'Confirm booking'}</button></div>}>
      {item.image ? <Photo src={item.image} icon={item.icon} className="h-40 g-img" /> : <span className="g-soft size-12 rounded-2xl grid place-items-center"><Icon size={22} /></span>}
      <h3 className="g-h text-[22px] mt-3">{item.title}</h3>
      {item.desc && <p className="text-[13.5px] g-mute mt-1 whitespace-pre-line">{item.desc}</p>}
      {item.price ? <p className="mt-2 text-[14px]"><b>{inr(item.price)}</b> <span className="g-mute">{kind === 'Room upgrade' ? 'extra per night' : item.unit}</span></p> : null}
      {kind === 'Room upgrade' ? (
        <div className="g-card p-3.5 mt-4 text-[13px] space-y-1.5">
          <div className="flex justify-between"><span className="g-mute">Your stay</span><b>{fdate(b.checkIn)} – {fdate(b.checkOut)}</b></div>
          <div className="flex justify-between"><span className="g-mute">From</span><b>{b.roomType}</b></div>
          <div className="flex justify-between"><span className="g-mute">{inr(item.price || 0)} × {n} night{n > 1 ? 's' : ''}</span><b>{inr(total)}</b></div>
          <p className="g-mute text-[12px] pt-1">{confirm === 'instant' ? 'Confirmed instantly. Pay at checkout.' : 'The team confirms availability within 30 minutes. You pay only if confirmed.'}</p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div><p className="text-[12.5px] font-semibold mb-2">When</p>
            {kind === 'Assistance' ? <Chips value={time} set={setTime} opts={[['asap', 'As soon as possible'], ['14:00', 'This afternoon'], ['18:00', 'This evening']]} />
              : <><Chips value={day} set={setDay} opts={[['today', 'Today'], ['tomorrow', 'Tomorrow'], ['later', 'Later in stay']]} />
                <div className="flex gap-1.5 mt-2 overflow-x-auto no-bar">{SLOTS.map(s => <button key={s} onClick={() => setTime(s)} className={cx('h-8 px-3 rounded-lg text-[12.5px] font-medium shrink-0 cursor-pointer', time === s ? 'g-soft ring-1 ring-[var(--g-brand)]' : 'bg-white border border-black/10')}>{t12(s)}</button>)}</div></>}
          </div>
          {kind !== 'Assistance' && <div className="g-card px-3.5"><Stepper label={perPerson || kind === 'Experience' ? 'Guests' : 'Quantity'} value={qty} set={setQty} max={12} /></div>}
          <label className="block"><span className="text-[12.5px] font-semibold">Note for the team</span>
            <textarea value={note} onChange={e => setNote(e.target.value)} placeholder={kind === 'Transport' ? 'Flight number, pickup point…' : 'Anything we should know?'} className="mt-1.5 w-full min-h-[64px] p-3 rounded-xl bg-white border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]" /></label>
        </div>
      )}
    </Frame>
  )
}

function BuffetSheet({ s, onClose }: { s: import('../types').BuffetSession; onClose: () => void }) {
  const submit = useSubmit()
  const [ad, setAd] = useState(2), [ch, setCh] = useState(0)
  const [sent, setSent] = useState(false)
  const total = ad * s.priceAdult + ch * s.priceChild
  if (sent) return <Done onClose={onClose} title="Table reserved" text={`${s.name}, ${dayText(s.days)} at ${hours(s.start, s.end).split(' – ')[0]}. Show this at ${s.location}.`} />
  return (
    <Frame title="Reserve a table" onClose={onClose} footer={<div className="flex items-center gap-3"><div className="flex-1"><span className="text-[11.5px] g-mute block">Total</span><b className="text-[17px]">{inr(total)}</b></div><button className="g-btn" disabled={!ad} onClick={() => { submit({ kind: 'Buffet', title: s.name, detail: `${ad} adult${ad > 1 ? 's' : ''}${ch ? `, ${ch} child${ch > 1 ? 'ren' : ''}` : ''} · ${dayText(s.days)}`, amount: total }); setSent(true) }}>Reserve</button></div>}>
      <BuffetCard s={s} compact />
      <div className="g-card px-3.5 mt-3 divide-y divide-black/5">
        <Stepper label={`Adults · ${inr(s.priceAdult)}`} value={ad} set={setAd} min={1} max={Math.min(12, s.capacity || 12)} />
        <Stepper label={`Children · ${inr(s.priceChild)}`} value={ch} set={setCh} min={0} max={8} />
      </div>
      {s.contact && <p className="text-[12px] g-mute mt-3">Questions? Contact {s.contact}.</p>}
    </Frame>
  )
}

function FoodSheet({ f, onClose }: { f: import('../types').FoodItem; onClose: () => void }) {
  const { setCart } = useGuest()
  const [picked, setPicked] = useState<string[]>([])
  const [qty, setQty] = useState(1)
  const total = (f.price + f.addOns.filter(a => picked.includes(a.id)).reduce((s, a) => s + a.price, 0)) * qty
  return (
    <Frame title="Customise" onClose={onClose} footer={<button className="g-btn w-full" onClick={() => { setCart(c => [...c, { key: uid('l'), item: f, addOns: picked, qty }]); onClose() }}>Add to order · {inr(total)}</button>}>
      <Photo src={f.image} icon="soup" className="h-40 g-img" />
      <div className="flex items-center gap-1.5 mt-3"><VegMark veg={f.veg} /><h3 className="g-h text-[20px]">{f.name}</h3></div>
      <p className="text-[13px] g-mute mt-1">{f.desc}</p>
      {f.addOns.length > 0 && <><p className="text-[12.5px] font-semibold mt-4 mb-1">Add-ons</p>
        <div className="g-card divide-y divide-black/5">{f.addOns.map(a => (
          <label key={a.id} className="flex items-center gap-3 px-3.5 h-12 cursor-pointer">
            <input type="checkbox" checked={picked.includes(a.id)} onChange={e => setPicked(p => e.target.checked ? [...p, a.id] : p.filter(x => x !== a.id))} className="size-4 accent-[var(--g-brand)]" />
            <span className="flex-1 text-[14px]">{a.name}</span><span className="text-[13px] g-mute">+{inr(a.price)}</span>
          </label>))}</div></>}
      <div className="g-card px-3.5 mt-3"><Stepper label="Quantity" value={qty} set={setQty} max={f.maxQty} /></div>
    </Frame>
  )
}

const lineTotal = (l: import('./context').CartLine) => (l.item.price + l.item.addOns.filter(a => l.addOns.includes(a.id)).reduce((s, a) => s + a.price, 0)) * l.qty

function CartSheet({ onClose }: { onClose: () => void }) {
  const { portal, cart, setCart } = useGuest()
  const submit = useSubmit()
  const o = portal.dining.ordering
  const [method, setMethod] = useState<'room' | 'pickup'>(o.inRoom ? 'room' : 'pickup')
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const total = cart.reduce((s, l) => s + lineTotal(l), 0)
  const prep = Math.max(0, ...cart.map(l => l.item.prep))
  const short = o.minOrder - total
  if (sent) return <Done onClose={onClose} title="Order placed" text={`${method === 'room' ? `Arriving at room ${portal.booking.room}` : `Ready for pickup at ${o.name}`} in about ${prep + 10} minutes.`} />
  return (
    <Frame title="Your order" onClose={onClose}
      footer={<div><button className="g-btn w-full" disabled={!cart.length || short > 0} onClick={() => {
        submit({ kind: 'Food order', title: `${cart.reduce((a, l) => a + l.qty, 0)} items · ${method === 'room' ? 'In-room dining' : 'Pickup'}`, detail: cart.map(l => `${l.item.name}${l.qty > 1 ? ' ×' + l.qty : ''}`).join(', ') + (note ? ' · ' + note : ''), amount: total })
        setCart(() => []); setSent(true)
      }}>Place order · {inr(total)}</button>{short > 0 && <p className="text-[12px] text-center mt-2 g-mute">Add {inr(short)} more to reach the {inr(o.minOrder)} minimum.</p>}</div>}>
      {!cart.length && <p className="text-[14px] g-mute py-6 text-center">Your order is empty.</p>}
      <div className="g-card divide-y divide-black/5">
        {cart.map(l => (
          <div key={l.key} className="flex items-center gap-3 px-3.5 py-3">
            <VegMark veg={l.item.veg} />
            <div className="flex-1"><b className="text-[13.5px] block">{l.item.name}</b>{l.addOns.length > 0 && <span className="text-[11.5px] g-mute">+ {l.item.addOns.filter(a => l.addOns.includes(a.id)).map(a => a.name).join(', ')}</span>}</div>
            <div className="flex items-center gap-2 border border-black/10 rounded-lg h-8 px-1">
              <button aria-label="Fewer" onClick={() => setCart(c => l.qty > 1 ? c.map(x => x.key === l.key ? { ...x, qty: x.qty - 1 } : x) : c.filter(x => x.key !== l.key))} className="size-6 grid place-items-center cursor-pointer"><Minus size={13} /></button>
              <b className="text-[13px] w-4 text-center">{l.qty}</b>
              <button aria-label="More" disabled={l.qty >= l.item.maxQty} onClick={() => setCart(c => c.map(x => x.key === l.key ? { ...x, qty: x.qty + 1 } : x))} className="size-6 grid place-items-center cursor-pointer disabled:opacity-30"><Plus size={13} /></button>
            </div>
            <b className="text-[13.5px] w-16 text-right">{inr(lineTotal(l))}</b>
          </div>
        ))}
      </div>
      {cart.length > 0 && <>
        <p className="text-[12.5px] font-semibold mt-4 mb-2">How would you like it?</p>
        <Chips value={method} set={setMethod} opts={[...(o.inRoom ? [['room', `Deliver to room ${portal.booking.room}`]] as ['room', string][] : []), ...(o.pickup ? [['pickup', `Pick up at ${o.name}`]] as ['pickup', string][] : [])]} />
        <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Cooking instructions, allergies…" className="mt-3 w-full min-h-[60px] p-3 rounded-xl bg-white border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]" />
        {o.instructions && <p className="text-[12px] g-mute mt-2">{o.instructions}</p>}
        <p className="text-[12px] g-mute mt-1">Ready in about {prep + 10} minutes.</p>
      </>}
    </Frame>
  )
}

export function CartBar() {
  const { cart, open, sheet } = useGuest()
  if (!cart.length || sheet?.kind === 'cart') return null
  const n = cart.reduce((a, l) => a + l.qty, 0), total = cart.reduce((s, l) => s + lineTotal(l), 0)
  return (
    <div className="absolute inset-x-3 bottom-[72px] z-20 anim-pop">
      <button onClick={() => open({ kind: 'cart' })} className="w-full g-bgbrand h-13 py-3 px-4 rounded-2xl shadow-xl flex items-center gap-3 cursor-pointer">
        <ShoppingBag size={18} /><span className="flex-1 text-left text-[14px] font-semibold">{n} item{n > 1 ? 's' : ''} · {inr(total)}</span><span className="text-[13.5px] font-semibold flex items-center">View order<ChevronRight size={16} /></span>
      </button>
    </div>
  )
}

export function SheetHost() {
  const { sheet, open, portal, go } = useGuest()
  if (!sheet) return null
  const close = () => open(null)
  const s: Sheet = sheet
  switch (s.kind) {
    case 'request': return <RequestSheet item={s.item} blockType={s.block.type} confirm={s.block.content.confirm} onClose={close} />
    case 'route': return <RouteSheet item={s.item} onClose={close} />
    case 'trip': return <TripSheet block={s.block} onClose={close} />
    case 'rental': return <RentalSheet item={s.item} onClose={close} />
    case 'buffet': return <BuffetSheet s={s.session} onClose={close} />
    case 'food': return <FoodSheet f={s.item} onClose={close} />
    case 'cart': return <CartSheet onClose={close} />
    case 'info': {
      const I = iconFor(s.item.icon), list = s.list || [], n = list.findIndex(x => x.id === s.item.id)
      const prev = n > 0 ? list[n - 1] : null, next = n >= 0 && n < list.length - 1 ? list[n + 1] : null
      const step = (x: Item) => open({ kind: 'info', item: x, list })
      return (
      <Frame title={s.item.title} onClose={close} footer={list.length > 1 && n >= 0 ? (
        <div className="flex items-center gap-2">
          <button disabled={!prev} onClick={() => prev && step(prev)} className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-black/[.04] text-left flex items-center gap-1.5 cursor-pointer disabled:opacity-35 disabled:cursor-default"><ChevronLeft size={16} className="shrink-0" /><span className="min-w-0"><span className="block text-[10.5px] g-mute">Previous</span><b className="block text-[13px] truncate">{prev?.title || '—'}</b></span></button>
          <span className="text-[11.5px] g-mute shrink-0 px-1">{n + 1} / {list.length}</span>
          <button disabled={!next} onClick={() => next && step(next)} className="flex-1 min-w-0 h-11 px-3 rounded-xl g-soft text-right flex items-center justify-end gap-1.5 cursor-pointer disabled:opacity-35 disabled:cursor-default"><span className="min-w-0"><span className="block text-[10.5px] opacity-70">Next</span><b className="block text-[13px] truncate">{next?.title || '—'}</b></span><ChevronRight size={16} className="shrink-0" /></button>
        </div>) : undefined}>
        <div key={s.item.id} className="flex gap-3 items-start anim-fade"><span className="g-soft size-11 rounded-xl grid place-items-center shrink-0"><I size={20} /></span><p className="text-[14.5px] whitespace-pre-line leading-relaxed pt-1">{s.item.desc}</p></div>
      </Frame>) }
    case 'dining': return (
      <Frame title={s.view === 'buffet' ? 'Buffet' : portal.dining.ordering.name} onClose={close}>
        {s.view === 'buffet' ? <div className="flex flex-col gap-3">{portal.dining.buffet.sessions.map(x => <BuffetCard key={x.id} s={x} />)}</div> : <Menu />}
      </Frame>)
    case 'upgrades': return (
      <Frame title="Upgrade your room" onClose={close}>
        <div className="flex flex-col gap-3">{(s.block.content.items || []).filter(i => i.available !== false).map(i => (
          <button key={i.id} onClick={() => open({ kind: 'request', item: i, block: s.block })} className="g-card overflow-hidden flex text-left cursor-pointer">
            <Photo src={i.image} icon="bed" className="w-28 min-h-[96px]" />
            <div className="p-3 flex-1"><b className="text-[14.5px]">{i.title}</b><p className="text-[12px] g-mute">{i.desc}</p><p className="text-[13px] mt-1"><b>+{inr(i.price || 0)}</b> <span className="g-mute">/night</span></p></div>
          </button>))}</div>
      </Frame>)
    case 'mine': return <MineSheet onClose={close} />
    case 'more': return (
      <Frame title="More" onClose={close}>
        <div className="g-card divide-y divide-black/5">{portal.pages.filter(p => p.inNav && !p.disabled).slice(4).map(p => { const I = iconFor(p.icon); return (
          <button key={p.id} onClick={() => { close(); go(p.id) }} className="w-full flex items-center gap-3 px-4 h-12 text-left cursor-pointer"><I size={18} className="g-brand" /><span className="flex-1 text-[14px] font-medium">{p.name}</span><ChevronRight size={16} className="g-mute" /></button>) })}</div>
      </Frame>)
  }
}


const STATUS: Record<GuestRequest['status'], [string, string]> = {
  New: ['Waiting for confirmation', 'bg-amber-50 text-amber-800'],
  Quoted: ['Fare ready, please respond', 'bg-[#fdebe4] text-[#b4472a]'],
  Confirmed: ['Confirmed', 'g-soft'],
  Declined: ['Not available', 'bg-black/5 g-mute'],
}

function MineSheet({ onClose }: { onClose: () => void }) {
  const { portal } = useGuest()
  const { set } = useStore()
  const mine = useMine()
  const answer = (id: string, ok: boolean) => set(s => { const r = s.requests.find(x => x.id === id); if (r) r.status = ok ? 'Confirmed' : 'Declined' })
  const total = mine.filter(r => r.status === 'Confirmed').reduce((a, r) => a + r.amount, 0)
  return (
    <Frame title="My requests" onClose={onClose} footer={total > 0 ? <div className="flex justify-between text-[13.5px]"><span className="g-mute">Added to room {portal.booking.room}</span><b>{inr(total)}</b></div> : undefined}>
      {!mine.length && <p className="text-[14px] g-mute py-6 text-center">Nothing booked yet. Bookings and requests you make show up here.</p>}
      <div className="flex flex-col gap-2.5">
        {mine.map(r => { const [label, tone] = STATUS[r.status]; return (
          <div key={r.id} className="g-card p-3.5">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0"><span className="text-[11px] g-mute uppercase tracking-wider font-semibold">{r.kind} · {ago(r.at)}</span><b className="text-[14px] block leading-snug mt-0.5">{r.title}</b></div>
              {r.amount > 0 && r.status !== 'Quoted' && <b className="text-[14px]">{inr(r.amount)}</b>}
            </div>
            <p className="text-[12.5px] g-mute mt-0.5">{r.detail}</p>
            <span className={cx('g-chip mt-2', tone)}>{label}</span>
            {r.status === 'Quoted' && <div className="mt-3 flex items-center gap-2 rounded-xl bg-white border border-black/10 p-2.5">
              <div className="flex-1"><span className="text-[11.5px] g-mute block">Fare from {portal.name}</span><b className="text-[17px]">{inr(r.amount)}</b></div>
              <button className="g-btn sm ghost" onClick={() => answer(r.id, false)}>Decline</button>
              <button className="g-btn sm" onClick={() => answer(r.id, true)}>Accept</button>
            </div>}
          </div>) })}
      </div>
    </Frame>
  )
}
