import { useState } from 'react'
import { CheckCircle2, AlertTriangle, Rocket, Copy, ExternalLink, Smartphone, ClipboardCheck, Sparkles, IndianRupee, Inbox, ArrowRight, Plus, Check, X, LayoutTemplate, MessageCircle, Globe } from 'lucide-react'
import type { GuestRequest, Portal } from '../types'
import { useStore } from '../store'
import { DEF } from '../data/registry'
import { TEMPLATES, fromTemplate } from '../data/seed'
import { ago, cx, inr } from '../lib'
import { Button, Field, Input, Modal, Segmented, Empty, toast } from '../ui'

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
    <Modal title={`Publish ${portal.name}`} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button icon={<Rocket size={15} />} disabled={errors.length > 0} onClick={publish}>{portal.published ? 'Publish changes' : 'Publish portal'}</Button></>}>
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
const KIND_TONE: Record<GuestRequest['kind'], string> = { Experience: 'bg-emerald-50 text-emerald-800', Transport: 'bg-sky-50 text-sky-800', 'Room upgrade': 'bg-violet-50 text-violet-800', Assistance: 'bg-stone-100 text-stone-700', 'Food order': 'bg-amber-50 text-amber-800', Buffet: 'bg-orange-50 text-orange-800', Service: 'bg-teal-50 text-teal-800', Feedback: 'bg-rose-50 text-rose-800' }

