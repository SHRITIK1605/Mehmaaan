import { useState } from 'react'
import { X, Soup, UtensilsCrossed, ArrowRight, Info, Layers, Eye, EyeOff, Navigation, Route, KeyRound, ChevronDown } from 'lucide-react'
import type { Block, Page } from '../types'
import { DEF, RENTALS_CFG, type Def, type FieldDef } from '../data/registry'
import { iconFor } from '../data/icons'
import { cx, ruleLabel, shows } from '../lib'
import { useStore } from '../store'
import { Button, ColorField, Field, Input, Segmented, Textarea, Toggle, ImageField } from '../ui'
import { LayoutSelector } from './LayoutSelector'
import { VisibilitySettings } from './VisibilitySettings'
import { ItemsEditor, IconPicker, LinkSelect } from './ItemsEditor'

type Tab = 'content' | 'style' | 'display'

function FieldInput({ f, block, onChange }: { f: FieldDef; block: Block; onChange: (fn: (b: Block) => void) => void }) {
  const c = block.content
  const setK = (v: unknown) => onChange(b => { (b.content as Record<string, unknown>)[f.key] = v })
  switch (f.kind) {
    case 'text': return <Field label={f.label} hint={f.hint}><Input value={(c[f.key] as string) || ''} onChange={e => setK(e.target.value)} /></Field>
    case 'textarea': return <Field label={f.label}><Textarea value={(c[f.key] as string) || ''} onChange={e => setK(e.target.value)} /></Field>
    case 'image': return <ImageField label={f.label} value={c.image} onChange={setK} />
    case 'logo': return <label className="flex items-center justify-between gap-3 text-sm"><span className="text-[12.5px] font-medium text-ink/80">{f.label}</span><Toggle on={!!c.showLogo} onChange={setK} label={f.label} /></label>
    case 'align': return <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{f.label}</span><Segmented value={c.align || 'left'} onChange={setK} options={[['left', 'Left'], ['center', 'Centre']]} /></div>
    case 'columns': return block.layout === 0 ? <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{f.label}</span><Segmented value={String(c.columns || 3) as '2' | '3'} onChange={v => setK(+v)} options={[['2', '2 columns'], ['3', '3 columns']]} /></div> : null
    case 'confirm': return <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{f.label}</span><Segmented full value={c.confirm || 'host'} onChange={setK} options={[['host', 'Host approves'], ['instant', 'Instant']]} /><p className="text-xs text-mute mt-1">{c.confirm === 'instant' ? 'Guests are upgraded on the spot.' : 'You get a request and confirm availability.'}</p></div>
    case 'cta': return (
      <div className="rounded-xl border border-line p-3 space-y-2.5 bg-cream/50">
        <Field label={f.label + ' label'} hint={!c.cta ? 'Leave empty to hide the button' : undefined}><Input value={c.cta || ''} onChange={e => setK(e.target.value)} placeholder="e.g. Book now" /></Field>
        {c.cta && <Field label="Button action"><LinkSelect value={c.ctaAction} onChange={v => onChange(b => { b.content.ctaAction = v })} /></Field>}
      </div>
    )
  }
}

