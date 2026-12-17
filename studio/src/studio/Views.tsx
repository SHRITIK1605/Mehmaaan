import { useState } from 'react'
import { CheckCircle2, AlertTriangle, Rocket, Copy, ExternalLink, Smartphone, ClipboardCheck, Sparkles, IndianRupee, Inbox, ArrowRight, Plus, Check, X, LayoutTemplate, MessageCircle, Globe, Pencil, Building2, Eye, MapPin } from 'lucide-react'
import type { GuestRequest, Portal, Property } from '../types'
import { useStore } from '../store'
import { DEF } from '../data/registry'
import { TEMPLATES, fromTemplate } from '../data/seed'
import { ago, cx, inr, portalLabel } from '../lib'
import { Button, Field, Input, Modal, Segmented, Select, Empty, toast } from '../ui'

/* ---------------- Publish ---------------- */
export function checks(p: Portal) {
  const errors: string[] = [], warnings: string[] = []
  p.pages.forEach(pg => {
    if (!pg.name.trim()) errors.push('A page has no name')
    if (!pg.blocks.length) warnings.push(`“${pg.name}” has no components`)
    pg.blocks.forEach(b => {
      const d = DEF[b.type]
      if (b.content.items?.some(i => !i.title.trim())) errors.push(`${d.name} on “${pg.name}” has an item without a name`)
      if (d.items && b.type !== 'quicknav' && b.content.items && !b.content.items.length) warnings.push(`${d.name} on “${pg.name}” is empty`)
      if (b.content.ctaAction?.startsWith('page:') && !p.pages.some(x => 'page:' + x.id === b.content.ctaAction)) errors.push(`A button on “${pg.name}” links to a deleted page`)
      if (b.content.ctaAction?.startsWith('page:') && p.pages.some(x => x.disabled && 'page:' + x.id === b.content.ctaAction)) errors.push(`A button on “${pg.name}” opens a disabled page, so guests won’t see it`)
    })
  })
  const { buffet, ordering } = p.dining
  if (buffet.enabled && !buffet.sessions.length) warnings.push('Buffet is on but has no sessions')
  buffet.sessions.forEach(s => { if (s.mode === 'paid' && s.priceAdult <= 0) errors.push(`Buffet “${s.name}” is paid but has no price`) })
  if (ordering.enabled && !ordering.categories.some(c => c.items.some(i => i.available))) warnings.push('Food ordering is on but no dish is available')
  const placed = (t: string) => p.pages.some(pg => pg.blocks.some(b => b.type === t))
  if (buffet.enabled && !placed('buffet')) warnings.push('Buffet is on but no page shows the Buffet component')
  if (ordering.enabled && !placed('menu')) warnings.push('Food ordering is on but no page shows the Food menu component')
  return { errors, warnings }
}

