import { useState } from 'react'
import { Search, RotateCcw, ChevronDown, UtensilsCrossed, Soup } from 'lucide-react'
import type { BlockType, Item, Portal } from '../types'
import { DEF } from '../data/registry'
import { iconFor } from '../data/icons'
import { cx, inr } from '../lib'
import { useStore } from '../store'
import { Button, Input, Toggle, toast } from '../ui'

/** Components whose items can run out or stop. Items with the same name are switched together on every page. */
const TYPES: BlockType[] = ['rentals', 'experiences', 'services', 'transfers', 'upgrade', 'assistance', 'partners']
const blocksOf = (p: Portal, t: BlockType) => p.pages.flatMap(pg => pg.blocks).filter(b => b.type === t)
const itemsOf = (p: Portal, t: BlockType) => {
  const seen = new Map<string, Item>()
  for (const b of blocksOf(p, t)) for (const i of b.content.items || []) if (!seen.has(i.title)) seen.set(i.title, i)
  return [...seen.values()]
}

function Row({ title, sub, on, onChange, img, icon }: { title: string; sub?: string; on: boolean; onChange: (v: boolean) => void; img?: string; icon?: string }) {
  const I = iconFor(icon)
  return (
    <label className={cx('flex items-center gap-3 px-3.5 sm:px-4 min-h-[56px] py-2 cursor-pointer', !on && 'bg-stone-50')}>
      {img ? <span className="size-9 rounded-lg bg-cream overflow-hidden shrink-0"><img src={img} alt="" className="size-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} /></span> : <span className="size-9 rounded-lg bg-forest-50 text-forest grid place-items-center shrink-0"><I size={16} /></span>}
      <span className="flex-1 min-w-0"><b className={cx('block text-[14px] font-medium truncate', !on && 'text-mute line-through')}>{title}</b>{sub && <span className="block text-[12px] text-mute truncate">{sub}</span>}</span>
      <span className={cx('text-[11.5px] font-semibold shrink-0 hidden sm:inline', on ? 'text-forest' : 'text-amber-700')}>{on ? 'Available' : 'Off'}</span>
      <Toggle on={on} onChange={onChange} label={(on ? 'Turn off ' : 'Turn on ') + title} />
    </label>
  )
}

function Group({ title, icon, off, total, children, master }: { title: string; icon: React.ReactNode; off: number; total: number; children: React.ReactNode; master?: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="rounded-2xl bg-white border border-line overflow-hidden">
      <div className="flex items-center gap-3 px-3.5 sm:px-4 h-14 border-b border-line">
        <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer">
          <span className="size-8 rounded-lg bg-forest text-white grid place-items-center shrink-0">{icon}</span>
          <span className="min-w-0"><b className="block text-[14.5px] truncate">{title}</b><span className={cx('block text-[11.5px]', off ? 'text-amber-700 font-medium' : 'text-mute')}>{off ? `${off} of ${total} off` : `All ${total} available`}</span></span>
          <ChevronDown size={16} className={cx('text-mute transition shrink-0', !open && '-rotate-90')} />
        </button>
        {master}
      </div>
      {open && <div className="divide-y divide-line">{children}</div>}
    </section>
  )
}

/** One screen, phone-friendly, to switch off what's unavailable right now, so guests never request something that has run out. */
export function AvailabilityView() {
  const { portal, edit } = useStore()
  const [q, setQ] = useState('')
  const match = (s: string) => !q.trim() || s.toLowerCase().includes(q.trim().toLowerCase())
  const { buffet, ordering } = portal.dining
  const setItem = (t: BlockType, title: string, v: boolean) => edit(p => { for (const b of blocksOf(p, t)) for (const i of b.content.items || []) if (i.title === title) i.available = v })
  // Whole component on or off: its request buttons are disabled with a note, on every page.
  const taking = (t: BlockType) => blocksOf(portal, t).every(b => (b.content.btn || 'on') === 'on')
  const setTaking = (t: BlockType, v: boolean) => { edit(p => { for (const b of blocksOf(p, t)) { b.content.btn = v ? 'on' : 'off'; if (!v && !b.content.btnNote) b.content.btnNote = 'Not available right now' } }); toast(v ? `${DEF[t].name}: taking requests again` : `${DEF[t].name}: requests paused for guests`) }
  const dishes = ordering.categories.flatMap(c => c.items.map(f => ({ f, cat: c.name })))
  const offCount = dishes.filter(d => !d.f.available).length + buffet.sessions.filter(s => s.paused).length + TYPES.reduce((a, t) => a + itemsOf(portal, t).filter(i => i.available === false).length, 0)
  const allOn = () => { edit(p => {
    p.dining.ordering.categories.forEach(c => c.items.forEach(f => { f.available = true }))
    p.dining.buffet.sessions.forEach(s => { s.paused = false; s.finished = '' })
    for (const t of TYPES) for (const b of blocksOf(p, t)) { b.content.items?.forEach(i => { i.available = true }); b.content.btn = 'on' }
  }); toast('Everything is available again') }
  const master = (t: BlockType) => <label className="flex items-center gap-2 text-[12px] text-mute shrink-0"><span className="hidden sm:inline">Requests</span><Toggle size="sm" on={taking(t)} onChange={v => setTaking(t, v)} label={`Take ${DEF[t].name} requests`} /></label>
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="max-w-2xl mx-auto px-3 py-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a dish, vehicle, service…" className="pl-9" aria-label="Search" /></div>
          <Button variant="ghost" icon={<RotateCcw size={14} />} disabled={!offCount} onClick={allOn}><span className="hidden sm:inline">Turn all on</span></Button>
        </div>
        <p className="text-[12.5px] text-mute px-1">{offCount ? `${offCount} switched off. ` : ''}Switch off anything that has run out. Guests see it as unavailable straight away and can’t request it. Works from your phone too.</p>

        {ordering.categories.length > 0 && (
          <Group title="Food menu" icon={<UtensilsCrossed size={16} />} off={dishes.filter(d => !d.f.available).length} total={dishes.length}>
            {dishes.filter(d => match(d.f.name) || match(d.cat)).map(({ f, cat }) => (
              <Row key={f.id} title={f.name} sub={`${cat} · ${inr(f.price)}`} img={f.image} on={f.available} onChange={v => edit(p => { p.dining.ordering.categories.forEach(c => c.items.forEach(x => { if (x.id === f.id) x.available = v })) })} />
            ))}
          </Group>
        )}

        {buffet.sessions.length > 0 && (
          <Group title="Buffet" icon={<Soup size={16} />} off={buffet.sessions.filter(s => s.paused).length} total={buffet.sessions.length}>
            {buffet.sessions.filter(s => match(s.name)).map(s => (
              <div key={s.id}>
                <Row title={s.name} sub={`${s.meal} · ${s.location}`} img={s.images[0]} on={!s.paused} onChange={v => edit(p => { const x = p.dining.buffet.sessions.find(y => y.id === s.id); if (x) x.paused = !v })} />
                {!s.paused && <div className="px-3.5 sm:px-4 pb-3 -mt-1"><Input value={s.finished || ''} onChange={e => edit(p => { const x = p.dining.buffet.sessions.find(y => y.id === s.id); if (x) x.finished = e.target.value })} placeholder="Dishes that finished, e.g. Gulab jamun, Paneer tikka" aria-label={`Finished dishes at ${s.name}`} className="h-9 text-[13px]" /></div>}
              </div>
            ))}
          </Group>
        )}

        {TYPES.map(t => { const list = itemsOf(portal, t); if (!list.length) return null; const D = DEF[t], Icon = D.icon; return (
          <Group key={t} title={D.name} icon={<Icon size={16} />} off={list.filter(i => i.available === false).length} total={list.length} master={master(t)}>
            {!taking(t) && <p className="px-4 py-2.5 text-[12.5px] bg-amber-50 text-amber-900">Requests are paused: guests see the items but can’t request them.</p>}
            {list.filter(i => match(i.title)).map(i => <Row key={i.title} title={i.title} sub={[i.tag, i.price ? inr(i.price) + (i.unit ? ' ' + i.unit : '') : i.unit].filter(Boolean).join(' · ')} img={i.image} icon={i.icon} on={i.available !== false} onChange={v => setItem(t, i.title, v)} />)}
          </Group>) })}
      </div>
    </div>
  )
}
