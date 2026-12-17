import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ChevronRight, ChevronLeft, ArrowRight, Check, Star, X, Megaphone, MapPin, Phone, CalendarDays, BedDouble, Users, Moon,
  Angry, Frown, Meh, Smile, Laugh, ChevronDown, ArrowUpRight,
} from 'lucide-react'
import type { Block, Content, Item } from '../types'
import { useStore } from '../store'
import { cx, fdate, fill, inr, layoutOf, nights, uid } from '../lib'
import { iconFor } from '../data/icons'
import { DEF, btnText } from '../data/registry'
import { BlockGate, Logo, Photo, designStyle, useGuest } from './context'
import { BuffetSection, MenuSection } from './dining'
import { Rentals, Transfers, Trip } from './transport'
import { Partners } from './partners'
import { Explore, Rebook, Thanks } from './afterstay'

type P = { block: Block }

export function Section({ block, children, pad = true, className }: P & { children: ReactNode; pad?: boolean; className?: string }) {
  return (
    <section style={designStyle(block.design)} className={cx(pad && 'px-4 py-5 @2xl:px-10 @2xl:py-8', className)}>
      {children}
    </section>
  )
}

export function Head({ c, action }: { c: Content; action?: ReactNode }) {
  const { portal } = useGuest()
  if (!c.title && !c.subtitle) return null
  return (
    <div className={cx('mb-3.5 flex items-end gap-3', c.align === 'center' && 'justify-center text-center')}>
      <div className="flex-1">
        {c.title && <h2 className="g-h text-[21px] @2xl:text-[26px]">{fill(c.title, portal)}</h2>}
        {c.subtitle && <p className="text-[13.5px] g-mute mt-1">{fill(c.subtitle, portal)}</p>}
      </div>
      {action}
    </div>
  )
}

const price = (i: Item) => i.price ? <span className="font-semibold">{inr(i.price)}{i.unit && <span className="font-normal g-mute text-[12px]"> {i.unit}</span>}</span> : i.price === 0 && i.unit ? <span className="font-semibold g-brand text-[13px] capitalize">{i.unit}</span> : null
/** A button with no action is hidden from guests (the host still sees it while editing). */
const live = (c: Content, mode: string) => mode !== 'guest' || (!!c.ctaAction && c.ctaAction !== 'none')
const avail = (b: Block) => (b.content.items || []).filter(i => i.available !== false)

function Scroller({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="relative group">
      <div ref={ref} className="g-snap flex gap-3 -mx-4 px-4 @2xl:-mx-10 @2xl:px-10 scroll-px-4 pb-1" tabIndex={0} aria-label={label}
        onKeyDown={e => { if (e.key === 'ArrowRight') by(1); if (e.key === 'ArrowLeft') by(-1) }}>{children}</div>
      <button aria-label="Previous" onClick={() => by(-1)} className="hidden @2xl:grid absolute -left-3 top-1/2 -translate-y-1/2 size-9 place-items-center rounded-full bg-white shadow opacity-0 group-hover:opacity-100 transition cursor-pointer"><ChevronLeft size={18} /></button>
      <button aria-label="Next" onClick={() => by(1)} className="hidden @2xl:grid absolute -right-3 top-1/2 -translate-y-1/2 size-9 place-items-center rounded-full bg-white shadow opacity-0 group-hover:opacity-100 transition cursor-pointer"><ChevronRight size={18} /></button>
    </div>
  )
}

/* ---------------- Hero ---------------- */
function Hero({ block }: P) {
  const { portal, act, mode } = useGuest()
  const c0 = block.content, center = c0.align === 'center'
  const c = { ...c0, cta: live(c0, mode) ? c0.cta : '' }
  const cta = (cls = '') => c.cta && <button className={cx('g-btn', cls)} onClick={() => act(c.ctaAction, block)}>{c.cta}<ArrowRight size={16} /></button>
  const text = (dark: boolean) => <>
    {c.subtitle && <p className={cx('text-[12px] font-semibold uppercase tracking-[.14em]', dark ? 'g-brand' : 'opacity-90')}>{fill(c.subtitle, portal)}</p>}
    <h1 className={cx('g-h leading-[1.08]', dark ? 'text-[26px] @2xl:text-[44px]' : 'text-[32px] @2xl:text-[52px] max-w-[16ch]')}>{fill(c.title, portal)}</h1>
    {c.description && <p className={cx('leading-relaxed max-w-[46ch]', dark ? 'text-[14px] @2xl:text-[16px] g-mute' : 'text-[14.5px] opacity-90')}>{fill(c.description, portal)}</p>}
  </>
  // A. Cover: the photo fills the screen at its own phone (4:5) or desktop (16:9) crop; text sits on a soft fade at the bottom.
  if (block.layout === 0) return (
    <Section block={block} pad={false}>
      <Photo src={c.image} phone={c.imageMobile} icon="mountain" className="aspect-[4/5] @2xl:aspect-[16/9] @2xl:max-h-[640px] w-full">
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
        <div className={cx('absolute inset-x-0 bottom-0 p-5 @2xl:p-12 text-white flex flex-col gap-2.5', center ? 'items-center text-center' : 'items-start')} style={designStyle(block.design, false)}>
          {text(false)}
          {c.cta && <div className="mt-1.5">{cta('light')}</div>}
        </div>
      </Photo>
    </Section>
  )
  // B. Image + text: the whole photo is shown (no text on top), text below on phones and beside it on desktop.
  if (block.layout === 1) return (
    <Section block={block}>
      <div className="grid gap-4 @2xl:grid-cols-2 @2xl:gap-12 @2xl:items-center">
        <Photo src={c.image} phone={c.imageMobile} icon="mountain" className="g-img aspect-[4/5] @2xl:aspect-[16/9] w-full" />
        <div className={cx('flex flex-col gap-2.5', center && 'items-center text-center')}>
          {text(true)}
          {c.cta && <div className="mt-1">{cta()}</div>}
        </div>
      </div>
    </Section>
  )
  // C. Card overlap: full photo, with a white card that overlaps only its bottom edge.
  return (
    <Section block={block}>
      <Photo src={c.image} phone={c.imageMobile} icon="mountain" className="g-img aspect-[4/5] @2xl:aspect-[16/9] @2xl:max-h-[560px] w-full" />
      <div className={cx('g-card relative -mt-14 mx-3 @2xl:-mt-24 @2xl:mx-auto @2xl:max-w-[640px] p-5 @2xl:p-8 flex flex-col gap-2 shadow-[0_12px_30px_-12px_#0003]', center && 'items-center text-center')}>
        {text(true)}
        {c.cta && <div className="mt-1.5">{cta('sm')}</div>}
      </div>
    </Section>
  )
}

