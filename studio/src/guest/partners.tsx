import { useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Check, MapPin, Phone, Globe, Tag, Navigation, MessageCircle, X, Ticket } from 'lucide-react'
import { CheckDraw } from '../ui'
import type { Block, Item } from '../types'
import { cx, fill, inr } from '../lib'
import { iconFor } from '../data/icons'
import { Photo, logoInitials, useGuest } from './context'
import { useBrand } from './GuestShell'
import { Section, Head } from './sections'
import { Chips, Done, Frame, Stepper, t12, useSubmit } from './sheets'
import { btnText } from '../data/registry'
import { WA_GREEN, WhatsAppIcon } from './brand-icons'

/* ---------------- Links that leave the portal ---------------- */
export const mapsUrl = (q: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q)
export const telUrl = (p: string) => 'tel:' + p.replace(/[^\d+]/g, '')
export const waUrl = (p: string, text = '') => 'https://wa.me/' + p.replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '')

/** A real link for guests; inert while the host is editing. */
function Out({ href, children, className, label }: { href: string; children: React.ReactNode; className?: string; label?: string }) {
  const { mode } = useGuest()
  return <a href={href} target={href.startsWith('tel:') ? undefined : '_blank'} rel="noopener noreferrer" aria-label={label} onClick={e => { if (mode !== 'guest') e.preventDefault() }} className={className}>{children}</a>
}

function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false)
  const copyable = !/\s/.test(code) // "Show this screen" is an instruction, not a code
  const copy = async () => { try { await navigator.clipboard.writeText(code) } catch { /* blocked: the code is on screen anyway */ } setDone(true); setTimeout(() => setDone(false), 1800) }
  return copyable
    ? <button onClick={copy} className="h-10 pl-3 pr-2.5 rounded-xl border-2 border-dashed border-[var(--g-brand)] bg-white inline-flex items-center gap-2 cursor-pointer"><b className="font-mono tracking-wider text-[14px]">{code}</b><span className="text-[12px] g-brand font-semibold inline-flex items-center gap-1">{done ? <span key="d" className="copy-flash inline-flex items-center gap-1"><Check size={13} />Copied</span> : <><Copy size={13} />Copy</>}</span></button>
    : <span className="text-[13px] font-semibold">{code}</span>
}

