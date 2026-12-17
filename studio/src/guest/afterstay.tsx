import { useState } from 'react'
import { Heart, CalendarHeart, MapPin, ChevronRight, Ticket, Quote, ArrowRight } from 'lucide-react'
import type { Block, Item } from '../types'
import { cx, fdate, fill } from '../lib'
import { btnText } from '../data/registry'
import { Photo, useGuest } from './context'
import { Section, Head } from './sections'
import { Chips, Done, Frame, Stepper, useSubmit } from './sheets'
import { useBrand } from './GuestShell'

/* ---------------- Thank-you note ---------------- */
export function Thanks({ block }: { block: Block }) {
  const { portal, act, mode } = useGuest()
  const c = block.content
  const title = fill(c.title, portal), msg = fill(c.description, portal), sign = fill(c.subtitle, portal)
  const cta = c.cta && (mode !== 'guest' || (c.ctaAction && c.ctaAction !== 'none')) && <button className="g-btn sm" onClick={() => act(c.ctaAction, block)}>{c.cta}</button>
  if (block.layout === 1) return (
    <Section block={block}>
      <div className="g-card overflow-hidden @2xl:grid @2xl:grid-cols-2">
        <Photo src={c.image} icon="help" className="h-48 @2xl:h-full !rounded-none" />
        <div className="p-5 @2xl:p-8">
          <h2 className="g-h text-[22px] @2xl:text-[28px] leading-tight">{title}</h2>
          {msg && <p className="text-[14px] mt-2.5 leading-relaxed whitespace-pre-line">{msg}</p>}
          {sign && <p className="g-h text-[16px] mt-3 g-brand">{sign}</p>}
          {cta && <div className="mt-4">{cta}</div>}
        </div>
      </div>
    </Section>
  )
  if (block.layout === 2) return (
    <Section block={block} className="!py-3">
      <div className="g-bgbrand px-4 py-4 flex items-center gap-3" style={{ borderRadius: 'var(--g-r)' }}>
        <span className="size-10 rounded-full bg-white/15 grid place-items-center shrink-0"><Heart size={18} /></span>
        <div className="flex-1 min-w-0"><b className="text-[15px] block leading-snug">{title}</b>{sign && <span className="text-[12.5px] opacity-80">{sign}</span>}</div>
      </div>
    </Section>
  )
  return (
    <Section block={block}>
      <div className="g-card px-5 py-6 @2xl:px-12 @2xl:py-10 text-center relative overflow-hidden">
        <Quote size={44} className="absolute -top-1 left-3 opacity-[.07]" />
        <span className="g-soft size-12 rounded-full grid place-items-center mx-auto"><Heart size={21} /></span>
        <h2 className="g-h text-[23px] @2xl:text-[30px] mt-3 leading-tight">{title}</h2>
        {msg && <p className="text-[14px] mt-2.5 leading-relaxed max-w-[52ch] mx-auto whitespace-pre-line">{msg}</p>}
        {sign && <p className="g-h text-[17px] mt-4 g-brand">{sign}</p>}
        {cta && <div className="mt-4">{cta}</div>}
      </div>
    </Section>
  )
}