/* ---------------- Quick navigation ---------------- */
function QuickNav({ block }: P) {
  const { act, portal, mode } = useGuest()
  // Shortcuts to a disabled page are hidden from guests.
  const items = (block.content.items || []).filter(i => mode !== 'guest' || (!!i.link && i.link !== 'none' && !portal.pages.some(p => p.disabled && i.link === 'page:' + p.id)))
  const cols = block.content.columns === 2 ? 'grid-cols-2' : 'grid-cols-3'
  if (!items.length) return <Section block={block}><Head c={block.content} /><p className="text-sm g-mute">Add shortcuts in the settings panel.</p></Section>
  return (
    <Section block={block}>
      <Head c={block.content} />
      {block.layout === 0 && (
        <div className={cx('grid gap-2.5 @2xl:grid-cols-6', cols)}>
          {items.map(i => { const I = iconFor(i.icon); return (
            <button key={i.id} onClick={() => act(i.link)} className="g-card flex flex-col items-center gap-2 py-4 px-2 cursor-pointer hover:-translate-y-0.5 transition">
              <span className="g-soft size-11 rounded-full grid place-items-center"><I size={20} /></span>
              <span className="text-[12.5px] font-medium text-center leading-tight">{i.title}</span>
            </button>) })}
        </div>
      )}
      {block.layout === 1 && (
        <Scroller label="Shortcuts">
          {items.map((i, n) => { const I = iconFor(i.icon); return (
            <button key={i.id} onClick={() => act(i.link)} className={cx('w-[132px] h-[112px] p-3.5 flex flex-col justify-between text-left cursor-pointer', n === 0 ? 'g-bgbrand' : 'g-card')} style={{ borderRadius: 'var(--g-r)' }}>
              <I size={22} className={n ? 'g-brand' : ''} />
              <span className="flex items-center justify-between w-full text-[13.5px] font-semibold">{i.title}<ArrowUpRight size={15} className="opacity-60" /></span>
            </button>) })}
        </Scroller>
      )}
      {block.layout === 2 && (
        <div className="g-card divide-y divide-black/5 @2xl:grid @2xl:grid-cols-2 @2xl:divide-y-0">
          {items.map(i => { const I = iconFor(i.icon); return (
            <button key={i.id} onClick={() => act(i.link)} className="flex items-center gap-3 w-full px-4 h-[52px] text-left cursor-pointer hover:bg-black/[.02]">
              <I size={18} className="g-brand" /><span className="flex-1 text-[14px] font-medium">{i.title}</span><ChevronRight size={16} className="g-mute" />
            </button>) })}
        </div>
      )}
    </Section>
  )
}

