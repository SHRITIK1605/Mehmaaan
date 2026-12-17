import { useState } from 'react'
import { X, Smartphone, Monitor, Soup, UtensilsCrossed, ArrowRight, Info, Layers, Eye, EyeOff, Navigation, ChevronDown, MapPin } from 'lucide-react'
import type { Block, Page } from '../types'
import { ABOUT, BTN_TEXT, DEF, type FieldDef } from '../data/registry'
import { SOCIAL } from '../guest/brand-icons'
import { headerMode } from '../guest/GuestShell'
import { iconFor } from '../data/icons'
import { cx, ruleLabel, shows, navFull, NAV_FULL_MSG, isSynced, layoutOf, headerOf } from '../lib'
import { useStore } from '../store'
import { Button, ColorField, Field, Input, Segmented, Select, Textarea, Toggle, ImageField, toast } from '../ui'
import { LayoutSelector } from './LayoutSelector'
import { MiniPreview } from './MiniPreview'
import { VisibilitySettings } from './VisibilitySettings'
import { justAdded, findBlock, type Device } from './BuilderCanvas'
import { ItemsEditor, IconPicker, LinkSelect } from './ItemsEditor'

type Tab = 'content' | 'style' | 'display'

function FieldInput({ f, block, onChange }: { f: FieldDef; block: Block; onChange: (fn: (b: Block) => void) => void }) {
  const c = block.content
  const setK = (v: unknown) => onChange(b => { (b.content as Record<string, unknown>)[f.key] = v })
  switch (f.kind) {
    case 'text': return <Field label={f.label} hint={f.hint}><Input value={(c[f.key] as string) || ''} onChange={e => setK(e.target.value)} /></Field>
    case 'textarea': return <Field label={f.label}><Textarea value={(c[f.key] as string) || ''} onChange={e => setK(e.target.value)} /></Field>
    case 'image': return block.type === 'hero'
      ? <ImageField label={f.label} value={c.image} onChange={setK} slot="hero" phone={c.imageMobile} onPhone={v => onChange(b => { b.content.imageMobile = v })} />
      : <ImageField label={f.label} value={c.image} onChange={setK} slot="banner" />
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

function DiningLink({ which, goDining }: { which: 'buffet' | 'menu'; goDining: () => void }) {
  const { portal, edit } = useStore()
  const d = portal.dining
  const isB = which === 'buffet'
  const on = isB ? d.buffet.enabled : d.ordering.enabled
  const items = d.ordering.categories.reduce((a, c) => a + c.items.length, 0)
  const I = isB ? Soup : UtensilsCrossed
  return (
    <div className="space-y-2.5">
      <span className="block text-[12.5px] font-medium text-ink/80">{isB ? 'Buffet sessions' : 'Menu'}</span>
      <div className="rounded-xl border border-line bg-white flex items-center gap-3 px-3.5 py-3">
        <span className={cx('size-9 rounded-lg grid place-items-center', on ? 'bg-forest-50 text-forest' : 'bg-[#f1f0ea] text-mute')}><I size={17} /></span>
        <div className="flex-1"><b className="text-sm block">{isB ? 'Show buffet to guests' : 'Take food orders'}</b><span className="text-xs text-mute">{isB ? `${d.buffet.sessions.length} session${d.buffet.sessions.length === 1 ? '' : 's'}` : `${d.ordering.categories.length} categories · ${items} dishes`}</span></div>
        <Toggle on={on} onChange={v => edit(p => { if (isB) p.dining.buffet.enabled = v; else p.dining.ordering.enabled = v })} label={isB ? 'Buffet on' : 'Food ordering on'} />
      </div>
      <p className="text-xs text-mute">{isB ? 'Sessions, timings, prices and who it’s included for are set in Dining setup.' : 'Dishes, add-ons, timings, delivery and pickup are set in Dining setup.'}</p>
      <Button variant="ghost" className="w-full" onClick={goDining}>{isB ? 'Manage buffet sessions' : 'Manage menu'}<ArrowRight size={15} /></Button>
    </div>
  )
}

function TripEditor({ block, onChange }: { block: Block; onChange: (fn: (b: Block) => void) => void }) {
  const { portal } = useStore()
  const t = block.content.trip || { vehicles: [], fare: 0 }
  const setTrip = (fn: (t: NonNullable<Block['content']['trip']>) => void) => onChange(b => { b.content.trip ||= { vehicles: [], fare: 0 }; fn(b.content.trip) })
  return (
    <div className="space-y-3">
      <Field label="Vehicles to choose from" hint="Separate with commas, e.g. Hatchback, Sedan, SUV"><Input value={t.vehicles.join(', ')} onChange={e => setTrip(x => { x.vehicles = e.target.value.split(',').map(v => v.trimStart()).filter((v, i, a) => v || i === a.length - 1) })} onBlur={() => setTrip(x => { x.vehicles = x.vehicles.map(v => v.trim()).filter(Boolean) })} /></Field>
      <Field label="Fares from (₹)" hint="A guide shown to guests. Use 0 to hide it. You send the exact fare from Requests."><Input type="number" min={0} value={t.fare} onChange={e => setTrip(x => { x.fare = Math.max(0, +e.target.value) })} /></Field>
      <div className="flex gap-2 rounded-xl bg-cream/70 border border-line p-3 text-[12.5px] text-ink/80"><MapPin size={15} className="shrink-0 mt-0.5 text-forest" />Pickup is filled in as {'“'}{portal.name}, {portal.location}{'”'}. Guests can swap it to make your stay the drop.</div>
    </div>
  )
}

function HeaderOptions({ block, onChange }: { block: Block; onChange: (fn: (b: Block) => void) => void }) {
  const c = block.content
  const bm = headerMode(c)
  const lbl = (t: string) => <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{t}</span>
  return (
    <div className="space-y-4">
      <div>{lbl('Show')}<Segmented full value={bm} onChange={v => onChange(b => { b.content.brandMode = v; b.content.showLogo = v !== 'name' })} options={[['logo', 'Logo'], ['name', 'Name'], ['both', 'Both']]} /></div>
      <div>{lbl('Position')}<Segmented full value={c.align === 'center' ? 'center' : 'left'} onChange={v => onChange(b => { b.content.align = v })} options={[['left', 'Left'], ['center', 'Centre']]} /></div>
      <div>{lbl('While scrolling')}<Segmented full value={c.sticky === false ? 'scroll' : 'sticky'} onChange={v => onChange(b => { b.content.sticky = v === 'sticky' })} options={[['sticky', 'Sticky, always visible'], ['scroll', 'Scrolls away']]} /></div>
    </div>
  )
}

function SocialEditor({ block, onChange }: { block: Block; onChange: (fn: (b: Block) => void) => void }) {
  const so = block.content.social || {}
  return (
    <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Social profiles</span>
      <div className="rounded-xl border border-line bg-white divide-y divide-line">
        {SOCIAL.map(([k, l, I]) => (
          <label key={k} className="flex items-center gap-2.5 px-3 h-11">
            <span className="text-forest shrink-0">{I({ size: 16 })}</span>
            <span className="sr-only">{l}</span>
            <input value={so[k] || ''} onChange={e => onChange(b => { b.content.social = { ...(b.content.social || {}), [k]: e.target.value } })} placeholder={k === 'google' ? 'Google reviews link' : `${l} link`} className="flex-1 min-w-0 bg-transparent outline-none text-[13px] placeholder:text-mute/70" />
          </label>
        ))}
      </div>
      <p className="text-xs text-mute mt-1.5">Leave a link empty to hide that icon.</p>
    </div>
  )
}

const BTN_HELP = { on: 'Guests can book and request as usual.', off: 'Buttons stay visible but greyed out, with your note. Nothing can be booked.', hidden: 'Buttons are removed. The component shows as information only.' }

function ButtonsPanel({ block, label, onChange }: { block: Block; label: string; onChange: (fn: (b: Block) => void) => void }) {
  const st = block.content.btn || 'on'
  const dflt = BTN_TEXT[block.type]
  return (
    <div className="rounded-xl border border-line p-3 space-y-2.5 bg-cream/50">
      <span className="block text-[12.5px] font-medium text-ink/80">{label}</span>
      {dflt && <Field label="Button text" hint="Leave empty to use the default"><Input value={block.content.btnText || ''} placeholder={dflt} maxLength={24} onChange={e => onChange(b => { b.content.btnText = e.target.value })} /></Field>}
      <Segmented full value={st} onChange={v => onChange(b => { b.content.btn = v })} options={[['on', 'On'], ['off', 'Disabled'], ['hidden', 'Hidden']]} />
      <p className="text-xs text-mute">{BTN_HELP[st]}</p>
      {st === 'off' && <Field label="Note for guests"><Input value={block.content.btnNote || ''} onChange={e => onChange(b => { b.content.btnNote = e.target.value })} placeholder="Bookings are paused for now" /></Field>}
    </div>
  )
}

function PartsPanel({ block, parts, onChange }: { block: Block; parts: [string, string][]; onChange: (fn: (b: Block) => void) => void }) {
  const show = block.content.show || {}
  return (
    <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Show</span>
      <div className="rounded-xl border border-line bg-white divide-y divide-line">
        {parts.map(([k, l]) => (
          <label key={k} className="flex items-center justify-between gap-3 px-3 h-11 text-[13px]">{l}
            <Toggle size="sm" on={show[k] !== false} onChange={v => onChange(b => { b.content.show = { ...(b.content.show || {}), [k]: v } })} label={l} /></label>
        ))}
      </div>
    </div>
  )
}

function ParentPage({ block, page, onChange }: { block: Block; page: Page; onChange: (fn: (b: Block) => void) => void }) {
  const { portal } = useStore()
  const home = portal.pages[0]
  const opts = portal.pages.filter(p => p.id !== home.id && p.id !== page.id)
  return (
    <Field label="Page in between" hint={`Trail: ${block.content.title?.trim() || home.name} › ${opts.find(p => p.id === block.content.parent) ? opts.find(p => p.id === block.content.parent)!.name + ' › ' : ''}${page.name}`}>
      <Select value={block.content.parent || ''} onChange={v => onChange(b => { b.content.parent = v })} options={[['', 'None'], ...opts.map(p => [p.id, p.name] as [string, string])]} />
    </Field>
  )
}

const HEADER_STYLES = ['solid', 'transparent', 'minimal'] as const

export function AboutBox({ type, compact }: { type: Block['type']; compact?: boolean }) {
  const a = ABOUT[type]
  const [open, setOpen] = useState(!compact)
  return (
    <div className="rounded-xl bg-forest-50/70 border border-forest/15 text-[12.5px]">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-3 py-2.5 text-left cursor-pointer text-forest font-semibold"><Info size={14} />About this component<ChevronDown size={14} className={cx('ml-auto transition', open && 'rotate-180')} /></button>
      {open && <div className="px-3 pb-3 -mt-0.5">
        <p className="text-ink/80 leading-relaxed">{a.info}</p>
        {a.flow.length > 1 && <><p className="font-semibold text-ink/80 mt-2.5 mb-1.5">Guest flow</p>
          <ol className="space-y-1">{a.flow.map((f, i) => <li key={i} className="flex gap-2 text-ink/75"><span className="size-[18px] rounded-full bg-white text-forest text-[10.5px] font-bold grid place-items-center shrink-0 border border-forest/20">{i + 1}</span><span className="pt-px">{f}</span></li>)}</ol></>}
      </div>}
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
        <Navigation size={17} className="text-forest" /><span className="flex-1"><b className="text-sm block">Show in bottom navigation</b><span className="text-xs text-mute">Up to 5 pages. Others still open from buttons and links.</span></span>
        <Toggle on={page.inNav} onChange={v => { if (v && navFull(portal, page.id)) { toast(NAV_FULL_MSG); return } edit(p => { p.pages.find(x => x.id === page.id)!.inNav = v }) }} label="Show in navigation" />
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

export function ComponentSettings({ page, blockId, select, goDining, device = 'mobile', setDevice }: { page: Page; blockId: string | null; select: (id: string | null) => void; goDining: () => void; device?: Device; setDevice?: (d: Device) => void }) {
  const { portal, edit } = useStore()
  const [tab, setTab] = useState<Tab>('content')
  const block = findBlock(portal, page, blockId)
  const fresh = !!block && justAdded.has(block.id)
  if (!block) return <PageSettings page={page} select={id => { select(id); setTab('content') }} />
  const def = DEF[block.type], Icon = def.icon
  const change = (fn: (b: Block) => void) => edit(p => { const b = block.id === 'header' ? p.header : block.id === 'footer' ? p.footer : p.pages.find(x => x.id === page.id)?.blocks.find(x => x.id === block.id); if (b) fn(b) })
  const isHeader = block.type === 'header'
  const t = portal.theme
  const synced = isSynced(portal), desk = !synced && device === 'desktop'
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 border-b border-line">
        <div className="flex items-center gap-3">
          <span className="size-9 rounded-xl bg-forest text-white grid place-items-center"><Icon size={17} /></span>
          <div className="flex-1"><h2 className="font-semibold text-ink text-[15px] leading-tight">{def.name}</h2><p className="text-xs text-mute">{def.global ? 'Shared by every page' : ruleLabel(block) || 'Always visible'}</p></div>
          <button aria-label="Close settings" onClick={() => select(null)} className="size-8 grid place-items-center rounded-lg text-mute hover:bg-black/5 cursor-pointer"><X size={17} /></button>
        </div>
        <div className="mt-3.5"><Segmented full value={tab} onChange={setTab} options={[['content', 'Content'], ['style', 'Style'], ['display', 'Visibility']]} /></div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 py-4 space-y-5">
        {tab === 'content' && <>
          <AboutBox key={block.id} type={block.type} compact={!fresh} />
          <div><div className="flex items-center justify-between gap-2 mb-2"><span className="text-[12.5px] font-medium text-ink/80">Layout{!synced && <span className="text-mute font-normal"> · {desk ? 'desktop' : 'phone'}</span>}</span>
              {!synced && setDevice && <Segmented value={device} onChange={setDevice} options={[['mobile', <><Smartphone size={13} /><span className="sr-only">Phone layout</span></>], ['desktop', <><Monitor size={13} /><span className="sr-only">Desktop layout</span></>]]} />}</div>
            {isHeader
              ? <LayoutSelector value={Math.max(0, HEADER_STYLES.indexOf(headerOf(t, desk))) as 0 | 1 | 2} options={def.layouts} onChange={l => edit(p => { if (synced) p.theme.header = HEADER_STYLES[l]; else if (desk) p.theme.headerDesktop = HEADER_STYLES[l]; else p.theme.header = HEADER_STYLES[l] })} preview={l => <MiniPreview portal={portal} block={block} layout={l} pageId={page.id} desktop={desk} />} />
              : <LayoutSelector value={layoutOf(block, desk)} options={def.layouts} onChange={l => change(b => { if (synced) { b.layout = l; delete b.layoutDesktop } else if (desk) b.layoutDesktop = l; else b.layout = l })} preview={l => <MiniPreview portal={portal} block={block} layout={l} pageId={page.id} desktop={desk} />} />}
            {!synced && <p className="text-xs text-mute mt-1.5">Phone: {def.layouts[block.id === 'header' ? Math.max(0, HEADER_STYLES.indexOf(t.header)) : block.layout]?.[0]} · Desktop: {def.layouts[block.id === 'header' ? Math.max(0, HEADER_STYLES.indexOf(headerOf(t, true))) : layoutOf(block, true)]?.[0]}</p>}
            {isHeader && <p className="text-xs text-mute mt-1.5">Same as Header style in Design. {'“'}Over the hero{'”'} applies on pages that open with a full-screen hero.</p>}</div>
          {def.fields.map(f => <FieldInput key={String(f.key) + f.kind} f={f} block={block} onChange={change} />)}
          {block.type === 'breadcrumb' && <ParentPage block={block} page={page} onChange={change} />}
          {isHeader && <HeaderOptions block={block} onChange={change} />}
          {block.type === 'footer' && <SocialEditor block={block} onChange={change} />}
          {def.parts && <PartsPanel block={block} parts={def.parts} onChange={change} />}
          {def.btn && <ButtonsPanel block={block} label={def.btn} onChange={change} />}
          {(block.type === 'buffet' || block.type === 'menu') && <DiningLink which={block.type} goDining={goDining} />}
          {block.type === 'trip' && <TripEditor block={block} onChange={change} />}
          {block.type === 'booking' && <BookingSample />}
          {def.items && <ItemsEditor block={block} def={def} onChange={change} />}
        </>}
        {tab === 'style' && <>
          <ColorField label="Background colour" allowDefault value={block.design.bg} onChange={v => change(b => { b.design.bg = v })} />
          <ColorField label="Text colour (all text)" allowDefault value={block.design.text} onChange={v => change(b => { b.design.text = v })} />
          <ColorField label="Heading colour" allowDefault value={block.design.head || ''} onChange={v => change(b => { b.design.head = v })} />
          <ColorField label="Subtitle and small text colour" allowDefault value={block.design.sub || ''} onChange={v => change(b => { b.design.sub = v })} />
          <p className="text-xs text-mute -mt-2">Text colour changes every line. Heading and subtitle colours override it when set.</p>
          <ColorField label="Icon colour" allowDefault value={block.design.icon || ''} onChange={v => change(b => { b.design.icon = v })} />
          <p className="text-xs text-mute">Leave empty to follow the theme in the Design tab.</p>
        </>}
        {tab === 'display' && <VisibilitySettings block={block} onChange={change} />}
      </div>
    </div>
  )
}