/* ---------------- Book again ---------------- */
export function Rebook({ block }: { block: Block }) {
  const { portal, open } = useGuest()
  const c = block.content
  const go = () => open({ kind: 'stay', block })
  const label = btnText(c, 'rebook')
  const offer = c.subtitle && <span className="g-chip g-soft"><Ticket size={12} />{fill(c.subtitle, portal)}</span>
  if (block.layout === 1) return (
    <Section block={block}>
      <Photo src={c.image} icon="calendar" className="h-60 @2xl:h-72 g-card">
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" style={{ borderRadius: 'inherit' }} />
        <div className="absolute inset-x-0 bottom-0 p-5 @2xl:p-8 text-white @2xl:max-w-xl">
          {c.subtitle && <span className="g-chip bg-white/90 g-brand mb-2"><Ticket size={12} />{fill(c.subtitle, portal)}</span>}
          <h2 className="g-h text-[23px] @2xl:text-[30px] leading-tight">{fill(c.title, portal)}</h2>
          {c.description && <p className="text-[13px] opacity-90 mt-1 line-clamp-2">{fill(c.description, portal)}</p>}
          <button className="g-btn light sm mt-3" onClick={go}>{label}</button>
        </div>
      </Photo>
    </Section>
  )
  if (block.layout === 2) return (
    <Section block={block} className="!py-3">
      <button onClick={go} className="g-act w-full g-card flex items-center gap-3 px-4 py-3.5 text-left cursor-pointer">
        <span className="g-bgbrand size-11 rounded-2xl grid place-items-center shrink-0"><CalendarHeart size={20} /></span>
        <div className="flex-1 min-w-0"><b className="text-[14.5px] block">{fill(c.title, portal)}</b><span className="text-[12px] g-mute block truncate">{fill(c.subtitle, portal) || label}</span></div>
        <ChevronRight size={18} className="g-mute" />
      </button>
    </Section>
  )
  return (
    <Section block={block}>
      <div className="g-card p-5 @2xl:p-8 flex flex-col @2xl:flex-row @2xl:items-center gap-4">
        <span className="g-soft size-12 rounded-2xl grid place-items-center shrink-0"><CalendarHeart size={22} /></span>
        <div className="flex-1">
          <h2 className="g-h text-[21px] @2xl:text-[26px] leading-tight">{fill(c.title, portal)}</h2>
          {c.description && <p className="text-[13px] g-mute mt-1">{fill(c.description, portal)}</p>}
          {offer && <div className="mt-2.5">{offer}</div>}
        </div>
        <button className="g-btn" onClick={go}>{label}<ArrowRight size={16} /></button>
      </div>
    </Section>
  )
}

/* ---------------- Our other stays ---------------- */
export function Explore({ block }: { block: Block }) {
  const { open, portal } = useGuest()
  const items = (block.content.items || []).filter(i => i.available !== false && i.title !== portal.name)
  const label = btnText(block.content, 'explore')
  const pick = (i: Item) => open({ kind: 'stay', block, property: i.title })
  if (!items.length) return <Section block={block}><Head c={block.content} /><p className="text-sm g-mute">Add your other properties in the settings panel.</p></Section>
  const L = block.layout
  return (
    <Section block={block}>
      <Head c={{ ...block.content, title: fill(block.content.title, portal) }} />
      {L === 0 && <div className="grid gap-3 @2xl:grid-cols-3">{items.map(i => (
        <article key={i.id} className="g-card overflow-hidden flex flex-col">
          <Photo src={i.image} icon="building" className="h-40" />
          <div className="p-4 flex flex-col gap-1 flex-1">
            <b className="g-h text-[18px]">{i.title}</b>
            {i.tag && <span className="text-[12px] g-mute inline-flex items-center gap-1"><MapPin size={12} />{i.tag}</span>}
            {i.desc && <p className="text-[13px] mt-1 line-clamp-2">{i.desc}</p>}
            <button className="g-btn sm ghost mt-3 self-start" onClick={() => pick(i)}>{label}</button>
          </div>
        </article>))}</div>}
      {L === 1 && <div className="g-snap flex gap-3 -mx-4 px-4 scroll-px-4 pb-1 @2xl:mx-0 @2xl:px-0 @2xl:grid @2xl:grid-cols-3">{items.map(i => (
        <button key={i.id} onClick={() => pick(i)} className="w-[78%] @2xl:w-auto shrink-0 text-left cursor-pointer">
          <Photo src={i.image} icon="building" className="h-[240px] g-card">
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" style={{ borderRadius: 'inherit' }} />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white"><b className="g-h text-[20px] block">{i.title}</b><span className="text-[12.5px] opacity-85">{i.tag}</span></div>
          </Photo>
        </button>))}</div>}
      {L === 2 && <div className="g-card divide-y divide-black/5 overflow-hidden">{items.map(i => (
        <button key={i.id} onClick={() => pick(i)} className="w-full flex items-center gap-3 p-2.5 text-left cursor-pointer">
          <Photo src={i.image} icon="building" className="w-16 h-16 g-img shrink-0" />
          <span className="flex-1 min-w-0"><b className="text-[14.5px] block truncate">{i.title}</b><span className="text-[12px] g-mute">{i.tag}</span></span>
          <ChevronRight size={16} className="g-mute mr-1.5" />
        </button>))}</div>}
    </Section>
  )
}