/* ---------------- Promotional banner ---------------- */
/** One or more offers that slide sideways on their own; guests can swipe too. */
function Promo({ block }: P) {
  const { act, portal, mode } = useGuest()
  const c = block.content
  const slides = (c.items?.length ? c.items : [{ id: 'one', title: c.title || '', tag: c.subtitle, desc: c.description, image: c.image, extra: c.cta, link: c.ctaAction }]).filter(i => i.available !== false)
  const ref = useRef<HTMLDivElement>(null)
  const [cur, setCur] = useState(0)
  const [hold, setHold] = useState(false)
  const auto = c.show?.auto !== false && slides.length > 1
  useEffect(() => {
    if (!auto || hold) return
    const t = setInterval(() => { const el = ref.current; if (!el) return; const n = (Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length; el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }) }, 4500)
    return () => clearInterval(t)
  }, [auto, hold, slides.length])
  const to = (n: number) => ref.current?.scrollTo({ left: n * ref.current.clientWidth, behavior: 'smooth' })
  if (!slides.length) return null
  const btn = (i: Item, cls = '') => i.extra && (mode !== 'guest' || (i.link && i.link !== 'none')) && <button className={cx('g-btn sm', cls)} onClick={() => act(i.link, block, i)}>{i.extra}</button>
  const L = block.layout
  const slide = (i: Item) => L === 0 ? (
    <Photo src={i.image} icon="gift" className="h-56 @2xl:h-72">
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/0" style={{ borderRadius: 'inherit' }} />
      <div className="absolute inset-0 p-5 @2xl:p-10 flex flex-col justify-end items-start gap-2 text-white max-w-[80%] @2xl:max-w-[50%]">
        {i.tag && <span className="g-chip bg-white/90 g-brand">{i.tag}</span>}
        <h3 className="g-h text-[23px] @2xl:text-[32px]">{fill(i.title, portal)}</h3>
        {i.desc && <p className="text-[13px] opacity-90 line-clamp-2">{fill(i.desc, portal)}</p>}
        {btn(i, 'light mt-1')}
      </div>
    </Photo>
  ) : L === 1 ? (
    <div className="g-card overflow-hidden grid grid-cols-[38%_1fr] h-full">
      <Photo src={i.image} icon="gift" className="min-h-[170px]" />
      <div className="p-4 @2xl:p-8 flex flex-col gap-1.5 items-start justify-center">
        {i.tag && <span className="g-chip g-soft">{i.tag}</span>}
        <h3 className="g-h text-[18px] @2xl:text-[26px]">{fill(i.title, portal)}</h3>
        {i.desc && <p className="text-[12.5px] g-mute line-clamp-3">{fill(i.desc, portal)}</p>}
        {btn(i, 'mt-1.5')}
      </div>
    </div>
  ) : (
    <div className="g-bgbrand flex items-center gap-3 px-4 py-3.5 @2xl:px-8 h-full" style={{ borderRadius: 'var(--g-r)' }}>
      <div className="flex-1 min-w-0">
        {i.tag && <p className="text-[11.5px] font-semibold uppercase tracking-wider opacity-75">{i.tag}</p>}
        <p className="font-semibold text-[15px] leading-snug">{fill(i.title, portal)}</p>
      </div>
      {btn(i, 'light')}
    </div>
  )
  return (
    <Section block={block} className={L === 2 ? '!py-3' : ''}>
      <div onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onTouchStart={() => setHold(true)} onTouchEnd={() => setTimeout(() => setHold(false), 6000)}>
        <div ref={ref} onScroll={e => setCur(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))} className="flex overflow-x-auto snap-x snap-mandatory no-bar" aria-roledescription="carousel" aria-label="Offers">
          {slides.map((i, n) => <div key={i.id} className="w-full shrink-0 snap-center" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}`}>{slide(i)}</div>)}
        </div>
        {slides.length > 1 && <div className="flex justify-center gap-1.5 mt-2.5">{slides.map((i, n) => <button key={i.id} aria-label={`Show offer ${n + 1}`} onClick={() => to(n)} className={cx('h-1.5 rounded-full transition-all cursor-pointer', n === cur ? 'w-5 bg-[var(--g-brand)]' : 'w-1.5 bg-black/20')} />)}</div>}
      </div>
    </Section>
  )
}

/* ---------------- Gallery ---------------- */
function Gallery({ block }: P) {
  const { open } = useGuest()
  const items = block.content.items || []
  const view = (n: number) => open({ kind: 'photos', list: items, index: n })
  const [sel, setSel] = useState(0)
  const cur = items[Math.min(sel, items.length - 1)]
  return (
    <Section block={block}>
      <Head c={block.content} />
      {!items.length && <p className="text-sm g-mute">Add photos in the settings panel.</p>}
      {block.layout === 0 && (
        <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2">
          {items.map((i, n) => <button key={i.id} onClick={() => view(n)} aria-label={'View ' + i.title} className={cx('text-left cursor-zoom-in', n === 0 && 'col-span-2')}><Photo src={i.image} alt={i.title} icon="images" className={cx('g-img', n === 0 ? 'h-48 @2xl:h-64' : 'h-32 @2xl:h-64')}><span className="absolute left-2.5 bottom-2 text-white text-[12px] font-medium drop-shadow">{i.title}</span></Photo></button>)}
        </div>
      )}
      {block.layout === 1 && (
        <Scroller label={block.content.title || 'Gallery'}>
          {items.map((i, n) => (
            <figure key={i.id} className="w-[82%] @2xl:w-[46%] m-0 cursor-zoom-in" onClick={() => view(n)}>
              <Photo src={i.image} alt={i.title} icon="images" className="h-56 @2xl:h-80 g-img" />
              <figcaption className="text-[12.5px] g-mute mt-1.5">{i.title}</figcaption>
            </figure>
          ))}
        </Scroller>
      )}
      {block.layout === 2 && cur && (
        <div>
          <button onClick={() => view(Math.min(sel, items.length - 1))} aria-label={'View ' + cur.title} className="block w-full cursor-zoom-in"><Photo src={cur.image} alt={cur.title} icon="images" className="h-60 @2xl:h-[420px] g-img"><span className="absolute left-3 bottom-3 g-chip bg-black/45 text-white">{cur.title}</span></Photo></button>
          <div className="flex gap-2 mt-2 overflow-x-auto no-bar">
            {items.map((i, n) => (
              <button key={i.id} onClick={() => setSel(n)} aria-label={'Show ' + i.title} className={cx('shrink-0 rounded-lg overflow-hidden ring-2 transition cursor-pointer', n === sel ? 'ring-[var(--g-brand)]' : 'ring-transparent opacity-70')}>
                <Photo src={i.image} icon="images" className="w-16 h-12" />
              </button>
            ))}
          </div>
        </div>
      )}
    </Section>
  )
}

/* ---------------- Service cards (also Experiences) ---------------- */
function Bookable({ block }: P) {
  const { act } = useGuest()
  const items = avail(block)
  const open = (i: Item) => act(i.link || 'request', block, i)
  const L = block.layout
  const isExp = block.type === 'experiences'
  const bt = btnText(block.content, block.type)
  if (!items.length) return <Section block={block}><Head c={block.content} /><p className="text-sm g-mute">Nothing available right now.</p></Section>
  return (
    <Section block={block}>
      <Head c={block.content} />
      {L === 0 && (
        <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3">
          {items.map(i => (
            <button key={i.id} onClick={() => open(i)} className="g-card overflow-hidden text-left flex flex-col cursor-pointer hover:-translate-y-0.5 transition">
              <Photo src={i.image} icon={isExp ? 'mountain' : 'sparkles'} className={isExp ? 'h-36' : 'h-28'}>{i.tag && <span className="absolute top-2 left-2 g-chip bg-white/90 text-[11px]">{i.tag}</span>}</Photo>
              <div className="p-3 flex-1 flex flex-col gap-1">
                <b className="text-[14px] leading-snug">{i.title}</b>
                {!isExp && i.desc && <span className="text-[12px] g-mute line-clamp-2">{i.desc}</span>}
                <span className="mt-auto pt-1 text-[13px]">{price(i)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      {L === 1 && (
        <Scroller label={block.content.title || 'Services'}>
          {items.map(i => isExp ? (
            <button key={i.id} onClick={() => open(i)} className="w-[78%] @2xl:w-[38%] text-left cursor-pointer">
              <Photo src={i.image} icon="mountain" className="h-[270px] g-card">
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                {i.tag && <span className="absolute top-3 left-3 g-chip bg-white/90 text-[11px]">{i.tag}</span>}
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <b className="g-h text-[20px] block">{i.title}</b>
                  <span className="text-[12.5px] opacity-85 line-clamp-1">{i.desc}</span>
                  <div className="flex items-center justify-between mt-3"><span className="text-[13px] [&_*]:!text-white">{price(i)}</span><span className="g-btn sm light">{bt}</span></div>
                </div>
              </Photo>
            </button>
          ) : (
            <button key={i.id} onClick={() => open(i)} className="g-card w-[230px] overflow-hidden text-left cursor-pointer">
              <Photo src={i.image} icon="sparkles" className="h-32" />
              <div className="p-3.5"><b className="text-[14px]">{i.title}</b><p className="text-[12px] g-mute line-clamp-2 mt-0.5 min-h-[32px]">{i.desc}</p>
                <div className="flex items-center justify-between mt-2.5 text-[13px]">{price(i)}<span className="g-btn sm ghost !h-8">{bt}</span></div></div>
            </button>
          ))}
        </Scroller>
      )}
      {L === 2 && (
        <div className="flex flex-col gap-2.5 @2xl:grid @2xl:grid-cols-2">
          {items.map(i => (
            <div key={i.id} className="g-card p-2.5 flex gap-3 items-stretch">
              <Photo src={i.image} icon={isExp ? 'mountain' : 'sparkles'} className="w-[92px] min-h-[92px] g-img shrink-0" />
              <div className="flex-1 flex flex-col py-0.5">
                <div className="flex items-start gap-2"><b className="text-[14.5px] flex-1 leading-snug">{i.title}</b>{i.tag && <span className="g-chip g-soft !h-5 text-[10.5px]">{i.tag}</span>}</div>
                {i.desc && <p className="text-[12.5px] g-mute mt-0.5 line-clamp-2">{i.desc}</p>}
                <div className="flex items-center justify-between mt-auto pt-2 text-[13px]">{price(i)}<button className="g-btn sm" onClick={() => open(i)}>{bt}</button></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

/* ---------------- Booking summary ---------------- */
export function stayStatus(b: { stage: string; checkedIn: boolean }) {
  return b.stage === 'before_arrival' ? 'Confirmed' : b.stage === 'after_checkout' ? 'Checked out' : b.checkedIn ? 'Checked in' : 'Arriving today'
}
function Booking({ block }: P) {
  const { portal, act } = useGuest()
  const b = portal.booking, n = nights(b.checkIn, b.checkOut)
  if (block.layout === 0) return (
    <Section block={block} className="!py-3">
      <div className="g-card px-4 py-3.5 flex items-center gap-3">
        <span className="g-soft size-11 rounded-xl grid place-items-center shrink-0"><BedDouble size={20} /></span>
        <div className="flex-1">
          <b className="text-[14.5px] block">Room {b.room} · {b.roomType}</b>
          <span className="text-[12.5px] g-mute">{fdate(b.checkIn)} – {fdate(b.checkOut)} · {n} night{n > 1 ? 's' : ''}</span>
        </div>
      </div>
    </Section>
  )
  if (block.layout === 1) return (
    <Section block={block}>
      <Head c={block.content} />
      <div className="g-card overflow-hidden">
        <div className="g-bgbrand px-4 py-3.5"><p className="text-[11.5px] uppercase tracking-wider opacity-75">Your stay</p><b className="text-[16px]">{b.fullName}</b></div>
        <dl className="grid grid-cols-2 @2xl:grid-cols-3 gap-x-4 gap-y-3.5 p-4 text-[13px]">
          {[[CalendarDays, 'Check-in', fdate(b.checkIn) + ', 2 PM'], [CalendarDays, 'Check-out', fdate(b.checkOut) + ', 11 AM'], [BedDouble, 'Room', `${b.room} · ${b.roomType}`],
            [Moon, 'Nights', String(n)], [Users, 'Guests', String(b.guests)]].map(([I, k, v]) => {
            const Ic = I as typeof Moon
            return <div key={k as string}><dt className="g-mute text-[11.5px] flex items-center gap-1"><Ic size={12} />{k as string}</dt><dd className="m-0 font-semibold mt-0.5">{v as string}</dd></div>
          })}
        </dl>
        <div className="flex gap-2 px-4 pb-4">
          <button className="g-btn sm ghost flex-1" onClick={() => act('call')}><Phone size={14} />Call</button>
          <a className="g-btn sm ghost flex-1" href={`https://maps.google.com/?q=${encodeURIComponent(portal.name + ' ' + portal.location)}`} target="_blank" rel="noopener"><MapPin size={14} />Directions</a>
        </div>
      </div>
    </Section>
  )
  const d = (iso: string) => { const x = new Date(iso + 'T00:00'); return [x.getDate(), x.toLocaleDateString('en-IN', { month: 'short' }), x.toLocaleDateString('en-IN', { weekday: 'short' })] }
  const [a, z] = [d(b.checkIn), d(b.checkOut)]
  return (
    <Section block={block}>
      <Head c={{ ...block.content, subtitle: undefined }} />
      <div className="grid grid-cols-[1.45fr_1fr] gap-2.5">
        <div className="g-card p-4 flex items-center justify-between gap-2">
          {[a, z].map((x, i) => (
            <div key={i} className={cx('text-center', i > 0 && 'order-3')}>
              <p className="text-[10.5px] g-mute uppercase tracking-wider font-semibold">{i ? 'Check-out' : 'Check-in'}</p>
              <p className="g-h text-[30px] leading-none mt-1">{x[0]}</p>
              <p className="text-[12px] g-mute mt-1">{x[1]} · {x[2]}</p>
            </div>
          ))}
          <div className="order-2 flex flex-col items-center text-[11px] g-mute"><Moon size={14} />{n}N</div>
        </div>
        <div className="g-sec p-4 flex flex-col justify-between" style={{ borderRadius: 'var(--g-r)' }}>
          <p className="text-[11px] uppercase tracking-wider opacity-70">Room</p>
          <p className="g-h text-[30px] leading-none">{b.room}</p>
          <p className="text-[12px] opacity-80">{b.roomType} · {b.guests} guests</p>
        </div>
      </div>
    </Section>
  )
}