export function PublishModal({ onClose, onView }: { onClose: () => void; onView: () => void }) {
  const { portal, set } = useStore()
  const [done, setDone] = useState(false)
  const { errors, warnings } = checks(portal)
  const link = `mehmaaan.in/c/${portal.booking.code}`
  const publish = () => {
    set(s => { const p = s.portals.find(x => x.id === s.currentId)!; p.published = { at: Date.now(), version: (p.published?.version || 0) + 1 }; p.changedSincePublish = false })
    setDone(true)
  }
  if (done) return (
    <Modal title="Your portal is live" onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Back to editor</Button><Button icon={<ExternalLink size={15} />} onClick={() => { onClose(); onView() }}>View as guest</Button></>}>
      <div className="text-center pb-2">
        <span className="size-14 rounded-full bg-forest text-white grid place-items-center mx-auto anim-pop"><CheckCircle2 size={28} /></span>
        <p className="text-sm text-mute mt-3">Version {portal.published?.version} of {portal.name} is published. Every guest opens it from their own check-in link, right after web check-in.</p>
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-cream px-3 h-11 text-left"><Globe size={15} className="text-forest" /><span className="flex-1 text-sm truncate">{link}</span>
          <Button size="sm" variant="ghost" icon={<Copy size={13} />} onClick={async () => { try { await navigator.clipboard.writeText('https://' + link); toast('Sample guest link copied') } catch { toast('Copy blocked by the browser') } }}>Copy</Button></div>
        <p className="text-[11.5px] text-mute mt-2">Sample link for {portal.booking.fullName}. Each booking gets its own.</p>
      </div>
    </Modal>
  )
  return (
    <Modal title={`Publish ${portalLabel(portal)}`} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button icon={<Rocket size={15} />} disabled={errors.length > 0} onClick={publish}>{portal.published ? 'Publish changes' : 'Publish portal'}</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[[portal.pages.length, 'Pages'], [portal.pages.reduce((a, p) => a + p.blocks.length, 0), 'Components'], [portal.pages.filter(p => p.inNav).length, 'In navigation']].map(([n, l]) => <div key={l as string} className="rounded-xl bg-cream py-3"><b className="text-xl block">{n}</b><span className="text-xs text-mute">{l}</span></div>)}
        </div>
        <div className="rounded-xl border border-line p-3.5 text-[13px] flex gap-2.5"><Smartphone size={16} className="text-forest shrink-0 mt-0.5" /><span>Guests reach this portal on the same link as web check-in. After they finish check-in, they’re nudged to explore the stay and book extras.</span></div>
        {errors.length > 0 && <div className="rounded-xl bg-red-50 text-red-800 p-3.5 text-[13px]"><b className="flex items-center gap-1.5 mb-1"><X size={15} />Fix before publishing</b><ul className="list-disc pl-5 space-y-0.5">{errors.map(e => <li key={e}>{e}</li>)}</ul></div>}
        {warnings.length > 0 && <div className="rounded-xl bg-amber-50 text-amber-900 p-3.5 text-[13px]"><b className="flex items-center gap-1.5 mb-1"><AlertTriangle size={15} />Worth a look</b><ul className="list-disc pl-5 space-y-0.5">{warnings.map(e => <li key={e}>{e}</li>)}</ul></div>}
        {!errors.length && !warnings.length && <div className="rounded-xl bg-forest-50 text-forest p-3.5 text-[13px] flex gap-2"><ClipboardCheck size={16} />All checks passed.</div>}
      </div>
    </Modal>
  )
}

/* ---------------- Requests ---------------- */
const KIND_TONE: Record<GuestRequest['kind'], string> = { Experience: 'bg-emerald-50 text-emerald-800', Transport: 'bg-sky-50 text-sky-800', 'Room upgrade': 'bg-violet-50 text-violet-800', Assistance: 'bg-stone-100 text-stone-700', 'Food order': 'bg-amber-50 text-amber-800', Buffet: 'bg-orange-50 text-orange-800', Service: 'bg-teal-50 text-teal-800', Feedback: 'bg-rose-50 text-rose-800', Partner: 'bg-indigo-50 text-indigo-800' }
const STATUS_TXT: Record<GuestRequest['status'], [string, string]> = {
  New: ['New', 'text-amber-700'], Quoted: ['Fare sent, waiting for guest', 'text-amber-700'], Confirmed: ['Confirmed', 'text-forest'],
  Completed: ['Done', 'text-ink'], Declined: ['Declined', 'text-mute'], Cancelled: ['Cancelled by guest', 'text-mute'],
}
export const earned = (r: GuestRequest) => r.status === 'Confirmed' || r.status === 'Completed'
const isClosed = (r: GuestRequest) => r.status === 'Completed' || r.status === 'Declined' || r.status === 'Cancelled'
const CONFIRM_TIPS: Partial<Record<GuestRequest['kind'], string[]>> = {
  Transport: ['Driver will call 15 minutes before pickup', 'Car number shared on WhatsApp'],
  'Food order': ['Being prepared, about 25 minutes', 'On its way to your room'],
  Experience: ['Meet at reception 10 minutes early', 'Booked, see you there'],
  Partner: ['Table booked, offer applied', 'Tickets booked, pay at the venue'],
  Assistance: ['On the way, about 10 minutes'],
}
const DECLINE_TIPS = ['Fully booked at that time', 'Not available today', 'Please call reception to rearrange']

