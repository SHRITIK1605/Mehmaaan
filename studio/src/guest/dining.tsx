import { useState } from 'react'
import { Clock, MapPin, UtensilsCrossed, Soup, ChevronRight, Plus, Minus, Check, Info } from 'lucide-react'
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
        {s.mode === 'paid' && (
          <div className="flex items-center justify-between mt-3 gap-3">
            <span className="text-[12px] g-mute">Children {inr(s.priceChild)}{s.reservation && s.capacity ? ` · ${s.capacity} seats` : ''}</span>
            {s.reservation ? <button className="g-btn sm" onClick={() => open({ kind: 'buffet', session: s })}>Reserve a table</button> : <span className="text-[12px] font-medium">Walk in, pay at the counter</span>}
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
            ) : <button onClick={add} className="w-full bg-white g-brand rounded-lg h-8 text-[13px] font-bold shadow cursor-pointer">ADD{f.addOns.length ? '+' : ''}</button>}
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

export function DiningSection({ block }: { block: Block }) {
  const { portal, mode, open } = useGuest()
  const { buffet, ordering } = portal.dining
  const B = buffet.enabled && buffet.sessions.length > 0, O = ordering.enabled
  const [tab, setTab] = useState<'buffet' | 'menu'>(B ? 'buffet' : 'menu')
  if (!B && !O) return mode === 'builder'
    ? <Section block={block}><Head c={block.content} /><div className="g-card p-5 text-center text-[13px] g-mute border-2 border-dashed border-black/10">No dining method is switched on. Turn on Buffet or Food ordering in Dining setup. Guests won’t see this section until then.</div></Section>
    : null
  const buffets = <div className="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-2">{buffet.sessions.map(s => <BuffetCard key={s.id} s={s} />)}</div>
  if (block.layout === 0) return (
    <Section block={block}>
      <Head c={block.content} />
      {B && <><h3 className="text-[12px] uppercase tracking-wider font-semibold g-mute mb-2 flex items-center gap-1.5"><Soup size={14} />Buffet</h3>{buffets}</>}
      {B && O && <div className="h-px bg-black/10 my-5" />}
      {O && <><h3 className="text-[12px] uppercase tracking-wider font-semibold g-mute mb-2 flex items-center gap-1.5"><UtensilsCrossed size={14} />Order food</h3><Menu /></>}
    </Section>
  )
  if (block.layout === 1) {
    const t = B && O ? tab : B ? 'buffet' : 'menu'
    return (
      <Section block={block}>
        <Head c={block.content} />
        {B && O && (
          <div className="grid grid-cols-2 p-1 rounded-full bg-black/[.05] mb-4" role="tablist">
            {([['buffet', 'Buffet', Soup], ['menu', 'Order food', UtensilsCrossed]] as const).map(([k, l, I]) => (
              <button key={k} role="tab" aria-selected={t === k} onClick={() => setTab(k)} className={cx('h-9 rounded-full text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer', t === k ? 'bg-white shadow-sm g-brand' : 'g-mute')}><I size={15} />{l}</button>
            ))}
          </div>
        )}
        {t === 'buffet' ? buffets : <Menu />}
      </Section>
    )
  }
  const first = buffet.sessions[0]
  const card = (k: 'buffet' | 'menu', title: string, sub: string, img: string | undefined, icon: string) => (
    <button key={k} onClick={() => open({ kind: 'dining', view: k, block })} className="text-left cursor-pointer w-full">
      <Photo src={img} icon={icon} className="h-44 @2xl:h-56 g-card">
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white flex items-end gap-3">
          <div className="flex-1"><b className="g-h text-[21px] block">{title}</b><span className="text-[12.5px] opacity-90">{sub}</span></div>
          <span className="size-9 rounded-full bg-white/95 grid place-items-center text-[var(--g-brand)]"><ChevronRight size={18} /></span>
        </div>
      </Photo>
    </button>
  )
  const firstFood = ordering.categories.flatMap(c => c.items)[0]
  return (
    <Section block={block}>
      <Head c={block.content} />
      <div className="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-2">
        {B && card('buffet', 'Buffet', buffet.sessions.length > 1 ? `${buffet.sessions.length} sessions · from ${hours(first.start, first.end).split(' – ')[0]}` : `${first.name} · ${hours(first.start, first.end)}`, first.images[0], 'soup')}
        {O && card('menu', 'Order food', `${ordering.inRoom ? 'In-room dining' : 'Pickup'} · ${hours(ordering.open, ordering.close)}`, firstFood?.image, 'utensils')}
      </div>
    </Section>
  )
}