/* ---------------- Property directory ---------------- */
function Directory({ block }: P) {
  const { open } = useGuest()
  const items = block.content.items || []
  const [openId, setOpenId] = useState<string | null>(items[0]?.id || null)
  return (
    <Section block={block}>
      <Head c={block.content} />
      {block.layout === 0 && (
        <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-2.5">
          {items.map(i => { const I = iconFor(i.icon); return (
            <button key={i.id} onClick={() => open({ kind: 'info', item: i, list: items })} className="g-card p-3.5 text-left flex flex-col gap-2.5 cursor-pointer hover:-translate-y-0.5 transition">
              <span className="g-soft size-9 rounded-lg grid place-items-center"><I size={18} /></span>
              <b className="text-[13.5px]">{i.title}</b>
              <span className="text-[12px] g-mute line-clamp-2 -mt-1.5 whitespace-pre-line">{i.desc}</span>
            </button>) })}
        </div>
      )}
      {block.layout === 1 && (
        <div className="g-card divide-y divide-black/5 overflow-hidden">
          {items.map(i => { const I = iconFor(i.icon), on = openId === i.id; return (
            <div key={i.id}>
              <button onClick={() => setOpenId(on ? null : i.id)} aria-expanded={on} className="w-full flex items-center gap-3 px-4 h-[54px] text-left cursor-pointer">
                <I size={18} className="g-brand" /><b className="flex-1 text-[14px] font-semibold">{i.title}</b><ChevronDown size={16} className={cx('g-mute transition', on && 'rotate-180')} />
              </button>
              {on && <p className="px-4 pb-4 pl-[46px] -mt-1 text-[13.5px] g-mute whitespace-pre-line leading-relaxed">{i.desc}</p>}
            </div>) })}
        </div>
      )}
      {block.layout === 2 && (
        <div className="flex flex-col gap-4 @2xl:grid @2xl:grid-cols-2">
          {items.map(i => { const I = iconFor(i.icon); return (
            <div key={i.id} className="flex gap-3.5 pb-4 border-b border-black/5 last:border-0">
              <span className="g-bgbrand size-9 rounded-full grid place-items-center shrink-0"><I size={16} /></span>
              <div><b className="text-[14.5px]">{i.title}</b><p className="text-[13.5px] g-mute whitespace-pre-line mt-0.5 leading-relaxed">{i.desc}</p></div>
            </div>) })}
        </div>
      )}
    </Section>
  )
}