/** Host replies to a request: confirm (with details for the guest) or decline (with a reason). */
function RespondModal({ r, mode, onClose }: { r: GuestRequest; mode: 'Confirmed' | 'Declined'; onClose: () => void }) {
  const { set } = useStore()
  const [note, setNote] = useState('')
  const tips = mode === 'Confirmed' ? CONFIRM_TIPS[r.kind] || ['Confirmed, see you soon'] : DECLINE_TIPS
  const save = () => {
    set(s => { const x = s.requests.find(y => y.id === r.id); if (!x) return; x.status = mode; x.note = note.trim() || undefined; (x.log ||= []).push([Date.now(), mode === 'Confirmed' ? 'Confirmed by the hotel' : 'Declined by the hotel']) })
    toast(mode === 'Confirmed' ? 'Confirmed. The guest sees it in My requests and on WhatsApp (prototype)' : 'Declined. The guest sees your reason'); onClose()
  }
  return (
    <Modal title={mode === 'Confirmed' ? `Confirm · ${r.title}` : `Decline · ${r.title}`} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={mode === 'Declined' ? 'danger' : 'primary'} onClick={save}>{mode === 'Confirmed' ? 'Confirm' : 'Decline'}</Button></>}>
      <p className="text-sm text-mute">{r.guest} · Room {r.room} · {r.detail}</p>
      <Field label={mode === 'Confirmed' ? 'Message to the guest (optional)' : 'Reason for the guest'}><textarea value={note} onChange={e => setNote(e.target.value)} rows={3} className="w-full rounded-[10px] border border-line px-3 py-2 text-sm outline-none focus:border-forest" placeholder={mode === 'Confirmed' ? 'Timing, meeting point, driver details…' : 'Why it can’t happen, and what you can offer instead'} /></Field>
      <div className="flex flex-wrap gap-1.5 mt-2">{tips.map(t => <button key={t} type="button" onClick={() => setNote(t)} className="h-7 px-2.5 rounded-full border border-line text-[12px] hover:border-forest cursor-pointer">{t}</button>)}</div>
    </Modal>
  )
}

/** One request in full: what was asked, money, timeline and the next step. */
function RequestDetail({ r, onClose, act }: { r: GuestRequest; onClose: () => void; act: React.ReactNode }) {
  return (
    <Modal title={r.title} onClose={onClose} footer={<div className="flex items-center gap-2 w-full justify-end">{act}</div>}>
      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-2 flex-wrap"><span className={cx('text-[11.5px] font-semibold px-2 h-6 inline-flex items-center rounded-full', KIND_TONE[r.kind])}>{r.kind}</span><span className={cx('text-[12.5px] font-medium', STATUS_TXT[r.status][1])}>{STATUS_TXT[r.status][0]}</span>{r.paid && <span className="text-[11.5px] font-semibold px-2 h-6 inline-flex items-center rounded-full bg-forest-50 text-forest">Paid · {r.method}</span>}{!r.paid && r.method === 'checkout' && <span className="text-[11.5px] font-semibold px-2 h-6 inline-flex items-center rounded-full bg-stone-100 text-stone-700">On room bill</span>}</div>
        <div className="grid grid-cols-2 gap-2">
          {[['Guest', r.guest], ['Room', r.property ? `${r.room} · ${r.property}` : r.room], ['Asked', ago(r.at)], ['Amount', r.amount ? inr(r.amount) : r.quote ? 'Fare to send' : 'Free']].map(([k, v]) => <div key={k} className="rounded-xl bg-cream px-3 py-2"><span className="text-[11.5px] text-mute block">{k}</span><b className="text-[13.5px]">{v}</b></div>)}
        </div>
        <div><span className="text-[12px] text-mute">Details</span><p className="mt-0.5">{r.detail}</p></div>
        {r.route && <a href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(r.route[0])}&destination=${encodeURIComponent(r.route[1])}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest hover:underline"><MapPin size={14} />View the route on Google Maps</a>}
        {r.ref && <div className="rounded-xl border border-forest/20 bg-forest-50/60 px-3 py-2.5"><span className="text-[12px] text-mute block">Partner referral</span><p className="text-[13px] mt-0.5">Code <b className="font-mono tracking-wide">{r.ref}</b> tells the partner you sent this guest.{r.commission ? <> Your commission: <b>{r.commission}%</b>{r.amount ? <> ≈ <b>{inr(Math.round(r.amount * r.commission / 100))}</b></> : ' of the bill'}.</> : ''}</p></div>}
        {r.note && <div><span className="text-[12px] text-mute">Your message to the guest</span><p className="mt-0.5">{r.note}</p></div>}
        {r.log && r.log.length > 0 && <div><span className="text-[12px] text-mute">Timeline</span><ol className="mt-1.5 space-y-1.5 border-l-2 border-line pl-3">{r.log.map(([t, x], k) => <li key={k} className="text-[13px]"><span className="text-mute">{ago(t)} · </span>{x}</li>)}</ol></div>}
      </div>
    </Modal>
  )
}

