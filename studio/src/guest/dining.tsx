import { useState } from 'react'
import { Clock, MapPin, UtensilsCrossed, ChevronRight, Plus, Minus, Check, Info } from 'lucide-react'
import type { Block, BuffetSession, FoodItem, Portal } from '../types'
import { cx, fill, inr } from '../lib'
import { Photo, VegMark, useGuest } from './context'
import { Head, Section } from './sections'

const t12 = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}` }
export const hours = (a: string, b: string) => `${t12(a)} – ${t12(b)}`
const ALL = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const dayText = (d: string[]) => d.length === 7 ? 'Every day' : d.length === 0 ? 'No days set' : d.length === 5 && !d.includes('Sat') && !d.includes('Sun') ? 'Weekdays' : ALL.filter(x => d.includes(x)).join(', ')

/** Whether this guest's plan includes an 'included' buffet. */
export const included = (s: BuffetSession, p: Portal) => s.mode === 'included' && s.plans.includes(p.booking.breakfast ? 'Bed & breakfast' : 'Room only')

export function BuffetCard({ s, compact }: { s: BuffetSession; compact?: boolean }) {
  const { portal, open } = useGuest()
  const inc = included(s, portal)
  return (
    <article className="g-card overflow-hidden">
      {!compact && <Photo src={s.images[0]} icon="soup" className="h-36"><span className="absolute top-2.5 left-2.5 g-chip bg-white/90 g-brand">{s.meal}</span></Photo>}
      <div className="p-4">
        <div className="flex items-start gap-2">
          <h3 className="g-h text-[17px] flex-1">{s.name}</h3>
          {s.mode === 'included'
            ? <span className={cx('g-chip shrink-0', inc ? 'g-soft' : 'bg-black/5 g-mute')}>{inc ? <><Check size={12} />Included</> : 'Not in your plan'}</span>
            : <span className="g-chip g-sec shrink-0">{inr(s.priceAdult)} / adult</span>}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-[12.5px] g-mute">
          <span className="inline-flex items-center gap-1"><Clock size={13} />{dayText(s.days)} · {hours(s.start, s.end)}</span>
          <span className="inline-flex items-center gap-1"><MapPin size={13} />{s.location}</span>
        </div>
        {s.description && <p className="text-[13px] mt-2 leading-relaxed">{fill(s.description, portal)}</p>}
        {s.finished && !s.paused && <p className="text-[12.5px] mt-2 rounded-lg bg-black/[.04] px-2.5 py-1.5"><b>Finished for now:</b> {s.finished}</p>}
        {s.paused && <p className="text-[12.5px] mt-2 rounded-lg bg-amber-50 text-amber-900 px-2.5 py-1.5 font-medium">Not available right now. Please check with reception.</p>}
        {s.mode === 'paid' && !s.paused && (
          <div className="flex items-center justify-between mt-3 gap-3">
            <span className="text-[12px] g-mute">Children {inr(s.priceChild)}{s.reservation && s.capacity ? ` · ${s.capacity} seats` : ''}</span>
            {s.reservation ? <button className="g-btn sm" onClick={() => open({ kind: 'buffet', session: s })}>Request a table</button> : <span className="text-[12px] font-medium">Walk in, pay at the counter</span>}
          </div>
        )}
        {s.mode === 'included' && !inc && <p className="text-[12px] g-mute mt-2 flex gap-1.5"><Info size={13} className="shrink-0 mt-0.5" />Included with {s.plans.join(', ')}. Ask reception to add it to your stay.</p>}
      </div>
    </article>
  )
}

function FoodRow({ f }: { f: FoodItem }) {
  const { cart, setCart, open } = useGuest()
  const qty = cart.filter(l => l.item.id === f.id).reduce((a, l) => a + l.qty, 0)
  const add = () => f.addOns.length ? open({ kind: 'food', item: f }) : setCart(c => {
    const k = f.id; const ex = c.find(l => l.key === k)
    return ex ? c.map(l => l.key === k ? { ...l, qty: Math.min(f.maxQty, l.qty + 1) } : l) : [...c, { key: k, item: f, addOns: [], qty: 1 }]
  })
  const sub = () => setCart(c => { const l = [...c].reverse().find(x => x.item.id === f.id); if (!l) return c; return l.qty > 1 ? c.map(x => x === l ? { ...x, qty: x.qty - 1 } : x) : c.filter(x => x !== l) })
  return (
    <div className={cx('flex gap-3 py-3.5', !f.available && 'opacity-50')}>
      <div className="flex-1">
        <div className="flex items-center gap-1.5"><VegMark veg={f.veg} /><b className="text-[14px]">{f.name}</b></div>
        <p className="text-[12px] g-mute mt-0.5 line-clamp-2">{f.desc}</p>
        <p className="text-[13.5px] font-semibold mt-1">{inr(f.price)} <span className="text-[11.5px] font-normal g-mute">· {f.prep} min</span></p>
      </div>
      <div className="relative shrink-0 w-[92px]">
        <Photo src={f.image} icon="soup" className="h-[84px] g-img" />
        <div className="absolute -bottom-2.5 inset-x-2">
          {!f.available ? <span className="block text-center bg-white rounded-lg h-8 leading-8 text-[11.5px] font-semibold shadow">Sold out</span>
            : qty ? (
              <div className="flex items-center justify-between g-bgbrand rounded-lg h-8 shadow px-1">
                <button aria-label="Remove one" onClick={sub} className="size-7 grid place-items-center cursor-pointer"><Minus size={14} /></button>
                <b className="text-[13px]">{qty}</b>
                <button aria-label="Add one" onClick={add} className="size-7 grid place-items-center cursor-pointer"><Plus size={14} /></button>
              </div>
            ) : <button onClick={add} className="g-act w-full bg-white g-brand rounded-lg h-8 text-[13px] font-bold shadow cursor-pointer">ADD{f.addOns.length ? '+' : ''}</button>}
        </div>
      </div>
    </div>
  )
}

export function Menu() {
  const { portal } = useGuest()
  const o = portal.dining.ordering
  const cats = o.categories.filter(c => c.items.length)
  const [cat, setCat] = useState<string>('all')
  const shown = cat === 'all' ? cats : cats.filter(c => c.id === cat)
  return (
    <div>
      <div className="g-card p-4 flex gap-3 items-center">
        <span className="g-bgbrand size-11 rounded-xl grid place-items-center shrink-0"><UtensilsCrossed size={20} /></span>
        <div className="flex-1"><b className="text-[15px] block">{o.name}</b><span className="text-[12px] g-mute">{hours(o.open, o.close)} · {[o.inRoom && 'In-room dining', o.pickup && 'Pickup'].filter(Boolean).join(' or ')}{o.minOrder ? ` · Min ${inr(o.minOrder)}` : ''}</span></div>
      </div>
      {o.description && <p className="text-[13px] g-mute mt-2.5">{o.description}</p>}
      {cats.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto no-bar mt-3 -mx-4 px-4">
          {[['all', 'All'], ...cats.map(c => [c.id, c.name])].map(([id, n]) => <button key={id} onClick={() => setCat(id)} className={cx('g-chip h-8 px-3.5 shrink-0 cursor-pointer', cat === id ? 'g-bgbrand' : 'bg-white shadow-sm')}>{n}</button>)}
        </div>
      )}
      {!cats.length && <p className="text-sm g-mute mt-3">The menu is being updated. Please check back soon.</p>}
      {shown.map(c => (
        <div key={c.id} className="mt-4">
          <h4 className="text-[12px] uppercase tracking-wider font-semibold g-mute">{c.name}</h4>
          <div className="divide-y divide-black/5 pb-2">{c.items.map(f => <FoodRow key={f.id} f={f} />)}</div>
        </div>
      ))}
    </div>
  )
}

function Off({ block, text }: { block: Block; text: string }) {
  const { mode } = useGuest()
  return mode === 'builder' ? <Section block={block}><Head c={block.content} /><div className="g-card p-5 text-center text-[13px] g-mute border-2 border-dashed border-black/10">{text}</div></Section> : null
}

function Banner({ img, icon, title, sub, cta, onClick }: { img?: string; icon: string; title: string; sub: string; cta: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-left cursor-pointer w-full block">
      <Photo src={img} icon={icon} className="h-44 @2xl:h-60 g-card">
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 @2xl:p-6 text-white flex items-end gap-3">
          <div className="flex-1"><b className="g-h text-[22px] @2xl:text-[28px] block">{title}</b><span className="text-[12.5px] opacity-90">{sub}</span></div>
          <span className="g-btn sm light shrink-0">{cta}<ChevronRight size={15} /></span>
        </div>
      </Photo>
    </button>
  )
}

/* ---------- Buffet ---------- */
export function BuffetSection({ block }: { block: Block }) {
  const { portal, open } = useGuest()
  const { buffet } = portal.dining
  const ss = [...buffet.sessions].sort((a, b) => a.start.localeCompare(b.start))
  if (!buffet.enabled || !ss.length) return <Off block={block} text={!buffet.enabled ? 'Buffet is switched off in Dining setup. Guests won’t see this section.' : 'No buffet sessions yet. Add one in Dining setup.'} />
  if (block.layout === 0) return (
    <Section block={block}>
      <Head c={block.content} />
      <div className="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-2">{ss.map(s => <BuffetCard key={s.id} s={s} />)}</div>
    </Section>
  )
  if (block.layout === 1) return (
    <Section block={block}>
      <Head c={block.content} />
      <div className="g-card divide-y divide-black/5">
        {ss.map(s => { const inc = included(s, portal); return (
          <div key={s.id} className="flex items-center gap-3 px-4 py-3.5">
            <div className="w-16 shrink-0 text-center"><b className="text-[15px] block leading-tight">{t12(s.start)}</b><span className="text-[11px] g-mute">to {t12(s.end)}</span></div>
            <span className="w-px self-stretch bg-black/10" />
            <div className="flex-1 min-w-0">
              <b className="text-[14px] block truncate">{s.name}</b>
              <span className="text-[12px] g-mute block truncate">{dayText(s.days)} · {s.location}</span>
              {s.mode === 'included' ? <span className={cx('text-[12px] font-semibold', inc ? 'g-brand' : 'g-mute')}>{inc ? 'Included in your stay' : 'Not in your plan'}</span>
                : <span className="text-[12px] font-semibold">{inr(s.priceAdult)} <span className="font-normal g-mute">/ adult</span></span>}
            </div>
            {s.paused ? <span className="text-[11.5px] font-semibold g-mute">Not available</span> : s.mode === 'paid' && s.reservation && <button className="g-btn sm" onClick={() => open({ kind: 'buffet', session: s })}>Request</button>}
          </div>) })}
      </div>
    </Section>
  )
  const first = ss[0]
  return (
    <Section block={block}>
      <Banner img={ss.find(s => s.images[0])?.images[0]} icon="soup" title={fill(block.content.title, portal) || 'Buffet'} sub={ss.length > 1 ? `${ss.length} sessions · first at ${t12(first.start)}` : `${first.name} · ${hours(first.start, first.end)}`} cta="See timings" onClick={() => open({ kind: 'dining', view: 'buffet', block })} />
    </Section>
  )
}

/* ---------- Food menu ---------- */
function useAdd(f: FoodItem) {
  const { cart, setCart, open } = useGuest()
  const qty = cart.filter(l => l.item.id === f.id).reduce((a, l) => a + l.qty, 0)
  const add = () => f.addOns.length ? open({ kind: 'food', item: f }) : setCart(c => {
    const ex = c.find(l => l.key === f.id)
    return ex ? c.map(l => l.key === f.id ? { ...l, qty: Math.min(f.maxQty, l.qty + 1) } : l) : [...c, { key: f.id, item: f, addOns: [], qty: 1 }]
  })
  return { qty, add }
}
function DishCard({ f }: { f: FoodItem }) {
  const { qty, add } = useAdd(f)
  return (
    <article className="g-card overflow-hidden w-[168px] shrink-0 @2xl:w-auto flex flex-col">
      <Photo src={f.image} icon="soup" className="h-28" />
      <div className="p-3 flex flex-col flex-1">
        <div className="flex items-start gap-1.5"><span className="mt-[3px]"><VegMark veg={f.veg} /></span><b className="text-[13.5px] leading-snug line-clamp-2">{f.name}</b></div>
        <div className="flex items-center justify-between mt-auto pt-2"><b className="text-[13.5px]">{inr(f.price)}</b>
          <button onClick={add} className={cx('g-act h-8 px-3 rounded-lg text-[12.5px] font-bold cursor-pointer', qty ? 'g-bgbrand' : 'g-soft')}>{qty ? `${qty} added` : 'ADD'}</button></div>
      </div>
    </article>
  )
}

export function MenuSection({ block }: { block: Block }) {
  const { portal, open } = useGuest()
  const o = portal.dining.ordering
  const dishes = o.categories.flatMap(c => c.items).filter(f => f.available)
  if (!o.enabled) return <Off block={block} text="Food ordering is switched off in Dining setup. Guests won’t see this section." />
  const full = () => open({ kind: 'dining', view: 'menu', block })
  if (block.layout === 0) return <Section block={block}><Head c={block.content} /><Menu /></Section>
  if (block.layout === 1) return (
    <Section block={block}>
      <Head c={block.content} action={<button onClick={full} className="text-[13px] font-semibold g-brand inline-flex items-center cursor-pointer whitespace-nowrap">Full menu<ChevronRight size={15} /></button>} />
      <div className="g-snap flex gap-3 -mx-4 px-4 pb-1 @2xl:mx-0 @2xl:px-0 @2xl:grid @2xl:grid-cols-4">{dishes.slice(0, 8).map(f => <DishCard key={f.id} f={f} />)}</div>
      <p className="text-[12px] g-mute mt-2.5">{[o.inRoom && 'Delivered to your room', o.pickup && 'or pick up'].filter(Boolean).join(' ')} · {hours(o.open, o.close)}</p>
    </Section>
  )
  return (
    <Section block={block}>
      <Banner img={dishes.find(f => f.image)?.image} icon="utensils" title={fill(block.content.title, portal) || o.name} sub={`${o.name} · ${hours(o.open, o.close)}`} cta="Order now" onClick={full} />
    </Section>
  )
}