function DiningLink({ goDining }: { goDining: () => void }) {
  const { portal, edit } = useStore()
  const d = portal.dining
  const row = (I: typeof Soup, name: string, on: boolean, sub: string, set: (v: boolean) => void) => (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <span className={cx('size-9 rounded-lg grid place-items-center', on ? 'bg-forest-50 text-forest' : 'bg-[#f1f0ea] text-mute')}><I size={17} /></span>
      <div className="flex-1"><b className="text-sm block">{name}</b><span className="text-xs text-mute">{sub}</span></div>
      <Toggle on={on} onChange={set} label={name} />
    </div>
  )
  const items = d.ordering.categories.reduce((a, c) => a + c.items.length, 0)
  return (
    <div className="space-y-2.5">
      <span className="block text-[12.5px] font-medium text-ink/80">Dining methods</span>
      <div className="rounded-xl border border-line bg-white divide-y divide-line">
        {row(Soup, 'Buffet', d.buffet.enabled, `${d.buffet.sessions.length} session${d.buffet.sessions.length === 1 ? '' : 's'}`, v => edit(p => { p.dining.buffet.enabled = v }))}
        {row(UtensilsCrossed, 'Food ordering', d.ordering.enabled, `${d.ordering.categories.length} categories · ${items} items`, v => edit(p => { p.dining.ordering.enabled = v }))}
      </div>
      <p className="text-xs text-mute">The guest view adapts on its own: one method shows on its own, both show side by side.</p>
      <Button variant="ghost" className="w-full" onClick={goDining}>Open dining setup<ArrowRight size={15} /></Button>
    </div>
  )
}

type PartKey = 'routes' | 'trip' | 'rentals'
function Part({ k, I, name, sub, on, set, open, setOpen, children }: { k: PartKey; I: typeof Route; name: string; sub: string; on: boolean; set: (v: boolean) => void; open: PartKey | null; setOpen: (k: PartKey | null) => void; children: React.ReactNode }) {
  return (
    <div className={cx('rounded-xl border bg-white', open === k ? 'border-sage shadow-sm' : 'border-line')}>
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className={cx('size-8 rounded-lg grid place-items-center shrink-0', on ? 'bg-forest-50 text-forest' : 'bg-[#f1f0ea] text-mute')}><I size={16} /></span>
        <button type="button" onClick={() => setOpen(open === k ? null : k)} className="flex-1 text-left min-w-0 cursor-pointer"><b className="text-[13px] block">{name}</b><span className="text-[11.5px] text-mute block truncate">{sub}</span></button>
        <Toggle size="sm" on={on} onChange={set} label={name} />
        <button type="button" aria-label={open === k ? 'Collapse' : 'Edit'} onClick={() => setOpen(open === k ? null : k)} className="size-7 grid place-items-center rounded-md text-mute hover:bg-black/5 cursor-pointer"><ChevronDown size={15} className={cx('transition', open === k && 'rotate-180')} /></button>
      </div>
      {open === k && <div className={cx('px-3 pb-3 pt-2 border-t border-line space-y-3', !on && 'opacity-60')}>{children}</div>}
    </div>
  )
}

function TransportSettings({ block, def, onChange }: { block: Block; def: Def; onChange: (fn: (b: Block) => void) => void }) {
  const c = block.content
  const [open, setOpen] = useState<'routes' | 'trip' | 'rentals' | null>('routes')
  const trip = c.trip || { enabled: false, title: 'Plan your own trip', desc: '', vehicles: [], fare: 0 }
  const setTrip = (fn: (t: NonNullable<typeof c.trip>) => void) => onChange(b => { b.content.trip ||= { ...trip }; fn(b.content.trip) })
  return (
    <div className="space-y-2.5">
      <span className="block text-[12.5px] font-medium text-ink/80">Transport options</span>
      <Part open={open} setOpen={setOpen} k="routes" I={Route} name="Fixed routes" sub={`${(c.items || []).length} routes you price, e.g. airport to stay`} on={c.routesOn !== false} set={v => onChange(b => { b.content.routesOn = v })}>
        <Field label="Heading"><Input value={c.routesTitle || ''} onChange={e => onChange(b => { b.content.routesTitle = e.target.value })} /></Field>
        <ItemsEditor block={block} def={def} onChange={onChange} hideHeader />
      </Part>
      <Part open={open} setOpen={setOpen} k="trip" I={Navigation} name="Guest's own trip" sub="Guest types A to B, your stay is filled in" on={trip.enabled} set={v => setTrip(t => { t.enabled = v })}>
        <Field label="Heading"><Input value={trip.title} onChange={e => setTrip(t => { t.title = e.target.value })} /></Field>
        <Field label="Short note"><Textarea rows={2} value={trip.desc} onChange={e => setTrip(t => { t.desc = e.target.value })} /></Field>
        <Field label="Vehicles to choose from" hint="Separate with commas"><Input value={trip.vehicles.join(', ')} onChange={e => setTrip(t => { t.vehicles = e.target.value.split(',').map(x => x.trimStart()).filter((x, i, a) => x || i === a.length - 1) })} onBlur={() => setTrip(t => { t.vehicles = t.vehicles.map(x => x.trim()).filter(Boolean) })} /></Field>
        <Field label="Fares from (₹)" hint="Shown as a guide. Use 0 to hide. You send the exact fare."><Input type="number" min={0} value={trip.fare} onChange={e => setTrip(t => { t.fare = Math.max(0, +e.target.value) })} /></Field>
      </Part>
      <Part open={open} setOpen={setOpen} k="rentals" I={KeyRound} name="Rentals" sub={`${(c.rentals || []).length} vehicles: scooter, bike, car`} on={c.rentalsOn !== false} set={v => onChange(b => { b.content.rentalsOn = v })}>
        <Field label="Heading"><Input value={c.rentalsTitle || ''} onChange={e => onChange(b => { b.content.rentalsTitle = e.target.value })} /></Field>
        <ItemsEditor block={block} def={def} onChange={onChange} cfg={RENTALS_CFG} listKey="rentals" hideHeader />
      </Part>
    </div>
  )
}