export function RequestsView() {
  const { state, portal, set } = useStore()
  const [f, setF] = useState<'all' | 'New' | 'open' | 'closed'>('all')
  const [respond, setRespond] = useState<{ r: GuestRequest; mode: 'Confirmed' | 'Declined' } | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const all = state.requests.filter(r => r.portalId === portal.id)
  const list = all.filter(r => f === 'all' || (f === 'New' ? r.status === 'New' : f === 'open' ? (r.status === 'Quoted' || r.status === 'Confirmed') : isClosed(r)))
  const revenue = all.filter(earned).reduce((a, r) => a + r.amount, 0)
  const collected = all.filter(r => earned(r) && r.paid).reduce((a, r) => a + r.amount, 0)
  const pending = all.filter(r => r.status === 'New')
  const [fare, setFare] = useState<Record<string, string>>({})
  const change = (id: string, fn: (r: GuestRequest) => void) => set(s => { const r = s.requests.find(x => x.id === id); if (r) fn(r) })
  const sendFare = (id: string) => { const v = Math.round(+(fare[id] || 0)); if (!v) { toast('Enter the fare first'); return } change(id, r => { r.status = 'Quoted'; r.amount = v; (r.log ||= []).push([Date.now(), `Fare sent: ${inr(v)}`]) }); toast('Fare sent. The guest accepts it in My requests') }
  const done = (r: GuestRequest) => { change(r.id, x => { x.status = 'Completed'; (x.log ||= []).push([Date.now(), r.kind === 'Feedback' ? 'Read by the team' : 'Marked done']) }); toast(r.kind === 'Feedback' ? 'Marked as read' : 'Closed as done') }
  const markPaid = (r: GuestRequest) => { change(r.id, x => { x.paid = true; x.method = x.method && x.method !== 'checkout' ? x.method : 'Cash'; (x.log ||= []).push([Date.now(), `Payment received at the desk`]) }); toast('Marked as paid') }
  const actions = (r: GuestRequest) => {
    if (r.status === 'New' && r.quote) return <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}><Input aria-label="Fare in rupees" type="number" min={0} placeholder="Fare ₹" className="h-8 w-[84px]" value={fare[r.id] || ''} onChange={e => setFare(f => ({ ...f, [r.id]: e.target.value }))} onKeyDown={e => e.key === 'Enter' && sendFare(r.id)} /><Button size="sm" onClick={() => sendFare(r.id)}>Send fare</Button></div>
    if (r.status === 'New' && r.kind === 'Feedback') return <Button size="sm" variant="ghost" icon={<Check size={14} />} onClick={() => done(r)}>Mark read</Button>
    if (r.status === 'New') return <><Button size="sm" variant="ghost" onClick={() => setRespond({ r, mode: 'Declined' })}>Decline</Button><Button size="sm" icon={<Check size={14} />} onClick={() => setRespond({ r, mode: 'Confirmed' })}>Confirm</Button></>
    if (r.status === 'Confirmed') return <Button size="sm" variant="soft" icon={<CheckCircle2 size={14} />} onClick={() => done(r)}>Mark done</Button>
    if (r.status === 'Completed' && r.amount > 0 && !r.paid) return <Button size="sm" variant="ghost" icon={<IndianRupee size={13} />} onClick={() => markPaid(r)}>Mark paid</Button>
    return <span className={cx('text-[12px] font-medium', STATUS_TXT[r.status][1])}>{r.status === 'Completed' && r.paid ? `Done · paid` : STATUS_TXT[r.status][0]}</span>
  }
  const cur = all.find(r => r.id === openId)
  return (
    <div className="h-full overflow-y-auto scroll-thin p-6 xl:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-3 gap-3">
          {[[IndianRupee, inr(revenue), `Upsell revenue confirmed · ${inr(collected)} collected`], [Inbox, String(pending.length), 'Waiting for you'], [Sparkles, String(all.filter(r => isClosed(r)).length), 'Closed requests']].map(([I, v, l]) => { const Ic = I as typeof Inbox; return (
            <div key={l as string} className="rounded-2xl bg-white border border-line p-4"><Ic size={18} className="text-forest" /><b className="text-[26px] font-semibold block mt-2 tracking-tight">{v as string}</b><span className="text-[13px] text-mute">{l as string}</span></div>) })}
        </div>
        <div className="flex items-center justify-between mt-6 mb-3">
          <Segmented value={f} onChange={setF} options={[['all', 'All'], ['New', `New${pending.length ? ' · ' + pending.length : ''}`], ['open', 'In progress'], ['closed', 'Closed']]} />
          <span className="text-xs text-mute">Book something in Preview: it lands here. Click a row for the full request.</span>
        </div>
        <div className="rounded-2xl bg-white border border-line overflow-hidden">
          {!list.length && <Empty icon={<Inbox size={22} />} title="No requests here" text="When guests book experiences, transfers, upgrades, partners or food, they show up in this list." />}
          {list.map(r => (
            <div key={r.id} onClick={() => setOpenId(r.id)} className={cx('flex items-center gap-4 px-4 py-3 border-b border-line last:border-0 cursor-pointer hover:bg-cream/60', isClosed(r) && 'opacity-75')}>
              <span className="size-9 rounded-full bg-forest-50 text-forest grid place-items-center text-[12px] font-semibold shrink-0">{r.guest.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
              <div className="w-36 shrink-0"><b className="text-[13.5px] block truncate">{r.guest}</b><span className="text-[12px] text-mute block truncate">{r.property ? r.property + ' · ' : ''}Room {r.room} · {ago(r.at)}</span></div>
              <span className={cx('text-[11.5px] font-semibold px-2 h-6 inline-flex items-center rounded-full shrink-0', KIND_TONE[r.kind])}>{r.kind}</span>
              <div className="flex-1 min-w-0"><b className="text-[13.5px] font-medium block truncate">{r.title}</b><span className="text-[12px] text-mute block truncate">{r.detail}</span></div>
              <b className="text-[14px] w-24 text-right">{r.amount ? <>{inr(r.amount)}{r.paid && <span className="block text-[11px] font-medium text-forest">Paid</span>}</> : r.quote ? <span className="text-[12px] font-medium text-mute">Quote</span> : '—'}</b>
              <div className="w-[210px] flex justify-end gap-1.5" onClick={e => e.stopPropagation()}>{actions(r)}</div>
            </div>
          ))}
        </div>
      </div>
      {cur && <RequestDetail r={cur} onClose={() => setOpenId(null)} act={actions(cur)} />}
      {respond && <RespondModal r={respond.r} mode={respond.mode} onClose={() => setRespond(null)} />}
    </div>
  )
}