/* ---------------- Facility directory ---------------- */
function Facilities({ block }: P) {
  const { open } = useGuest()
  const items = block.content.items || []
  const info = (i: Item) => open({ kind: 'info', item: { ...i, desc: [i.desc, i.extra && 'Open ' + i.extra].filter(Boolean).join('\n') } })
  return (
    <Section block={block}>
      <Head c={block.content} />
      {block.layout === 0 && (
        <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-2.5">
          {items.map(i => (
            <button key={i.id} onClick={() => info(i)} className="text-left cursor-pointer">
              <Photo src={i.image} icon="pool" className="h-36 g-card">
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                <div className="absolute bottom-0 p-3 text-white"><b className="text-[14px] block">{i.title}</b>{i.extra && <span className="text-[11.5px] opacity-85">{i.extra}</span>}</div>
              </Photo>
            </button>
          ))}
        </div>
      )}
      {block.layout === 1 && (
        <Scroller label="Facilities">
          {items.map(i => (
            <button key={i.id} onClick={() => info(i)} className="g-card w-[250px] p-2.5 flex gap-3 text-left items-center cursor-pointer">
              <Photo src={i.image} icon="pool" className="size-[72px] g-img shrink-0" />
              <div><b className="text-[14px] block">{i.title}</b><span className="text-[12px] g-mute line-clamp-2">{i.desc}</span>{i.extra && <span className="text-[11.5px] g-brand font-semibold block mt-0.5">{i.extra}</span>}</div>
            </button>
          ))}
        </Scroller>
      )}
      {block.layout === 2 && (
        <div className="flex flex-col gap-4 @2xl:grid @2xl:grid-cols-2">
          {items.map(i => (
            <article key={i.id} className="g-card overflow-hidden">
              <Photo src={i.image} icon="pool" className="h-44" />
              <div className="p-4"><div className="flex items-center justify-between gap-2"><h3 className="g-h text-[18px]">{i.title}</h3>{i.extra && <span className="g-chip g-soft">{i.extra}</span>}</div><p className="text-[13.5px] g-mute mt-1">{i.desc}</p></div>
            </article>
          ))}
        </div>
      )}
    </Section>
  )
}

/* ---------------- Room upgrade ---------------- */
const feats = (i: Item) => (i.extra || '').split(',').map(s => s.trim()).filter(Boolean)
/** Several photos of one thing (a room): swipe sideways, dots below, tap for full screen. */
export function PhotoStrip({ item, icon, className, children }: { item: Item; icon: string; className?: string; children?: ReactNode }) {
  const { open } = useGuest()
  const pics = [item.image, ...(item.images || [])].filter(Boolean) as string[]
  const [cur, setCur] = useState(0)
  if (pics.length < 2) return <Photo src={item.image} icon={icon} className={className}>{children}</Photo>
  const list: Item[] = pics.map((src, n) => ({ id: item.id + '-' + n, title: `${item.title} · ${n + 1} of ${pics.length}`, image: src }))
  return (
    <div className={cx('relative overflow-hidden', className)}>
      <div onScroll={e => setCur(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))} className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-bar">
        {pics.map((src, n) => <button key={n} onClick={e => { e.stopPropagation(); open({ kind: 'photos', list, index: n }) }} aria-label={`Photo ${n + 1} of ${pics.length}`} className="w-full h-full shrink-0 snap-center cursor-zoom-in"><Photo src={src} icon={icon} className="w-full h-full" /></button>)}
      </div>
      {children}
      <span className="absolute top-3 right-3 g-chip bg-black/55 text-white !h-6 text-[11px] pointer-events-none">{cur + 1} / {pics.length}</span>
      <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1 pointer-events-none">{pics.map((_, n) => <span key={n} className={cx('h-1.5 rounded-full transition-all', n === cur ? 'w-4 bg-white' : 'w-1.5 bg-white/60')} />)}</div>
    </div>
  )
}