function BookingSample() {
  const { portal, edit } = useStore()
  const b = portal.booking
  return (
    <div className="space-y-3">
      <div className="flex gap-2 rounded-xl bg-forest-50 text-forest p-3 text-[13px]"><Info size={16} className="shrink-0 mt-0.5" />Filled in for each guest from their booking and web check-in. Edit the sample guest to test.</div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Guest first name"><Input value={b.guest} onChange={e => edit(p => { p.booking.guest = e.target.value })} /></Field>
        <Field label="Full name"><Input value={b.fullName} onChange={e => edit(p => { p.booking.fullName = e.target.value })} /></Field>
        <Field label="Room number"><Input value={b.room} onChange={e => edit(p => { p.booking.room = e.target.value })} /></Field>
        <Field label="Room type"><Input value={b.roomType} onChange={e => edit(p => { p.booking.roomType = e.target.value })} /></Field>
        <Field label="Check-in"><Input type="date" value={b.checkIn} onChange={e => edit(p => { p.booking.checkIn = e.target.value })} /></Field>
        <Field label="Check-out"><Input type="date" value={b.checkOut} min={b.checkIn} onChange={e => edit(p => { p.booking.checkOut = e.target.value })} /></Field>
      </div>
    </div>
  )
}

function PageSettings({ page, select }: { page: Page; select: (id: string) => void }) {
  const { portal, edit } = useStore()
  const I = iconFor(page.icon)
  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center gap-3">
        <span className="size-10 rounded-xl bg-forest-50 text-forest grid place-items-center"><I size={19} /></span>
        <div><p className="text-xs text-mute">Page</p><h2 className="font-semibold text-ink">{page.name}</h2></div>
      </div>
      <Field label="Page name" error={!page.name.trim() ? 'Give the page a name' : undefined}><Input value={page.name} onChange={e => edit(p => { p.pages.find(x => x.id === page.id)!.name = e.target.value })} /></Field>
      <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Icon</span><IconPicker value={page.icon} onChange={k => edit(p => { p.pages.find(x => x.id === page.id)!.icon = k })} /></div>
      <label className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
        <Navigation size={17} className="text-forest" /><span className="flex-1"><b className="text-sm block">Show in guest navigation</b><span className="text-xs text-mute">Pages not in navigation can still be opened from buttons and links.</span></span>
        <Toggle on={page.inNav} onChange={v => edit(p => { p.pages.find(x => x.id === page.id)!.inNav = v })} label="Show in navigation" />
      </label>
      <div>
        <p className="text-[12.5px] font-medium text-ink/80 mb-2 flex items-center gap-1.5"><Layers size={14} />Components on this page</p>
        {!page.blocks.length && <p className="text-sm text-mute">None yet. Add one from the library on the left.</p>}
        <div className="space-y-1">
          {page.blocks.map(b => { const d = DEF[b.type], BI = d.icon, vis = shows(b, portal); return (
            <button key={b.id} onClick={() => select(b.id)} className="w-full flex items-center gap-2.5 h-10 px-2.5 rounded-lg hover:bg-white text-left cursor-pointer">
              <BI size={15} className="text-mute" /><span className="flex-1 text-[13px] truncate">{d.name}</span>
              {ruleLabel(b) && <span className="text-[11px] text-mute truncate max-w-[110px]">{ruleLabel(b)}</span>}
              {vis ? <Eye size={14} className="text-forest/70" /> : <EyeOff size={14} className="text-mute" />}
            </button>) })}
        </div>
      </div>
    </div>
  )
}