/* ---------------- Dashboard ---------------- */
export function Dashboard({ openBuilder, openPreview }: { openBuilder: () => void; openPreview: () => void }) {
  const { state, set, reset } = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const brand = state.brand || 'Your brand'
  const props = state.properties || []
  const [tpl, setTpl] = useState<string | null>(null)
  const [label, setLabel] = useState(''), [assign, setAssign] = useState<string[]>([]), [err, setErr] = useState('')
  const [renaming, setRenaming] = useState<string | null>(null)
  const reqs = state.requests
  const revenue = reqs.filter(earned).reduce((a, r) => a + r.amount, 0)
  const pick = (id: string) => { const t = TEMPLATES.find(x => x.id === id); setTpl(id); setLabel(`${brand} · ${t?.name || 'Portal'}`); setAssign([]); setErr('') }
  const create = () => {
    if (!label.trim()) return setErr('Give the portal a name')
    const first = props.find(p => assign.includes(p.id)) || props[0]
    const p = fromTemplate(tpl!, first?.name || brand, first?.location || '')
    p.label = label.trim(); if (first) p.phone = first.phone
    set(s => { s.portals.push(p); s.currentId = p.id; s.properties?.forEach(x => { if (assign.includes(x.id)) x.portalId = p.id }) })
    setTpl(null); toast('Portal created from template'); openBuilder()
  }
  // Preview a portal as one of its properties: name, location and phone fill in everywhere.
  const previewAs = (pid: string, prop?: Property) => set(s => { s.currentId = pid; const p = s.portals.find(x => x.id === pid); if (p && prop) { p.name = prop.name; p.location = prop.location; p.phone = prop.phone } })
  const status = (p: Portal) => !p.published ? ['Draft', 'bg-stone-100 text-stone-700'] : p.changedSincePublish ? [`Live v${p.published.version} · unpublished edits`, 'bg-amber-50 text-amber-800'] : [`Live v${p.published.version}`, 'bg-forest-50 text-forest']
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 xl:p-10">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[[IndianRupee, inr(revenue), 'Upsell revenue confirmed'], [Inbox, String(reqs.filter(r => r.status === 'New').length), 'Requests waiting'], [MessageCircle, String(reqs.filter(r => r.kind === 'Feedback').length), 'Feedback received']].map(([I, v, l]) => { const Ic = I as typeof Inbox; return (
            <div key={l as string} className="rounded-2xl bg-white border border-line p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 min-w-0"><span className="size-8 sm:size-10 rounded-xl bg-forest-50 text-forest grid place-items-center shrink-0"><Ic size={17} /></span><div className="min-w-0"><b className="text-[17px] sm:text-[20px] font-semibold block leading-tight truncate">{v as string}</b><span className="text-[11.5px] sm:text-[12.5px] text-mute leading-tight block">{l as string}</span></div></div>) })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between mt-7 sm:mt-9 mb-3 gap-1 sm:gap-3"><h2 className="text-[17px] font-semibold shrink-0">{brand} guest portals</h2><span className="text-[12.5px] text-mute">One portal can serve many properties. Each guest sees their own property’s name and details.</span></div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {state.portals.map(p => { const [s, tone] = status(p); const hero = p.pages[0]?.blocks.find(b => b.type === 'hero'); const mine = props.filter(x => x.portalId === p.id); return (
            <div key={p.id} className="rounded-2xl bg-white border border-line overflow-hidden flex flex-col">
              <div className="h-32 relative" style={{ background: p.theme.brand }}>
                {hero?.content.image && <img src={hero.content.image} alt="" className="absolute inset-0 size-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                <span className="absolute top-3 right-3 text-[11px] font-medium px-2 h-5 inline-flex items-center rounded-full bg-white/90 text-ink">{TEMPLATES.find(t => t.id === p.template)?.name || 'Custom'} template</span>
                {renaming === p.id
                  ? <input autoFocus defaultValue={portalLabel(p)} aria-label="Portal name" onBlur={e => { const v = e.target.value.trim(); if (v) set(x => { x.portals.find(y => y.id === p.id)!.label = v }); setRenaming(null) }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenaming(null) }} className="absolute bottom-2.5 left-3 right-3 h-9 px-2.5 rounded-lg bg-white text-ink font-semibold outline-none" />
                  : <button onClick={() => setRenaming(p.id)} title="Rename portal" className="absolute bottom-3 left-4 right-4 text-left text-white font-semibold text-lg drop-shadow inline-flex items-center gap-2 cursor-text">{portalLabel(p)}<Pencil size={14} className="opacity-80" /></button>}
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[12.5px] text-mute"><span className="flex-1">{p.pages.length} pages · {mine.length} propert{mine.length === 1 ? 'y' : 'ies'}</span><span className={cx('px-2 h-5 inline-flex items-center rounded-full font-medium text-[11px]', tone)}>{s}</span></div>
                <div className="flex flex-wrap gap-1.5">{mine.length ? mine.map(x => <span key={x.id} className="h-6 px-2 rounded-full bg-cream text-[11.5px] inline-flex items-center gap-1"><Building2 size={11} className="text-forest" />{x.name}</span>) : <span className="text-[12px] text-amber-700">No property uses this portal yet</span>}</div>
                <div className="flex gap-2 mt-auto">
                  <Button className="flex-1" onClick={() => { previewAs(p.id, mine.find(x => x.name === p.name) || mine[0]); openBuilder() }}>Open builder</Button>
                  <Button variant="ghost" onClick={() => { previewAs(p.id, mine.find(x => x.name === p.name) || mine[0]); openPreview() }}>Preview</Button>
                </div>
              </div>
            </div>) })}
        </div>

        <h2 className="text-[17px] font-semibold mt-9 mb-1">Properties</h2>
        <p className="text-sm text-mute mb-3">Choose which portal each property uses. Guests see the property’s own name, location and phone.</p>
        <div className="rounded-2xl bg-white border border-line divide-y divide-line">
          {props.map(x => (
            <div key={x.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="size-9 rounded-xl bg-forest-50 text-forest grid place-items-center shrink-0"><Building2 size={16} /></span>
              <div className="flex-1 min-w-[160px]"><b className="text-[14px] block">{x.name}</b><span className="text-[12px] text-mute">{x.location} · {x.phone}</span></div>
              <div className="w-full sm:w-56 order-last sm:order-none"><Select value={x.portalId} onChange={v => { set(s => { const y = s.properties?.find(z => z.id === x.id); if (y) y.portalId = v }); toast(`${x.name} now uses ${portalLabel(state.portals.find(p => p.id === v)!)}`) }} options={state.portals.map(p => [p.id, portalLabel(p)])} /></div>
              <Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={() => { previewAs(x.portalId, x); openPreview() }}>Preview</Button>
            </div>
          ))}
        </div>

        <h2 className="text-[17px] font-semibold mt-9 mb-1">Start from a template</h2>
        <p className="text-sm text-mute mb-3">Pre-built pages and sample content you can change. Give different properties different templates.</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {TEMPLATES.map(t => (
            <button key={t.id} onClick={() => pick(t.id)} className="group rounded-2xl bg-white border border-line overflow-hidden text-left hover:border-sage hover:shadow-md transition cursor-pointer">
              <div className="h-32 bg-sage/40 relative overflow-hidden"><img src={t.image} alt="" className="absolute inset-0 size-full object-cover group-hover:scale-[1.03] transition" onError={e => (e.currentTarget.style.display = 'none')} /><LayoutTemplate size={22} className="absolute left-4 top-4 text-white/90" /></div>
              <div className="p-4"><div className="flex items-center"><b className="flex-1">{t.name}</b><span className="text-xs text-mute">{t.pages} pages</span></div><p className="text-[13px] text-mute mt-1">{t.desc}</p><span className="text-[13px] font-medium text-forest inline-flex items-center gap-1 mt-3">Use template<ArrowRight size={14} /></span></div>
            </button>
          ))}
        </div>
        <div className="mt-10 mb-2 text-center"><button onClick={() => setConfirmReset(true)} className="text-[12.5px] text-mute hover:text-ink underline underline-offset-2 cursor-pointer">Reset sample data</button></div>
      </div>
      {confirmReset && <Modal title="Reset sample data?" onClose={() => setConfirmReset(false)} footer={<><Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button><Button variant="danger" onClick={() => { reset(); setConfirmReset(false) }}>Reset</Button></>}><p className="text-sm text-mute">Every portal, page and request goes back to the Palm Stays sample. Changes you made in this browser are lost.</p></Modal>}
      {tpl && (
        <Modal title={`New portal · ${TEMPLATES.find(t => t.id === tpl)?.name} template`} onClose={() => setTpl(null)} footer={<><Button variant="ghost" onClick={() => setTpl(null)}>Cancel</Button><Button onClick={create}>Create portal</Button></>}>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">{TEMPLATES.map(t => <button key={t.id} onClick={() => pick(t.id)} className={cx('rounded-xl border p-2.5 text-left text-[13px] cursor-pointer', tpl === t.id ? 'border-forest ring-1 ring-forest bg-forest-50' : 'border-line')}><b className="block">{t.name}</b><span className="text-[11.5px] text-mute">{t.pages} pages</span></button>)}</div>
            <Field label="Portal name" hint={`Named around your brand, not a property. Guests see their property’s name inside.`} error={err}><Input autoFocus value={label} onChange={e => { setLabel(e.target.value); setErr('') }} /></Field>
            {props.length > 0 && <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Use it for</span>
              <div className="rounded-xl border border-line divide-y divide-line">{props.map(x => <label key={x.id} className="flex items-center gap-3 px-3 h-11 text-sm cursor-pointer"><input type="checkbox" className="size-4 accent-forest" checked={assign.includes(x.id)} onChange={e => setAssign(a => e.target.checked ? [...a, x.id] : a.filter(y => y !== x.id))} /><span className="flex-1">{x.name}</span><span className="text-[12px] text-mute">now: {portalLabel(state.portals.find(p => p.id === x.portalId) || state.portals[0])}</span></label>)}</div>
              <p className="text-xs text-mute mt-1.5">You can change this any time under Properties.</p></div>}
          </div>
        </Modal>
      )}
    </div>
  )
}