function Upgrade({ block }: P) {
  const { act, open, portal } = useGuest()
  const items = avail(block), c = block.content
  const [sel, setSel] = useState(0)
  if (!items.length) return null
  const go = (i: Item) => act('request', block, i)
  const per = (i: Item) => <span><b className="text-[15px]">+{inr(i.price || 0)}</b><span className="text-[12px] g-mute"> /night</span></span>
  if (block.layout === 0) return (
    <Section block={block}>
      <Head c={c} />
      <div className="flex flex-col gap-3.5 @2xl:grid @2xl:grid-cols-2">
        {items.map(i => (
          <article key={i.id} className="g-card overflow-hidden">
            <PhotoStrip item={i} icon="bed" className="h-48"><span className="absolute top-3 left-3 g-chip bg-white/90 g-brand pointer-events-none">Upgrade from {c.currentRoom}</span></PhotoStrip>
            <div className="p-4">
              <h3 className="g-h text-[20px]">{i.title}</h3>
              {i.desc && <p className="text-[13px] g-mute mt-0.5">{i.desc}</p>}
              <div className="flex flex-wrap gap-1.5 mt-2.5">{feats(i).map(f => <span key={f} className="g-chip g-sec text-[11.5px] font-medium">{f}</span>)}</div>
              <div className="flex items-center justify-between mt-3.5">{per(i)}<button className="g-btn sm" onClick={() => go(i)}>{btnText(c, 'upgrade')}</button></div>
            </div>
          </article>
        ))}
      </div>
    </Section>
  )
  if (block.layout === 1) {
    const i = items[Math.min(sel, items.length - 1)]
    const all = [...new Set(items.flatMap(feats))]
    return (
      <Section block={block}>
        <Head c={c} />
        {items.length > 1 && <div className="flex gap-1.5 mb-3 overflow-x-auto no-bar">{items.map((x, n) => <button key={x.id} onClick={() => setSel(n)} className={cx('g-chip h-8 px-3 cursor-pointer', n === sel ? 'g-bgbrand' : 'bg-white')}>{x.title}</button>)}</div>}
        <PhotoStrip key={i.id} item={i} icon="bed" className="h-44 g-img mb-2.5" />
        <div className="grid grid-cols-2 gap-2.5">
          <div className="g-card p-3.5 opacity-90">
            <p className="text-[11px] g-mute uppercase tracking-wider">Your room</p>
            <b className="text-[14.5px] block mt-0.5">{c.currentRoom}</b>
            <ul className="mt-3 space-y-2 text-[12.5px]">{all.map(f => <li key={f} className="flex gap-1.5 g-mute"><X size={14} className="shrink-0 mt-px opacity-50" />{f}</li>)}</ul>
            <p className="text-[12.5px] g-mute mt-3">Included</p>
          </div>
          <div className="g-card p-3.5 ring-2 ring-[var(--g-brand)]">
            <p className="text-[11px] g-brand uppercase tracking-wider font-semibold">Upgrade</p>
            <b className="text-[14.5px] block mt-0.5">{i.title}</b>
            <ul className="mt-3 space-y-2 text-[12.5px]">{all.map(f => <li key={f} className={cx('flex gap-1.5', !feats(i).includes(f) && 'g-mute line-through opacity-60')}><Check size={14} className="shrink-0 mt-px g-brand" />{f}</li>)}</ul>
            <div className="mt-3">{per(i)}</div>
          </div>
        </div>
        <button className="g-btn w-full mt-3" onClick={() => go(i)}>{c.btnText?.trim() ? `${c.btnText.trim()} · ${i.title}` : `Upgrade to ${i.title}`}</button>
      </Section>
    )
  }
  const best = items.reduce((a, b) => ((a.price || 0) < (b.price || 0) ? a : b))
  return (
    <Section block={block} className="!py-3">
      <button onClick={() => items.length > 1 ? open({ kind: 'upgrades', block }) : go(best)} className="w-full g-card overflow-hidden flex items-center text-left cursor-pointer">
        <Photo src={best.image} icon="bed" className="w-24 self-stretch min-h-[88px]" />
        <div className="flex-1 px-3.5 py-3">
          <p className="text-[11px] g-brand uppercase tracking-wider font-semibold">{fill(c.subtitle, portal) || 'Room upgrade'}</p>
          <b className="text-[14px] block leading-snug mt-0.5">Upgrade to {items.length > 1 ? 'a suite or villa' : best.title}</b>
          <span className="text-[12.5px] g-mute">from {inr(best.price || 0)} per night</span>
        </div>
        <ChevronRight size={18} className="mr-3 g-mute" />
      </button>
    </Section>
  )
}