export function ComponentSettings({ page, blockId, select, goDining }: { page: Page; blockId: string | null; select: (id: string | null) => void; goDining: () => void }) {
  const { portal, edit } = useStore()
  const [tab, setTab] = useState<Tab>('content')
  const block = page.blocks.find(b => b.id === blockId)
  if (!block) return <PageSettings page={page} select={id => { select(id); setTab('content') }} />
  const def = DEF[block.type], Icon = def.icon
  const change = (fn: (b: Block) => void) => edit(p => { const b = p.pages.find(x => x.id === page.id)?.blocks.find(x => x.id === block.id); if (b) fn(b) })
  const t = portal.theme
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 border-b border-line">
        <div className="flex items-center gap-3">
          <span className="size-9 rounded-xl bg-forest text-white grid place-items-center"><Icon size={17} /></span>
          <div className="flex-1"><h2 className="font-semibold text-ink text-[15px] leading-tight">{def.name}</h2><p className="text-xs text-mute">{ruleLabel(block) || 'Always visible'}</p></div>
          <button aria-label="Close settings" onClick={() => select(null)} className="size-8 grid place-items-center rounded-lg text-mute hover:bg-black/5 cursor-pointer"><X size={17} /></button>
        </div>
        <div className="mt-3.5"><Segmented full value={tab} onChange={setTab} options={[['content', 'Content'], ['style', 'Style'], ['display', 'Visibility']]} /></div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 py-4 space-y-5">
        {tab === 'content' && <>
          <div><span className="block text-[12.5px] font-medium text-ink/80 mb-2">Layout</span><LayoutSelector value={block.layout} options={def.layouts} onChange={l => change(b => { b.layout = l })} /></div>
          {def.fields.map(f => <FieldInput key={String(f.key) + f.kind} f={f} block={block} onChange={change} />)}
          {block.type === 'dining' && <DiningLink goDining={goDining} />}
          {block.type === 'booking' && <BookingSample />}
          {block.type === 'transport' && <TransportSettings block={block} def={def} onChange={change} />}
          {def.items && block.type !== 'transport' && <ItemsEditor block={block} def={def} onChange={change} />}
        </>}
        {tab === 'style' && <>
          <ColorField label="Background colour" allowDefault value={block.design.bg} onChange={v => change(b => { b.design.bg = v })} swatches={['#FFFFFF', t.bg, t.brand, t.secondary]} />
          <ColorField label="Text colour" allowDefault value={block.design.text} onChange={v => change(b => { b.design.text = v })} swatches={['#1F2622', '#FFFFFF', t.brand]} />
          <p className="text-xs text-mute">Leave empty to follow the theme in the Design tab.</p>
        </>}
        {tab === 'display' && <VisibilitySettings block={block} onChange={change} />}
      </div>
    </div>
  )
}