/* ---------------- Local partners ---------------- */
export function Partners({ block }: { block: Block }) {
  const { open, portal } = useGuest()
  const items = (block.content.items || []).filter(i => i.available !== false)
  const cats = [...new Set(items.map(i => i.tag).filter(Boolean))] as string[]
  const [cat, setCat] = useState('all')
  const locked = (block.content.btn || 'on') !== 'on'
  const show = (i: Item, list = items) => open({ kind: 'partner', item: i, block, list, locked })
  if (!items.length) return <Section block={block}><Head c={block.content} /><p className="text-sm g-mute">Add partners and nearby places in the settings panel.</p></Section>
  const offer = (i: Item, cls = '') => i.offer && <span className={cx('inline-flex items-start gap-1 text-[12px] font-semibold g-brand', cls)}><Ticket size={13} className="shrink-0 mt-px" /><span>{i.offer}{i.link === 'request' && !locked && <span className="font-medium g-mute"> · book with us</span>}</span></span>
  const L = block.layout
  const list = cat === 'all' ? items : items.filter(i => i.tag === cat)
  return (
    <Section block={block}>
      <Head c={{ ...block.content, title: fill(block.content.title, portal) }} />
      {L === 0 && (
        <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-3">
          {items.map(i => (
            <button key={i.id} onClick={() => show(i)} className="g-card overflow-hidden text-left flex flex-col cursor-pointer hover:-translate-y-0.5 transition">
              <Photo src={i.image} icon="compass" className="h-28 @2xl:h-40">{i.tag && <span className="absolute top-2 left-2 g-chip bg-white/90 text-[11px]">{i.tag}</span>}</Photo>
              <div className="p-3 flex-1 flex flex-col gap-1">
                <b className="text-[14px] leading-snug">{i.title}</b>
                {i.extra && <span className="text-[11.5px] g-mute inline-flex items-center gap-1"><MapPin size={11} />{i.extra}</span>}
                {offer(i, 'mt-auto pt-1')}
              </div>
            </button>
          ))}
        </div>
      )}
      {L === 1 && (
        <>
          {cats.length > 1 && <div className="flex gap-1.5 mb-3 overflow-x-auto no-bar">{[['all', 'All'], ...cats.map(c => [c, c])].map(([v, l]) => <button key={v} onClick={() => setCat(v)} className={cx('g-chip h-8 px-3.5 shrink-0 cursor-pointer', cat === v ? 'g-bgbrand' : 'bg-white shadow-sm')}>{l}</button>)}</div>}
          <div className="flex flex-col gap-2.5 @2xl:grid @2xl:grid-cols-2">
            {list.map(i => (
              <button key={i.id} onClick={() => show(i, list)} className="g-card p-2.5 flex gap-3 text-left cursor-pointer">
                <Photo src={i.image} icon="compass" className="w-[92px] min-h-[92px] g-img shrink-0" />
                <div className="flex-1 min-w-0 flex flex-col py-0.5">
                  <div className="flex items-start gap-2"><b className="text-[14.5px] flex-1 leading-snug">{i.title}</b>{i.tag && <span className="g-chip g-soft !h-5 text-[10.5px]">{i.tag}</span>}</div>
                  {i.extra && <span className="text-[12px] g-mute inline-flex items-center gap-1 mt-0.5"><MapPin size={11} />{i.extra}</span>}
                  {i.desc && <p className="text-[12.5px] g-mute mt-0.5 line-clamp-1">{i.desc}</p>}
                  {offer(i, 'mt-auto pt-1.5')}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
      {L === 2 && (
        <div className="g-card divide-y divide-black/5 overflow-hidden">
          {items.map(i => { const I = iconFor(i.icon || (i.tag === 'Restaurant' ? 'utensils' : i.tag === 'Shopping' ? 'gift' : i.tag === 'Wellness' ? 'spa' : 'compass')); return (
            <button key={i.id} onClick={() => show(i)} className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer">
              <span className="g-soft size-10 rounded-xl grid place-items-center shrink-0"><I size={18} /></span>
              <span className="flex-1 min-w-0"><b className="text-[14px] block truncate">{i.title}</b><span className="text-[12px] g-mute">{[i.tag, i.extra].filter(Boolean).join(' · ')}</span></span>
              {i.offer && <span className="g-chip g-soft !h-6 text-[11px] shrink-0"><Tag size={11} />Offer</span>}
              <ChevronRight size={16} className="g-mute shrink-0" />
            </button>) })}
        </div>
      )}
    </Section>
  )
}

/** Everything about one partner: details, offer code, directions, contact, and reserving through the hotel. */
export function PartnerSheet({ item: i, block, list = [], locked, onClose }: { item: Item; block: Block; list?: Item[]; locked?: boolean; onClose: () => void }) {
  const { portal, open, mode } = useGuest()
  const submit = useSubmit()
  const [step, setStep] = useState<'info' | 'book' | 'done'>('info')
  const [day, setDay] = useState<'today' | 'tomorrow' | 'later'>('today')
  const [time, setTime] = useState('13:00')
  const [qty, setQty] = useState(2)
  const [note, setNote] = useState('')
  const [ref, setRef] = useState('')
  const brand = useBrand()
  const n = list.findIndex(x => x.id === i.id), prev = n > 0 ? list[n - 1] : null, next = n >= 0 && n < list.length - 1 ? list[n + 1] : null
  const total = (i.price || 0) * qty
  const canBook = i.link === 'request' && !locked
  if (step === 'done') return (
    <Frame onClose={onClose}>
      <div className="text-center pt-4">
        <CheckDraw size={60} className="mx-auto g-brand" />
        <h3 className="g-h text-[22px] mt-4">Request raised</h3>
        <p className="text-[13.5px] g-mute mt-1.5 max-w-[34ch] mx-auto">{brand} will check with {i.title} and confirm in My requests.</p>
        <div className="g-card p-4 mt-4 text-left ring-1 ring-[var(--g-brand)]/30">
          <p className="text-[11px] uppercase tracking-wider font-semibold g-brand inline-flex items-center gap-1"><Ticket size={12} />Show this at {i.title}</p>
          <div className="mt-2 flex items-center gap-2 flex-wrap"><CopyCode code={ref} /></div>
          <p className="text-[12px] g-mute mt-2">This code tells {i.title} that {brand} sent you{i.offer ? `, so you get ${i.offer.charAt(0).toLowerCase() + i.offer.slice(1)}` : ''}.</p>
        </div>
        <div className="mt-3 rounded-xl bg-black/[.04] px-3.5 py-3 text-[13px] leading-relaxed">We’ll notify you once your request is confirmed. Or contact reception on <button onClick={() => open({ kind: 'contact', via: 'call' })} className="g-brand font-semibold underline underline-offset-2 cursor-pointer">{portal.phone}</button>.</div>
        <div className="flex flex-col items-center gap-2 mt-5"><button className="g-btn" onClick={onClose}>Back to your stay</button>{mode === 'guest' && <button className="text-[13px] font-semibold g-brand cursor-pointer h-9" onClick={() => open({ kind: 'mine' })}>Track it in My requests</button>}</div>
      </div>
    </Frame>
  )
  const book = () => {
    const code = `${logoInitials(brand)}-${String(Math.floor(1000 + Math.random() * 9000))}`
    submit({ kind: 'Partner', title: i.title, detail: [`${qty} guest${qty > 1 ? 's' : ''} · ${day === 'later' ? 'later in stay' : day} ${t12(time)}`, i.offer && `offer: ${i.offer}`, `referral ${code}`, note].filter(Boolean).join(' · '), amount: total, ref: code, commission: i.commission || undefined })
    setRef(code); setStep('done')
  }
  if (step === 'book') return (
    <Frame title={`Request · ${i.title}`} onClose={onClose} footer={<div className="flex items-center gap-3">{total > 0 && <div className="flex-1"><span className="text-[11.5px] g-mute block">Total, added to your room</span><b className="text-[17px]">{inr(total)}</b></div>}<button className={cx('g-btn', !total && 'w-full')} onClick={book}>Raise request</button></div>}>
      <button onClick={() => setStep('info')} className="text-[13px] g-brand font-semibold inline-flex items-center gap-0.5 mb-3 cursor-pointer"><ChevronLeft size={15} />Back to details</button>
      <p className="text-[12.5px] font-semibold mb-2">When</p>
      <Chips value={day} set={setDay} opts={[['today', 'Today'], ['tomorrow', 'Tomorrow'], ['later', 'Later in stay']]} />
      <div className="flex gap-1.5 mt-2 overflow-x-auto no-bar">{['09:00', '11:00', '13:00', '16:00', '19:00', '20:00'].map(s => <button key={s} onClick={() => setTime(s)} className={cx('h-8 px-3 rounded-lg text-[12.5px] font-medium shrink-0 cursor-pointer', time === s ? 'g-soft ring-1 ring-[var(--g-brand)]' : 'bg-white border border-black/10')}>{t12(s)}</button>)}</div>
      <div className="g-card px-3.5 mt-4"><Stepper label={i.price ? `Guests · ${inr(i.price)} ${i.unit || ''}` : 'Guests'} value={qty} set={setQty} max={12} /></div>
      <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Seating preference, pickup needed…" className="mt-3 w-full min-h-[64px] p-3 rounded-xl bg-white border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]" />
      <p className="text-[12px] g-mute mt-2">{brand} checks with {i.title}{i.offer ? ' and passes on your guest offer' : ''}. You get a referral code to show there, and you’re notified in My requests once it’s confirmed.</p>
    </Frame>
  )
  const btn = 'flex-1 h-11 rounded-xl bg-white border border-black/10 inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer'
  return (
    <Frame title={i.title} onClose={onClose} footer={
      <div className="space-y-2">
        {canBook && <button className="g-btn w-full" onClick={() => setStep('book')}>{btnText(block.content, 'partners')}</button>}
        {list.length > 1 && n >= 0 && <div className="flex items-center gap-2">
          <button disabled={!prev} onClick={() => prev && open({ kind: 'partner', item: prev, block, list, locked })} className="flex-1 h-9 rounded-lg bg-black/[.04] text-[12.5px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-35"><ChevronLeft size={15} />{prev?.title || 'Previous'}</button>
          <span className="text-[11.5px] g-mute">{n + 1} / {list.length}</span>
          <button disabled={!next} onClick={() => next && open({ kind: 'partner', item: next, block, list, locked })} className="flex-1 h-9 rounded-lg bg-black/[.04] text-[12.5px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-35">{next?.title || 'Next'}<ChevronRight size={15} /></button>
        </div>}
      </div>}>
      <div key={i.id} className="anim-fade">
        <Photo src={i.image} icon="compass" className="h-44 g-img" />
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {i.tag && <span className="g-chip g-soft">{i.tag}</span>}
          {i.extra && <span className="text-[12.5px] g-mute inline-flex items-center gap-1"><MapPin size={12} />{i.extra} from {portal.name}</span>}
        </div>
        {i.desc && <p className="text-[14px] mt-2.5 leading-relaxed whitespace-pre-line">{i.desc}</p>}
        {i.price ? <p className="text-[13.5px] mt-2"><b>{inr(i.price)}</b> <span className="g-mute">{i.unit}</span></p> : null}
        {i.offer && (canBook ? (
          <div className="mt-3.5 rounded-[var(--g-r)] g-bgbrand p-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold opacity-80 inline-flex items-center gap-1"><Ticket size={12} />Book with {brand}, save more</p>
            <b className="text-[17px] block mt-1">{i.offer}</b>
            <p className="text-[12px] opacity-85 mt-1">Only when you reserve through us. You get a referral code to show at {i.title}.</p>
          </div>
        ) : (
          <div className="g-card p-3.5 mt-3.5 ring-1 ring-[var(--g-brand)]/30">
            <p className="text-[11px] uppercase tracking-wider font-semibold g-brand inline-flex items-center gap-1"><Ticket size={12} />Offer for {brand} guests</p>
            <b className="text-[15.5px] block mt-1">{i.offer}</b>
            {i.code && <div className="mt-2.5 flex items-center gap-2 flex-wrap"><span className="text-[12px] g-mute">Code</span><CopyCode code={i.code} /></div>}
            <p className="text-[11.5px] g-mute mt-2">Show this at {i.title}. It tells them {brand} sent you.</p>
          </div>
        ))}
        <div className="flex gap-2 mt-3.5">
          <Out href={mapsUrl(`${i.title}, ${portal.location}`)} className={btn}><Navigation size={15} className="g-brand" />Directions</Out>
          {i.phone && <Out href={telUrl(i.phone)} className={btn}><Phone size={15} className="g-brand" />Call</Out>}
          {i.url && <Out href={i.url} className={btn}><Globe size={15} className="g-brand" />Website</Out>}
        </div>
        {locked && i.link === 'request' && <p className="text-[12px] g-mute mt-3">{mode === 'guest' ? 'Requests through us are paused right now. You can still visit with the offer.' : 'Request buttons are switched off for this component.'}</p>}
      </div>
    </Frame>
  )
}

/* ---------------- Photo viewer ---------------- */
export function PhotoViewer({ list, index, onClose }: { list: Item[]; index: number; onClose: () => void }) {
  const [n, setN] = useState(index)
  const cur = list[n]
  if (!cur) return null
  const go = (d: number) => setN(x => (x + d + list.length) % list.length)
  return (
    <div role="dialog" aria-modal="true" aria-label="Photos" className="absolute inset-0 z-40 bg-[#0b0d0c] flex flex-col" onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') onClose() }} tabIndex={-1}>
      <div className="flex items-center justify-between px-4 h-14 text-white shrink-0"><span className="text-[13px] opacity-80">{n + 1} / {list.length}</span><button aria-label="Close photos" onClick={onClose} className="size-9 rounded-full bg-white/10 grid place-items-center cursor-pointer"><X size={18} /></button></div>
      <div className="flex-1 min-h-0 relative flex items-center justify-center px-3">
        <Photo key={cur.id} src={cur.image} alt={cur.title} icon="images" contain className="w-full h-full !bg-transparent anim-fade" />
        {list.length > 1 && <>
          <button aria-label="Previous photo" onClick={() => go(-1)} className="absolute left-3 size-10 rounded-full bg-white/15 text-white grid place-items-center cursor-pointer"><ChevronLeft size={20} /></button>
          <button aria-label="Next photo" onClick={() => go(1)} className="absolute right-3 size-10 rounded-full bg-white/15 text-white grid place-items-center cursor-pointer"><ChevronRight size={20} /></button>
        </>}
      </div>
      <p className="text-white text-center text-[14px] font-medium px-4 py-3 shrink-0">{cur.title}</p>
      <div className="flex gap-1.5 px-4 pb-4 overflow-x-auto no-bar justify-center shrink-0">{list.map((x, k) => <button key={x.id} aria-label={'Show ' + x.title} onClick={() => setN(k)} className={cx('shrink-0 rounded-md overflow-hidden ring-2 cursor-pointer', k === n ? 'ring-white' : 'ring-transparent opacity-60')}><Photo src={x.image} icon="images" className="w-12 h-9" /></button>)}</div>
    </div>
  )
}

/* ---------------- Contact reception ---------------- */
export function ContactSheet({ via, onClose }: { via: 'call' | 'whatsapp'; onClose: () => void }) {
  const { portal } = useGuest()
  const b = portal.booking
  const msg = `Hi, this is ${b.fullName} in room ${b.room}. `
  return (
    <Frame title={via === 'call' ? 'Call reception' : 'WhatsApp us'} onClose={onClose}>
      <div className="text-center py-3">
        {via === 'call' ? <span className="g-soft size-14 rounded-full grid place-items-center mx-auto"><Phone size={24} /></span> : <span className="size-14 rounded-full grid place-items-center mx-auto text-white" style={{ background: WA_GREEN }}><WhatsAppIcon size={28} /></span>}
        <p className="text-[13px] g-mute mt-3">{portal.name} front desk · 24 hours</p>
        <b className="text-[22px] block mt-0.5 tracking-tight">{portal.phone}</b>
      </div>
      <div className="flex flex-col gap-2 mt-2">
        {via === 'call'
          ? <Out href={telUrl(portal.phone)} className="g-btn w-full"><Phone size={16} />Call now</Out>
          : <Out href={waUrl(portal.phone, msg)} className="g-btn w-full !bg-[#25D366]"><WhatsAppIcon size={17} />Open WhatsApp</Out>}
        <Out href={via === 'call' ? waUrl(portal.phone, msg) : telUrl(portal.phone)} className="g-btn ghost w-full">{via === 'call' ? <><WhatsAppIcon size={16} />WhatsApp instead</> : <><Phone size={16} />Call instead</>}</Out>
      </div>
      <p className="text-[12px] g-mute text-center mt-3">{via === 'whatsapp' ? 'Your name and room number are filled in for you.' : 'For emergencies, dial 112.'}</p>
    </Frame>
  )
}