/* ---------------- Guest assistance ---------------- */
function Assistance({ block }: P) {
  const { act } = useGuest()
  const items = avail(block)
  const go = (i: Item) => act('request', block, i)
  return (
    <Section block={block}>
      <Head c={block.content} />
      {block.layout === 0 && (
        <div className="grid grid-cols-3 @2xl:grid-cols-6 gap-2.5">
          {items.map(i => { const I = iconFor(i.icon); return (
            <button key={i.id} onClick={() => go(i)} className="flex flex-col items-center gap-2 py-3 cursor-pointer group">
              <span className="g-card size-14 grid place-items-center g-brand group-hover:-translate-y-0.5 transition" style={{ borderRadius: '999px' }}><I size={22} /></span>
              <span className="text-[12px] font-medium text-center leading-tight">{i.title}</span>
            </button>) })}
        </div>
      )}
      {block.layout === 1 && (
        <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-2.5">
          {items.map(i => { const I = iconFor(i.icon); return (
            <div key={i.id} className="g-card p-3.5 flex flex-col gap-2">
              <I size={20} className="g-brand" />
              <b className="text-[13.5px]">{i.title}</b>
              <span className="text-[12px] g-mute -mt-1 flex-1">{i.desc}</span>
              <button className="g-btn sm ghost w-full" onClick={() => go(i)}>{btnText(block.content, block.type)}</button>
            </div>) })}
        </div>
      )}
      {block.layout === 2 && (
        <div className="flex flex-wrap gap-2">
          {items.map(i => { const I = iconFor(i.icon); return (
            <button key={i.id} onClick={() => go(i)} className="g-card h-10 px-3.5 inline-flex items-center gap-2 text-[13px] font-medium cursor-pointer" style={{ borderRadius: '999px' }}><I size={15} className="g-brand" />{i.title}</button>) })}
        </div>
      )}
    </Section>
  )
}

/* ---------------- Announcement ---------------- */
function Announcement({ block }: P) {
  const { act, portal, mode } = useGuest()
  const [gone, setGone] = useState(false)
  const c = block.content
  if (gone && mode === 'guest') return null
  const link = c.cta && c.ctaAction !== 'none' && <button onClick={() => act(c.ctaAction, block)} className="font-semibold underline underline-offset-2 whitespace-nowrap cursor-pointer">{c.cta}</button>
  if (block.layout === 0) return (
    <section className="g-bgbrand px-5 py-4 @2xl:px-10 flex gap-3 items-start" style={designStyle(block.design)}>
      <Megaphone size={18} className="shrink-0 mt-0.5 opacity-85" />
      <div className="flex-1"><b className="text-[14px] block leading-snug">{fill(c.title, portal)}</b>{c.description && <p className="text-[12.5px] opacity-85 mt-0.5">{c.description}</p>}{link && <div className="text-[13px] mt-1.5">{link}</div>}</div>
    </section>
  )
  if (block.layout === 1) return (
    <section className="g-sec px-4 h-10 @2xl:px-10 flex items-center gap-2 text-[12.5px]" style={designStyle(block.design)}>
      <span className="size-1.5 rounded-full bg-[var(--g-brand)] shrink-0" />
      <span className="flex-1 truncate font-medium">{fill(c.title, portal)}</span>{link}
      <button aria-label="Dismiss" onClick={() => setGone(true)} className="opacity-60 hover:opacity-100 cursor-pointer"><X size={14} /></button>
    </section>
  )
  return (
    <Section block={block} className="!py-3">
      <div className="g-card overflow-hidden flex">
        <Photo src={c.image} icon="megaphone" className="w-[34%] min-h-[104px]" />
        <div className="p-3.5 flex-1"><span className="g-chip g-soft !h-5 text-[10.5px]"><Megaphone size={11} />Notice</span><b className="text-[13.5px] block mt-1.5 leading-snug">{fill(c.title, portal)}</b>{c.description && <p className="text-[12px] g-mute mt-0.5">{c.description}</p>}{link && <div className="text-[12.5px] mt-1 g-brand">{link}</div>}</div>
      </div>
    </Section>
  )
}

/* ---------------- Feedback ---------------- */
const FACES = [[Angry, 'Bad'], [Frown, 'Poor'], [Meh, 'Okay'], [Smile, 'Good'], [Laugh, 'Loved it']] as const
function Feedback({ block }: P) {
  const { portal, mode } = useGuest()
  const { set } = useStore()
  const c = block.content
  const [r, setR] = useState(0)
  const [note, setNote] = useState('')
  const [love, setLove] = useState('')
  const [done, setDone] = useState(false)
  const send = () => {
    if (mode !== 'guest' || !r) return
    set(s => { s.requests.unshift({ id: uid('r'), portalId: portal.id, at: Date.now(), guest: portal.booking.fullName, room: portal.booking.room, kind: 'Feedback', title: `${r} of 5 · ${FACES[r - 1][1]}`, detail: [love, note].filter(Boolean).join(' · ') || 'No comment', amount: 0, status: 'New' }) })
    setDone(true)
  }
  if (done) return <Section block={block}><div className="g-card p-6 text-center"><span className="g-soft size-12 rounded-full grid place-items-center mx-auto"><Check size={22} /></span><h3 className="g-h text-[19px] mt-3">Thank you, {portal.booking.guest}</h3>
    <p className="text-[13px] g-mute mt-1">{r >= 4 ? `We’re so glad you enjoyed ${portal.name}. A public review helps other travellers find us.` : 'The manager reads every note and will reach out to you on WhatsApp to make it right.'}</p>
    {r >= 4 && <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(portal.name + ', ' + portal.location)} target="_blank" rel="noopener noreferrer" onClick={e => { if (mode !== 'guest') e.preventDefault() }} className="g-btn sm mt-4 inline-flex"><Star size={14} />Review us on Google</a>}</div></Section>
  const L = block.layout
  return (
    <Section block={block}>
      <div className="g-card p-5">
        <h2 className="g-h text-[20px]">{fill(c.title, portal)}</h2>
        {c.question && <p className="text-[13px] g-mute mt-1">{c.question}</p>}
        {L === 0 && <div className="flex gap-1.5 mt-4" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map(n => <button key={n} role="radio" aria-checked={r === n} aria-label={n + ' stars'} onClick={() => setR(n)} className="cursor-pointer"><Star size={34} strokeWidth={1.5} className={n <= r ? 'fill-[var(--g-brand)] text-[var(--g-brand)]' : 'text-black/20'} /></button>)}</div>}
        {L === 1 && <div className="grid grid-cols-5 gap-1.5 mt-4" role="radiogroup" aria-label="Rating">{FACES.map(([I, l], n) => <button key={l} role="radio" aria-checked={r === n + 1} onClick={() => setR(n + 1)} className={cx('flex flex-col items-center gap-1 py-2.5 rounded-xl transition cursor-pointer', r === n + 1 ? 'g-soft' : 'hover:bg-black/[.03]')}><I size={30} strokeWidth={1.5} className={r === n + 1 ? 'g-brand' : 'text-black/40'} /><span className="text-[11px] font-medium">{l}</span></button>)}</div>}
        {L === 2 && (
          <div className="mt-4 space-y-3">
            <div><p className="text-[12.5px] font-medium mb-1.5">Overall</p><div className="flex gap-1.5">{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => setR(n)} className={cx('flex-1 h-10 rounded-lg text-[14px] font-semibold cursor-pointer', r === n ? 'g-bgbrand' : 'bg-black/[.04]')}>{n}</button>)}</div></div>
            <label className="block"><span className="text-[12.5px] font-medium">What did you love?</span><input value={love} onChange={e => setLove(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-lg bg-black/[.03] border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]" /></label>
          </div>
        )}
        {(r > 0 || L === 2) && <textarea value={note} onChange={e => setNote(e.target.value)} placeholder={r && r < 4 ? 'What could we do better?' : 'Anything else to share? (optional)'} className="mt-3 w-full min-h-[76px] p-3 rounded-lg bg-black/[.03] border border-black/10 text-[14px] outline-none focus:border-[var(--g-brand)]" />}
        <button className="g-btn w-full mt-3" disabled={!r} onClick={send}>{c.cta || 'Send feedback'}</button>
      </div>
    </Section>
  )
}