/** Guest asks for dates for a next stay, at this property or a sister property. The host confirms availability. */
export function StaySheet({ block, property, onClose }: { block: Block; property?: string; onClose: () => void }) {
  const { portal } = useGuest()
  const brand = useBrand()
  const submit = useSubmit()
  const all = [portal.name, ...portal.pages.flatMap(p => p.blocks).filter(b => b.type === 'explore').flatMap(b => b.content.items || []).filter(i => i.available !== false).map(i => i.title)]
  const places = [...new Set(all)]
  const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
  const [where, setWhere] = useState(property || portal.name)
  const [a, setA] = useState(inDays(30)), [z, setZ] = useState(inDays(32))
  const [adults, setAdults] = useState(Math.max(1, portal.booking.guests || 2)), [kids, setKids] = useState(0)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const ok = a && z && z > a
  const offer = block.type === 'rebook' ? fill(block.content.subtitle, portal) : ''
  if (sent) return <Done onClose={onClose} title="Stay request raised" text={`${where}, ${fdate(a)} to ${fdate(z)}. We’ll check availability and send you the best direct rate${offer ? ` with ${offer.charAt(0).toLowerCase() + offer.slice(1)}` : ''}.`} />
  const send = () => {
    submit({ kind: 'Stay', title: `Next stay · ${where}`, detail: [`${fdate(a)} – ${fdate(z)}`, `${adults} adult${adults > 1 ? 's' : ''}${kids ? `, ${kids} child${kids > 1 ? 'ren' : ''}` : ''}`, offer && `offer: ${offer}`, note].filter(Boolean).join(' · '), amount: 0, quote: false })
    setSent(true)
  }
  const inputCls = 'w-full h-11 px-3 rounded-xl bg-white border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)] mt-1.5'
  return (
    <Frame title={`Stay with ${brand} again`} onClose={onClose} footer={<div><button className="g-btn w-full" disabled={!ok} onClick={send}>Request these dates</button><p className="text-[11.5px] text-center mt-2 g-mute">Nothing is booked or charged until we confirm.</p></div>}>
      {offer && <div className="rounded-xl g-soft px-3.5 py-2.5 text-[13px] font-semibold inline-flex items-center gap-1.5 mb-4"><Ticket size={14} />{offer}</div>}
      {places.length > 1 && <div className="mb-4"><p className="text-[12.5px] font-semibold mb-2">Where</p><Chips value={where} set={setWhere} opts={places.map(p => [p, p] as [string, string])} /></div>}
      <div className="grid grid-cols-2 gap-2">
        <label className="block"><span className="text-[12.5px] font-semibold">Check-in</span><input type="date" value={a} min={inDays(1)} onChange={e => { setA(e.target.value); if (z <= e.target.value) { const d = new Date(e.target.value); d.setDate(d.getDate() + 1); setZ(d.toISOString().slice(0, 10)) } }} className={inputCls} /></label>
        <label className="block"><span className="text-[12.5px] font-semibold">Check-out</span><input type="date" value={z} min={a} onChange={e => setZ(e.target.value)} className={inputCls} /></label>
      </div>
      <div className="g-card px-3.5 divide-y divide-black/5 mt-4">
        <Stepper label="Adults" value={adults} set={setAdults} max={12} />
        <Stepper label="Children" value={kids} set={setKids} max={8} min={0} />
      </div>
      <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Occasion, room preference, early check-in…" className={cx(inputCls, 'h-auto min-h-[64px] p-3 mt-3')} />
    </Frame>
  )
}