export function RequestsView() {
  const { state, portal, set } = useStore()
  const [f, setF] = useState<'all' | GuestRequest['status']>('all')
  const all = state.requests.filter(r => r.portalId === portal.id)
  const list = all.filter(r => f === 'all' || r.status === f)
  const revenue = all.filter(r => r.status === 'Confirmed').reduce((a, r) => a + r.amount, 0)
  const pending = all.filter(r => r.status === 'New')
  const [fare, setFare] = useState<Record<string, string>>({})
  const sendFare = (id: string) => { const v = Math.round(+(fare[id] || 0)); if (!v) { toast('Enter the fare first'); return } set(s => { const r = s.requests.find(x => x.id === id); if (r) { r.status = 'Quoted'; r.amount = v } }); toast('Fare sent. The guest accepts it in My requests') }
  const upd = (id: string, st: GuestRequest['status']) => { set(s => { const r = s.requests.find(x => x.id === id); if (r) r.status = st }); toast(st === 'Confirmed' ? 'Confirmed. The guest is notified on WhatsApp (prototype)' : 'Declined') }
  return (
    <div className="h-full overflow-y-auto scroll-thin p-6 xl:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-[22px] font-semibold tracking-tight">Guest requests</h1>
        <p className="text-sm text-mute mt-1">Bookings, orders and requests guests made from the {portal.name} portal.</p>
        <div className="grid grid-cols-3 gap-3 mt-5">
          {[[IndianRupee, inr(revenue), 'Upsell revenue confirmed'], [Inbox, String(pending.length), 'Waiting for you'], [Sparkles, String(all.filter(r => r.kind !== 'Feedback' && r.kind !== 'Assistance').length), 'Paid requests']].map(([I, v, l]) => { const Ic = I as typeof Inbox; return (
            <div key={l as string} className="rounded-2xl bg-white border border-line p-4"><Ic size={18} className="text-forest" /><b className="text-[26px] font-semibold block mt-2 tracking-tight">{v as string}</b><span className="text-[13px] text-mute">{l as string}</span></div>) })}
        </div>
        <div className="flex items-center justify-between mt-6 mb-3">
          <Segmented value={f} onChange={setF} options={[['all', 'All'], ['New', `New${pending.length ? ' · ' + pending.length : ''}`], ['Quoted', 'Fare sent'], ['Confirmed', 'Confirmed'], ['Declined', 'Declined']]} />
          <span className="text-xs text-mute">Try booking something in Preview. It appears here.</span>
        </div>
        <div className="rounded-2xl bg-white border border-line overflow-hidden">
          {!list.length && <Empty icon={<Inbox size={22} />} title="No requests here" text="When guests book experiences, transfers, upgrades or food, they show up in this list." />}
          {list.map(r => (
            <div key={r.id} className="flex items-center gap-4 px-4 py-3 border-b border-line last:border-0">
              <span className="size-9 rounded-full bg-forest-50 text-forest grid place-items-center text-[12px] font-semibold shrink-0">{r.guest.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
              <div className="w-36 shrink-0"><b className="text-[13.5px] block truncate">{r.guest}</b><span className="text-[12px] text-mute">Room {r.room} · {ago(r.at)}</span></div>
              <span className={cx('text-[11.5px] font-semibold px-2 h-6 inline-flex items-center rounded-full shrink-0', KIND_TONE[r.kind])}>{r.kind}</span>
              <div className="flex-1 min-w-0"><b className="text-[13.5px] font-medium block truncate">{r.title}</b><span className="text-[12px] text-mute block truncate">{r.detail}</span></div>
              <b className="text-[14px] w-20 text-right">{r.amount ? inr(r.amount) : r.quote ? <span className="text-[12px] font-medium text-mute">Quote</span> : '—'}</b>
              <div className="w-[200px] flex justify-end gap-1.5">
                {r.status === 'New' && r.quote ? <div className="flex items-center gap-1.5"><Input aria-label="Fare in rupees" type="number" min={0} placeholder="Fare ₹" className="h-8 w-[84px]" value={fare[r.id] || ''} onChange={e => setFare(f => ({ ...f, [r.id]: e.target.value }))} onKeyDown={e => e.key === 'Enter' && sendFare(r.id)} /><Button size="sm" onClick={() => sendFare(r.id)}>Send fare</Button></div>
                  : r.status === 'New' ? <><Button size="sm" variant="ghost" onClick={() => upd(r.id, 'Declined')}>Decline</Button><Button size="sm" icon={<Check size={14} />} onClick={() => upd(r.id, 'Confirmed')}>Confirm</Button></>
                  : <span className={cx('text-[12px] font-medium', r.status === 'Confirmed' ? 'text-forest' : r.status === 'Quoted' ? 'text-amber-700' : 'text-mute')}>{r.status === 'Quoted' ? 'Fare sent, waiting for guest' : r.status}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Dashboard ---------------- */
export function Dashboard({ openBuilder, openPreview }: { openBuilder: () => void; openPreview: () => void }) {
  const { state, set } = useStore()
  const [tpl, setTpl] = useState<string | null>(null)
  const [name, setName] = useState(''), [loc, setLoc] = useState(''), [err, setErr] = useState('')
  const reqs = state.requests
  const revenue = reqs.filter(r => r.status === 'Confirmed').reduce((a, r) => a + r.amount, 0)
  const create = () => {
    if (!name.trim()) return setErr('Add the property name')
    const p = fromTemplate(tpl!, name.trim(), loc.trim())
    set(s => { s.portals.push(p); s.currentId = p.id })
    setTpl(null); setName(''); setLoc(''); toast('Portal created from template'); openBuilder()
  }
  const status = (p: Portal) => !p.published ? ['Draft', 'bg-stone-100 text-stone-700'] : p.changedSincePublish ? [`Live v${p.published.version} · unpublished edits`, 'bg-amber-50 text-amber-800'] : [`Live v${p.published.version}`, 'bg-forest-50 text-forest']
  return (
    <div className="h-full overflow-y-auto scroll-thin">
      <div className="max-w-6xl mx-auto p-6 xl:p-10">
        <div className="rounded-3xl bg-forest text-white p-8 xl:p-10 relative overflow-hidden">
          <svg viewBox="0 0 400 200" className="absolute right-0 top-0 h-full opacity-[.12]" aria-hidden="true"><path d="M120 200V90c0-44 36-80 80-80s80 36 80 80v110M165 200v-70a35 35 0 0 1 70 0v70" fill="none" stroke="#fff" strokeWidth="3" /></svg>
          <p className="text-[12.5px] font-medium text-white/70">Mehmaaan Studio</p>
          <h1 className="text-[30px] xl:text-[36px] font-semibold tracking-tight mt-1 max-w-xl leading-tight">Turn every check-in into a stay guests explore</h1>
          <p className="text-white/75 mt-2 max-w-xl text-[15px]">Build a branded guest portal once. Guests land on it right after web check-in, on the same link, and book upgrades, food, experiences and transfers.</p>
          <ol className="mt-6 grid grid-cols-4 gap-2 max-w-3xl">
            {[['Booking added', 'You enter the guest’s phone'], ['Web check-in', 'Guest uploads ID on the link'], ['Explore the stay', 'Same link opens your portal'], ['Upsell', 'Requests land in Studio']].map(([t, d], i) => (
              <li key={t} className="rounded-xl bg-white/10 p-3"><span className="text-[11px] text-white/60">Step {i + 1}</span><b className="block text-[13.5px] mt-0.5">{t}</b><span className="text-[12px] text-white/70">{d}</span></li>
            ))}
          </ol>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-6">
          {[[IndianRupee, inr(revenue), 'Upsell revenue confirmed'], [Inbox, String(reqs.filter(r => r.status === 'New').length), 'Requests waiting'], [MessageCircle, String(reqs.filter(r => r.kind === 'Feedback').length), 'Feedback received']].map(([I, v, l]) => { const Ic = I as typeof Inbox; return (
            <div key={l as string} className="rounded-2xl bg-white border border-line p-4 flex items-center gap-3"><span className="size-10 rounded-xl bg-forest-50 text-forest grid place-items-center"><Ic size={18} /></span><div><b className="text-[20px] font-semibold block leading-tight">{v as string}</b><span className="text-[12.5px] text-mute">{l as string}</span></div></div>) })}
        </div>

        <h2 className="text-[17px] font-semibold mt-9 mb-3">Your guest portals</h2>
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          {state.portals.map(p => { const [s, tone] = status(p); const hero = p.pages[0]?.blocks.find(b => b.type === 'hero'); return (
            <div key={p.id} className="rounded-2xl bg-white border border-line overflow-hidden flex flex-col">
              <div className="h-36 relative" style={{ background: p.theme.brand }}>
                {hero?.content.image && <img src={hero.content.image} alt="" className="absolute inset-0 size-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <span className="absolute bottom-3 left-4 text-white font-semibold text-lg drop-shadow" style={{ fontFamily: p.theme.font === 'classic' ? 'Playfair Display, serif' : undefined }}>{p.name}</span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[12.5px] text-mute"><span className="flex-1">{p.location || 'No location'} · {p.pages.length} pages</span><span className={cx('px-2 h-5 inline-flex items-center rounded-full font-medium text-[11px]', tone)}>{s}</span></div>
                <div className="flex gap-2 mt-auto">
                  <Button className="flex-1" onClick={() => { set(x => { x.currentId = p.id }); openBuilder() }}>Open builder</Button>
                  <Button variant="ghost" onClick={() => { set(x => { x.currentId = p.id }); openPreview() }}>Preview</Button>
                </div>
              </div>
            </div>) })}
          <button onClick={() => setTpl('resort')} className="rounded-2xl border-2 border-dashed border-line hover:border-sage grid place-items-center min-h-[240px] text-mute hover:text-forest cursor-pointer"><span className="text-center"><Plus size={22} className="mx-auto" /><b className="block text-sm mt-1.5">New portal</b><span className="text-xs">Start from a template</span></span></button>
        </div>

        <h2 className="text-[17px] font-semibold mt-9 mb-1">Start from a template</h2>
        <p className="text-sm text-mute mb-3">Pre-built pages and sample content you can change.</p>
        <div className="grid grid-cols-3 gap-4">
          {TEMPLATES.map(t => (
            <button key={t.id} onClick={() => setTpl(t.id)} className="group rounded-2xl bg-white border border-line overflow-hidden text-left hover:border-sage hover:shadow-md transition cursor-pointer">
              <div className="h-32 bg-sage/40 relative overflow-hidden"><img src={t.image} alt="" className="absolute inset-0 size-full object-cover group-hover:scale-[1.03] transition" onError={e => (e.currentTarget.style.display = 'none')} /><LayoutTemplate size={22} className="absolute left-4 top-4 text-white/90" /></div>
              <div className="p-4"><div className="flex items-center"><b className="flex-1">{t.name}</b><span className="text-xs text-mute">{t.pages} pages</span></div><p className="text-[13px] text-mute mt-1">{t.desc}</p><span className="text-[13px] font-medium text-forest inline-flex items-center gap-1 mt-3">Use template<ArrowRight size={14} /></span></div>
            </button>
          ))}
        </div>
      </div>
      {tpl && (
        <Modal title={`New portal · ${TEMPLATES.find(t => t.id === tpl)?.name}`} onClose={() => setTpl(null)} footer={<><Button variant="ghost" onClick={() => setTpl(null)}>Cancel</Button><Button onClick={create}>Create portal</Button></>}>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">{TEMPLATES.map(t => <button key={t.id} onClick={() => setTpl(t.id)} className={cx('rounded-xl border p-2.5 text-left text-[13px] cursor-pointer', tpl === t.id ? 'border-forest ring-1 ring-forest bg-forest-50' : 'border-line')}><b className="block">{t.name}</b><span className="text-[11.5px] text-mute">{t.pages} pages</span></button>)}</div>
            <Field label="Property name" error={err}><Input autoFocus value={name} onChange={e => { setName(e.target.value); setErr('') }} placeholder="e.g. Misty Woods Homestay" /></Field>
            <Field label="Location"><Input value={loc} onChange={e => setLoc(e.target.value)} placeholder="e.g. Coorg, Karnataka" /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}