/* ---------------- Breadcrumb ---------------- */
function Breadcrumb({ block }: P) {
  const { portal, pageId, go, mode } = useGuest()
  const c = block.content, L = block.layout
  const home = portal.pages[0], cur = portal.pages.find(p => p.id === pageId) || home
  const mid = portal.pages.find(p => p.id === c.parent && p.id !== home.id && p.id !== cur.id && !p.disabled)
  const trail = cur.id === home.id ? [home] : [home, ...(mid ? [mid] : []), cur]
  const label = (p: typeof home) => p.id === home.id ? (c.title?.trim() || home.name) : p.name
  const withTitle = c.show?.title !== false && cur.id !== home.id
  if (cur.id === home.id && mode === 'guest') return null
  if (cur.id === home.id) return <Section block={block} className="!py-3"><p className="text-[12px] g-mute">Breadcrumb · shows on inner pages, such as Home › Dining</p></Section>
  const HomeI = iconFor(home.icon), CurI = iconFor(cur.icon)
  const back = trail[trail.length - 2]
  const crumbs = (onDark?: boolean) => (
    <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-0.5 text-[12.5px]">
      {trail.map((p, n) => { const last = n === trail.length - 1, first = n === 0; return (
        <li key={p.id} className="inline-flex items-center gap-0.5">
          {last
            ? <span aria-current="page" className={cx('h-7 px-2.5 rounded-full inline-flex items-center font-semibold', onDark ? 'bg-white/20' : 'g-soft')}>{label(p)}</span>
            : <button onClick={() => go(p.id)} className={cx('h-7 px-2 rounded-full inline-flex items-center gap-1.5 font-medium cursor-pointer transition', onDark ? 'hover:bg-white/15 opacity-85' : 'g-mute hover:bg-black/5 hover:text-[var(--g-brand)]')}>{first && <HomeI size={14} />}{label(p)}</button>}
          {!last && <ChevronRight size={14} className="opacity-35" />}
        </li>) })}
    </ol></nav>
  )
  if (L === 1) return (
    <Section block={block} className="!py-3">
      <div className="flex items-center gap-3">
        <button onClick={() => go(back.id)} aria-label={`Back to ${label(back)}`} className="size-10 rounded-full bg-white border border-black/10 shadow-sm grid place-items-center cursor-pointer hover:border-[var(--g-brand)] shrink-0"><ChevronLeft size={19} className="g-brand" /></button>
        <div className="min-w-0">
          <button onClick={() => go(back.id)} className="text-[11.5px] g-mute font-medium cursor-pointer hover:underline block">Back to {label(back)}</button>
          {withTitle ? <h1 className="g-h text-[21px] @2xl:text-[26px] leading-tight truncate">{cur.name}</h1> : <b className="text-[14px]">{cur.name}</b>}
        </div>
      </div>
    </Section>
  )
  if (L === 2) return (
    <Section block={block} className="g-bgbrand !py-5 @2xl:!py-8">
      {crumbs(true)}
      {withTitle && <div className="flex items-center gap-3 mt-3"><span className="size-11 rounded-xl bg-white/15 grid place-items-center shrink-0"><CurI size={21} /></span><h1 className="g-h text-[26px] @2xl:text-[34px] leading-tight">{cur.name}</h1></div>}
    </Section>
  )
  return (
    <Section block={block} className="!pb-2 !pt-4">
      {crumbs()}
      {withTitle && <h1 className="g-h text-[25px] @2xl:text-[32px] mt-2 leading-tight">{cur.name}</h1>}
    </Section>
  )
}

export const RENDER: Record<Block['type'], (p: P) => ReactNode> = {
  partners: Partners, thanks: Thanks, rebook: Rebook, explore: Explore,
  hero: Hero, quicknav: QuickNav, promo: Promo, gallery: Gallery, services: Bookable, booking: Booking, directory: Directory,
  facilities: Facilities, buffet: BuffetSection, menu: MenuSection, upgrade: Upgrade, experiences: Bookable, transfers: Transfers, trip: Trip, rentals: Rentals, assistance: Assistance,
  announcement: Announcement, feedback: Feedback, breadcrumb: Breadcrumb,
  header: () => null, footer: () => null,
}
export function BlockView({ block }: P) {
  const R = RENDER[block.type]
  const { desktop } = useGuest()
  const L = layoutOf(block, desktop), b = L === block.layout ? block : { ...block, layout: L }
  return R ? <BlockGate block={b}><R block={b} /></BlockGate> : <div className="p-4 text-sm">Unknown component: {DEF[block.type]?.name || block.type}</div>
}
