import { useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Soup, UtensilsCrossed, Plus, Pencil, Trash2, Copy, Clock, MapPin, GripVertical, Settings2, ImagePlus, Users, Check, X, Info } from 'lucide-react'
import type { BuffetSession, FoodItem, Meal, MenuCategory, Plan } from '../types'
import { useStore } from '../store'
import { cx, inr, uid, un, clone, readImage } from '../lib'
import { Button, Field, IconBtn, ImageField, Input, Modal, Segmented, Select, Textarea, Toggle, Empty, toast } from '../ui'
import { dayText, hours } from '../guest/dining'
import { DeviceFrame } from './BuilderCanvas'
import { GuestShell } from '../guest/GuestShell'
import { BlockView } from '../guest/sections'
import { makeBlock } from '../data/seed'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const PLANS: Plan[] = ['Room only', 'Bed & breakfast', 'Half board', 'Full board']
const MEALS: Meal[] = ['Breakfast', 'Lunch', 'Hi-tea', 'Dinner']

/* ---------------- Buffet ---------------- */
function SessionModal({ initial, onSave, onClose }: { initial: BuffetSession; onSave: (s: BuffetSession) => void; onClose: () => void }) {
  const [s, setS] = useState(initial)
  const [tried, setTried] = useState(false)
  const up = (p: Partial<BuffetSession>) => setS(x => ({ ...x, ...p }))
  const errs = {
    name: !s.name.trim() && 'Add a name',
    days: !s.days.length && 'Pick at least one day',
    time: s.end <= s.start && 'End time must be after start time',
    price: s.mode === 'paid' && s.priceAdult <= 0 && 'Set a price per adult',
    plans: s.mode === 'included' && !s.plans.length && 'Pick which plans include it',
    cap: s.mode === 'paid' && s.reservation && s.capacity <= 0 && 'Set how many guests you can seat',
  }
  const ok = !Object.values(errs).some(Boolean)
  const e = (k: keyof typeof errs) => (tried && errs[k]) || undefined
  return (
    <Modal wide title={initial.name ? 'Edit buffet session' : 'New buffet session'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={() => { setTried(true); if (ok) { onSave(s); onClose() } }}>Save session</Button></>}>
      <div className="space-y-5">
        <div>
          <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Type</span>
          <div className="grid grid-cols-2 gap-2">
            {([['included', 'Information only', 'Included in the stay. Guests see timings and menu.'], ['paid', 'Paid reservation', 'Guests pay per person and can reserve a table.']] as const).map(([k, l, d]) => (
              <button key={k} type="button" onClick={() => up({ mode: k })} className={cx('text-left rounded-xl border p-3 cursor-pointer', s.mode === k ? 'border-forest ring-1 ring-forest bg-forest-50' : 'border-line hover:border-sage')}>
                <b className="text-sm block">{l}</b><span className="text-xs text-mute">{d}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Buffet name" error={e('name')}><Input value={s.name} onChange={x => up({ name: x.target.value })} placeholder="e.g. Sunday brunch" /></Field>
          <Field label="Meal"><Select value={s.meal} onChange={v => up({ meal: v as Meal })} options={MEALS.map(m => [m, m])} /></Field>
        </div>
        <div>
          <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Operating days</span>
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map(d => <button key={d} type="button" aria-pressed={s.days.includes(d)} onClick={() => up({ days: s.days.includes(d) ? s.days.filter(x => x !== d) : [...s.days, d] })} className={cx('h-8 w-11 rounded-lg text-[12.5px] font-medium cursor-pointer', s.days.includes(d) ? 'bg-forest text-white' : 'bg-cream hover:bg-forest-50')}>{d}</button>)}
            <button type="button" onClick={() => up({ days: [...DAYS] })} className="h-8 px-2.5 text-[12px] text-mute hover:text-ink underline cursor-pointer">Every day</button>
          </div>
          {e('days') && <p className="text-xs text-red-700 mt-1">{e('days')}</p>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Starts"><Input type="time" value={s.start} onChange={x => up({ start: x.target.value })} /></Field>
          <Field label="Ends" error={e('time')}><Input type="time" value={s.end} onChange={x => up({ end: x.target.value })} /></Field>
          <Field label="Contact"><Input value={s.contact} onChange={x => up({ contact: x.target.value })} placeholder="Ext. 9" /></Field>
        </div>
        <Field label="Restaurant location"><Input value={s.location} onChange={x => up({ location: x.target.value })} placeholder="e.g. Poolside lawn" /></Field>
        <Field label="Description"><Textarea value={s.description} onChange={x => up({ description: x.target.value })} placeholder="What's on the spread?" /></Field>
        <ImageField label="Menu or food photo" value={s.images[0]} onChange={v => up({ images: v ? [v] : [] })} slot="banner" />
        {s.mode === 'included' ? (
          <div>
            <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Included with these booking plans</span>
            <div className="flex flex-wrap gap-1.5">{PLANS.map(p => <button key={p} type="button" aria-pressed={s.plans.includes(p)} onClick={() => up({ plans: s.plans.includes(p) ? s.plans.filter(x => x !== p) : [...s.plans, p] })} className={cx('h-8 px-3 rounded-full text-[12.5px] font-medium cursor-pointer inline-flex items-center gap-1', s.plans.includes(p) ? 'bg-forest text-white' : 'bg-cream hover:bg-forest-50')}>{s.plans.includes(p) && <Check size={13} />}{p}</button>)}</div>
            {e('plans') ? <p className="text-xs text-red-700 mt-1">{e('plans')}</p> : <p className="text-xs text-mute mt-1">Guests on other plans see that it isn’t included and how to add it.</p>}
          </div>
        ) : (
          <div className="rounded-xl border border-line p-4 space-y-4 bg-cream/40">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price per adult (₹)" error={e('price')}><Input type="number" min={0} value={s.priceAdult} onChange={x => up({ priceAdult: Math.max(0, +x.target.value) })} /></Field>
              <Field label="Price per child (₹)"><Input type="number" min={0} value={s.priceChild} onChange={x => up({ priceChild: Math.max(0, +x.target.value) })} /></Field>
            </div>
            <label className="flex items-center justify-between gap-3"><span><b className="text-sm block">Reservation required</b><span className="text-xs text-mute">Guests reserve a table from the portal</span></span><Toggle on={s.reservation} onChange={v => up({ reservation: v })} label="Reservation required" /></label>
            {s.reservation && <Field label="Seats per session" error={e('cap')}><Input type="number" min={0} value={s.capacity} onChange={x => up({ capacity: Math.max(0, +x.target.value) })} /></Field>}
            <div>
              <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Who can book</span>
              <div className="flex flex-wrap gap-1.5">{PLANS.map(p => <button key={p} type="button" aria-pressed={s.plans.includes(p)} onClick={() => up({ plans: s.plans.includes(p) ? s.plans.filter(x => x !== p) : [...s.plans, p] })} className={cx('h-8 px-3 rounded-full text-[12.5px] font-medium cursor-pointer', s.plans.includes(p) ? 'bg-forest text-white' : 'bg-white border border-line')}>{p}</button>)}</div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

const blankSession = (): BuffetSession => ({ id: uid('s'), name: '', meal: 'Dinner', days: [...DAYS], start: '19:30', end: '22:30', location: '', description: '', images: [un('1555396273-367ea4eb4db5')], mode: 'paid', priceAdult: 899, priceChild: 449, plans: ['Room only', 'Bed & breakfast'], reservation: true, capacity: 40, contact: '' })

function BuffetManager() {
  const { portal, edit } = useStore()
  const [editing, setEditing] = useState<BuffetSession | null>(null)
  const [del, setDel] = useState<BuffetSession | null>(null)
  const ss = portal.dining.buffet.sessions
  const save = (s: BuffetSession) => edit(p => { const a = p.dining.buffet.sessions; const i = a.findIndex(x => x.id === s.id); if (i >= 0) a[i] = s; else a.push(s) })
  return (
    <div>
      <div className="flex items-center justify-between mb-3"><div><h3 className="font-semibold">Buffet sessions</h3><p className="text-xs text-mute">Each session has its own days, timings and price.</p></div><Button size="sm" icon={<Plus size={14} />} onClick={() => setEditing(blankSession())}>Add session</Button></div>
      {!ss.length && <div className="rounded-2xl border border-dashed border-line bg-white"><Empty icon={<Soup size={22} />} title="No buffet sessions" text="Add breakfast, lunch or dinner. Guests won’t see the buffet until there’s at least one." action={<Button size="sm" onClick={() => setEditing(blankSession())}>Add first session</Button>} /></div>}
      <div className="grid gap-3">
        {ss.map(s => (
          <div key={s.id} className="rounded-2xl bg-white border border-line p-3 flex gap-4 items-center">
            <div className="size-20 rounded-xl bg-cream overflow-hidden shrink-0">{s.images[0] && <img src={s.images[0]} alt="" className="size-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap"><b className="text-[14.5px]">{s.name}</b><span className="text-[11px] font-semibold px-2 h-5 inline-flex items-center rounded-full bg-cream">{s.meal}</span>
                <span className={cx('text-[11px] font-semibold px-2 h-5 inline-flex items-center rounded-full', s.mode === 'paid' ? 'bg-amber-50 text-amber-800' : 'bg-forest-50 text-forest')}>{s.mode === 'paid' ? `${inr(s.priceAdult)} adult · ${inr(s.priceChild)} child` : 'Included · info only'}</span></div>
              <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-mute mt-1">
                <span className="inline-flex items-center gap-1"><Clock size={13} />{dayText(s.days)}, {hours(s.start, s.end)}</span>
                <span className="inline-flex items-center gap-1"><MapPin size={13} />{s.location || 'No location'}</span>
                {s.mode === 'paid' && <span className="inline-flex items-center gap-1"><Users size={13} />{s.reservation ? `Reservation · ${s.capacity} seats` : 'Walk-in'}</span>}
              </div>
              <p className="text-[12px] text-mute mt-1 truncate">{s.mode === 'included' ? 'Included with ' : 'Bookable on '}{s.plans.join(', ') || 'no plans'}</p>
            </div>
            <div className="flex gap-0.5">
              <IconBtn label="Edit" onClick={() => setEditing(s)}><Pencil size={15} /></IconBtn>
              <IconBtn label="Duplicate" onClick={() => { edit(p => { p.dining.buffet.sessions.push({ ...clone(s), id: uid('s'), name: s.name + ' copy' }) }); toast('Session duplicated') }}><Copy size={15} /></IconBtn>
              <IconBtn label="Delete" className="hover:!text-red-700" onClick={() => setDel(s)}><Trash2 size={15} /></IconBtn>
            </div>
          </div>
        ))}
      </div>
      {editing && <SessionModal initial={editing} onSave={s => { save(s); toast('Session saved') }} onClose={() => setEditing(null)} />}
      {del && <Modal title={`Delete “${del.name}”?`} onClose={() => setDel(null)} footer={<><Button variant="ghost" onClick={() => setDel(null)}>Keep it</Button><Button variant="danger" onClick={() => { edit(p => { p.dining.buffet.sessions = p.dining.buffet.sessions.filter(x => x.id !== del.id) }); setDel(null); toast('Session deleted') }}>Delete</Button></>}><p className="text-sm text-mute">Guests will no longer see this session. Existing reservations stay in Requests.</p></Modal>}
    </div>
  )
}

/* ---------------- Food ordering ---------------- */
function ItemModal({ initial, onSave, onClose }: { initial: FoodItem; onSave: (f: FoodItem) => void; onClose: () => void }) {
  const [f, setF] = useState(initial)
  const [tried, setTried] = useState(false)
  const up = (p: Partial<FoodItem>) => setF(x => ({ ...x, ...p }))
  const bad = { name: !f.name.trim() && 'Add a name', price: f.price <= 0 && 'Set a price' }
  return (
    <Modal wide title={initial.name ? 'Edit item' : 'New item'} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={() => { setTried(true); if (!bad.name && !bad.price) { onSave({ ...f, addOns: f.addOns.filter(a => a.name.trim()) }); onClose() } }}>Save item</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_140px] gap-3">
          <Field label="Item name" error={(tried && bad.name) || undefined}><Input autoFocus value={f.name} onChange={e => up({ name: e.target.value })} /></Field>
          <Field label="Price (₹)" error={(tried && bad.price) || undefined}><Input type="number" min={0} value={f.price} onChange={e => up({ price: Math.max(0, +e.target.value) })} /></Field>
        </div>
        <Field label="Description"><Textarea rows={2} value={f.desc} onChange={e => up({ desc: e.target.value })} /></Field>
        <ImageField label="Food photo" value={f.image} onChange={v => up({ image: v })} slot="dish" />
        <div className="grid grid-cols-3 gap-3">
          <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Type</span><Segmented value={f.veg ? 'veg' : 'non'} onChange={v => up({ veg: v === 'veg' })} options={[['veg', 'Veg'], ['non', 'Non-veg']]} /></div>
          <Field label="Prep time (min)"><Input type="number" min={0} value={f.prep} onChange={e => up({ prep: Math.max(0, +e.target.value) })} /></Field>
          <Field label="Max per order"><Input type="number" min={1} value={f.maxQty} onChange={e => up({ maxQty: Math.max(1, +e.target.value) })} /></Field>
        </div>
        <label className="flex items-center justify-between"><span className="text-sm">Available to order</span><Toggle on={f.available} onChange={v => up({ available: v })} label="Available" /></label>
        <div>
          <div className="flex items-center justify-between mb-1.5"><span className="text-[12.5px] font-medium text-ink/80">Add-ons</span><Button size="sm" variant="quiet" icon={<Plus size={14} />} onClick={() => up({ addOns: [...f.addOns, { id: uid('a'), name: '', price: 0 }] })}>Add-on</Button></div>
          {!f.addOns.length && <p className="text-xs text-mute">Optional extras like naan, extra cheese or a side.</p>}
          <div className="space-y-1.5">{f.addOns.map((a, i) => (
            <div key={a.id} className="flex gap-2"><Input placeholder="Name" value={a.name} onChange={e => up({ addOns: f.addOns.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} /><Input type="number" className="w-28" placeholder="₹" value={a.price} onChange={e => up({ addOns: f.addOns.map((x, j) => j === i ? { ...x, price: Math.max(0, +e.target.value) } : x) })} /><IconBtn label="Remove add-on" onClick={() => up({ addOns: f.addOns.filter((_, j) => j !== i) })}><X size={15} /></IconBtn></div>
          ))}</div>
        </div>
      </div>
    </Modal>
  )
}

function SortCat({ c, on, onClick, onRename, onDelete }: { c: MenuCategory; on: boolean; onClick: () => void; onRename: (n: string) => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.id })
  const [ren, setRen] = useState(false)
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cx('group flex items-center gap-1 h-10 pl-1 pr-1 rounded-lg', on ? 'bg-forest text-white' : 'hover:bg-white', isDragging && 'shadow-lg bg-white z-10')}>
      <span {...attributes} {...listeners} aria-label={'Reorder ' + c.name} className={cx('size-6 grid place-items-center cursor-grab', on ? 'text-white/60' : 'text-mute/60')}><GripVertical size={14} /></span>
      {ren ? <Input autoFocus defaultValue={c.name} className="h-7 text-ink" onBlur={e => { if (e.target.value.trim()) onRename(e.target.value.trim()); setRen(false) }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
        : <button onClick={onClick} onDoubleClick={() => setRen(true)} className="flex-1 text-left text-[13px] font-medium truncate cursor-pointer">{c.name}<span className={cx('ml-1.5 text-[11.5px] font-normal', on ? 'text-white/70' : 'text-mute')}>{c.items.length}</span></button>}
      <button aria-label="Rename category" onClick={() => setRen(true)} className={cx('size-6 grid place-items-center rounded opacity-0 group-hover:opacity-100 cursor-pointer', on ? 'hover:bg-white/15' : 'hover:bg-cream')}><Pencil size={12} /></button>
      <button aria-label="Delete category" onClick={onDelete} className={cx('size-6 grid place-items-center rounded opacity-0 group-hover:opacity-100 cursor-pointer', on ? 'hover:bg-white/15' : 'hover:bg-red-50 hover:text-red-700')}><Trash2 size={12} /></button>
    </div>
  )
}

function FoodMenuManager() {
  const { portal, edit } = useStore()
  const cats = portal.dining.ordering.categories
  const [sel, setSel] = useState(cats[0]?.id || '')
  const [editing, setEditing] = useState<FoodItem | null>(null)
  const [newCat, setNewCat] = useState('')
  const [delCat, setDelCat] = useState<MenuCategory | null>(null)
  const cat = cats.find(c => c.id === sel) || cats[0]
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const onEnd = (e: DragEndEvent) => { if (e.over && e.active.id !== e.over.id) edit(p => { const a = p.dining.ordering.categories; p.dining.ordering.categories = arrayMove(a, a.findIndex(x => x.id === e.active.id), a.findIndex(x => x.id === e.over!.id)) }) }
  const updItem = (id: string, fn: (f: FoodItem) => void) => edit(p => { for (const c of p.dining.ordering.categories) { const f = c.items.find(x => x.id === id); if (f) fn(f) } })
  const addCat = () => { const n = newCat.trim(); if (!n) return; if (cats.some(c => c.name.toLowerCase() === n.toLowerCase())) { toast('That category already exists'); return } const id = uid('c'); edit(p => { p.dining.ordering.categories.push({ id, name: n, items: [] }) }); setSel(id); setNewCat('') }
  const blankItem = (): FoodItem => ({ id: uid('f'), name: '', desc: '', price: 0, image: '', veg: true, available: true, prep: 20, maxQty: 6, addOns: [] })
  return (
    <div>
      <div className="flex items-center justify-between mb-3"><div><h3 className="font-semibold">Menu</h3><p className="text-xs text-mute">Drag categories to reorder. Double-click to rename.</p></div></div>
      <div className="grid grid-cols-[210px_1fr] gap-4 items-start">
        <div className="rounded-2xl bg-cream/70 border border-line p-1.5">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
            <SortableContext items={cats.map(c => c.id)} strategy={verticalListSortingStrategy}>
              {cats.map(c => <SortCat key={c.id} c={c} on={cat?.id === c.id} onClick={() => setSel(c.id)} onRename={n => edit(p => { p.dining.ordering.categories.find(x => x.id === c.id)!.name = n })} onDelete={() => c.items.length ? setDelCat(c) : edit(p => { p.dining.ordering.categories = p.dining.ordering.categories.filter(x => x.id !== c.id) })} />)}
            </SortableContext>
          </DndContext>
          <div className="flex gap-1 mt-1.5 p-0.5"><Input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="New category" className="h-8" onKeyDown={e => e.key === 'Enter' && addCat()} /><IconBtn label="Add category" onClick={addCat} className="bg-white border border-line"><Plus size={15} /></IconBtn></div>
        </div>
        <div className="rounded-2xl bg-white border border-line">
          {!cat ? <Empty icon={<UtensilsCrossed size={22} />} title="No categories yet" text="Create a category such as Breakfast or Mains, then add dishes to it." /> : <>
            <div className="flex items-center gap-2 px-4 h-12 border-b border-line"><b className="flex-1 text-sm">{cat.name}</b><Button size="sm" icon={<Plus size={14} />} onClick={() => setEditing(blankItem())}>Add item</Button></div>
            {!cat.items.length && <Empty icon={<ImagePlus size={22} />} title="No dishes in this category" text="Add the first item with a photo, price and veg tag." />}
            <div className="divide-y divide-line">
              {cat.items.map(f => (
                <div key={f.id} className={cx('flex items-center gap-3 px-3 py-2.5', !f.available && 'bg-[#fbfaf7]')}>
                  <label className="relative size-12 rounded-lg bg-cream overflow-hidden shrink-0 cursor-pointer group" title="Change photo">
                    {f.image && <img src={f.image} alt="" className="size-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />}
                    <span className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 group-hover:opacity-100"><ImagePlus size={15} /></span>
                    <input type="file" accept="image/*" hidden onChange={async e => { const file = e.target.files?.[0]; if (file) { const url = await readImage(file, 600); updItem(f.id, x => { x.image = url }) } }} />
                  </label>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5"><span className={cx('size-3 border rounded-sm grid place-items-center shrink-0', f.veg ? 'border-green-700' : 'border-red-700')}><span className={cx('size-1.5 rounded-full', f.veg ? 'bg-green-700' : 'bg-red-700')} /></span><b className={cx('text-[13.5px] truncate', !f.available && 'text-mute')}>{f.name}</b></div>
                    <span className="text-[11.5px] text-mute">{f.prep} min{f.addOns.length ? ` · ${f.addOns.length} add-on${f.addOns.length > 1 ? 's' : ''}` : ''}{!f.available ? ' · Sold out' : ''}</span>
                  </div>
                  <div className="relative w-24"><span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-mute">₹</span><Input type="number" min={0} aria-label={'Price of ' + f.name} value={f.price} onChange={e => updItem(f.id, x => { x.price = Math.max(0, +e.target.value) })} className="pl-6 h-8" /></div>
                  <Toggle size="sm" on={f.available} onChange={v => updItem(f.id, x => { x.available = v })} label={'Available: ' + f.name} />
                  <IconBtn label="Edit item" onClick={() => setEditing(f)}><Pencil size={14} /></IconBtn>
                  <IconBtn label="Delete item" className="hover:!text-red-700" onClick={() => { edit(p => { p.dining.ordering.categories.forEach(c => { c.items = c.items.filter(x => x.id !== f.id) }) }); toast(`${f.name} deleted`) }}><Trash2 size={14} /></IconBtn>
                </div>
              ))}
            </div>
          </>}
        </div>
      </div>
      {editing && cat && <ItemModal initial={editing} onClose={() => setEditing(null)} onSave={f => { edit(p => { const c = p.dining.ordering.categories.find(x => x.id === cat.id)!; const i = c.items.findIndex(x => x.id === f.id); if (i >= 0) c.items[i] = f; else c.items.push(f) }); toast('Item saved') }} />}
      {delCat && <Modal title={`Delete “${delCat.name}”?`} onClose={() => setDelCat(null)} footer={<><Button variant="ghost" onClick={() => setDelCat(null)}>Keep it</Button><Button variant="danger" onClick={() => { edit(p => { p.dining.ordering.categories = p.dining.ordering.categories.filter(x => x.id !== delCat.id) }); setDelCat(null); toast('Category deleted') }}>Delete with {delCat.items.length} items</Button></>}><p className="text-sm text-mute">All {delCat.items.length} dishes in this category will be removed from the menu.</p></Modal>}
    </div>
  )
}

function OrderingSettings() {
  const { portal, edit } = useStore()
  const o = portal.dining.ordering
  const set = (fn: (o: typeof portal.dining.ordering) => void) => edit(p => fn(p.dining.ordering))
  return (
    <div className="rounded-2xl bg-white border border-line p-5 space-y-4">
      <h3 className="font-semibold">Ordering settings</h3>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Restaurant name" error={!o.name.trim() ? 'Add a name' : undefined}><Input value={o.name} onChange={e => set(x => { x.name = e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Opens"><Input type="time" value={o.open} onChange={e => set(x => { x.open = e.target.value })} /></Field><Field label="Closes"><Input type="time" value={o.close} onChange={e => set(x => { x.close = e.target.value })} /></Field></div>
      </div>
      <Field label="Restaurant description"><Textarea rows={2} value={o.description} onChange={e => set(x => { x.description = e.target.value })} /></Field>
      <div>
        <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Delivery method</span>
        <div className="grid grid-cols-2 gap-2">
          {([['inRoom', 'In-room dining', 'Delivered to the guest’s room'], ['pickup', 'Restaurant pickup', 'Guest collects from the counter']] as const).map(([k, l, d]) => (
            <label key={k} className={cx('flex items-center gap-3 rounded-xl border p-3 cursor-pointer', o[k] ? 'border-forest bg-forest-50' : 'border-line')}>
              <input type="checkbox" checked={o[k]} onChange={e => { if (!e.target.checked && !(k === 'inRoom' ? o.pickup : o.inRoom)) { toast('Keep at least one delivery method'); return } set(x => { x[k] = e.target.checked }) }} className="size-4 accent-forest" />
              <span><b className="text-sm block">{l}</b><span className="text-xs text-mute">{d}</span></span>
            </label>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[160px_1fr] gap-3">
        <Field label="Minimum order (₹)"><Input type="number" min={0} value={o.minOrder} onChange={e => set(x => { x.minOrder = Math.max(0, +e.target.value) })} /></Field>
        <Field label="Ordering instructions"><Input value={o.instructions} onChange={e => set(x => { x.instructions = e.target.value })} placeholder="Shown at checkout" /></Field>
      </div>
    </div>
  )
}

/* ---------------- Page ---------------- */
function MethodCard({ icon, title, text, on, onToggle, stats, active, onOpen }: { icon: React.ReactNode; title: string; text: string; on: boolean; onToggle: (v: boolean) => void; stats: string; active: boolean; onOpen: () => void }) {
  return (
    <div className={cx('rounded-2xl border bg-white p-5 transition', on ? 'border-forest/40 shadow-[0_8px_24px_-12px_#244d3940]' : 'border-line', active && on && 'ring-2 ring-forest')}>
      <div className="flex items-start gap-3">
        <span className={cx('size-11 rounded-xl grid place-items-center', on ? 'bg-forest text-white' : 'bg-cream text-mute')}>{icon}</span>
        <div className="flex-1"><h3 className="font-semibold">{title}</h3><p className="text-[13px] text-mute mt-0.5">{text}</p></div>
        <Toggle on={on} onChange={onToggle} label={'Enable ' + title} />
      </div>
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-line">
        <span className={cx('text-[12.5px] font-medium', on ? 'text-forest' : 'text-mute')}>{on ? stats : 'Off · guests don’t see it'}</span>
        {on && <Button size="sm" variant={active ? 'soft' : 'ghost'} onClick={onOpen} icon={<Settings2 size={14} />}>Configure</Button>}
      </div>
    </div>
  )
}

export function DiningConfigurator() {
  const { portal, edit } = useStore()
  const d = portal.dining
  const [view, setView] = useState<'buffet' | 'menu'>(d.buffet.enabled ? 'buffet' : 'menu')
  const [layout, setLayout] = useState<0 | 1 | 2>(1)
  const B = d.buffet.enabled, O = d.ordering.enabled
  const show = view === 'buffet' ? (B ? 'buffet' : O ? 'menu' : null) : (O ? 'menu' : B ? 'buffet' : null)
  const items = d.ordering.categories.reduce((a, c) => a + c.items.length, 0)
  const where = (t: string) => portal.pages.filter(p => p.blocks.some(b => b.type === t)).map(p => p.name)
  const wb = where('buffet'), wm = where('menu')
  const mode = `Buffet and Food menu are separate components in the builder. Buffet ${B ? (wb.length ? 'shows on ' + wb.join(', ') : 'is on but not placed on any page yet') : 'is off'}; Food menu ${O ? (wm.length ? 'shows on ' + wm.join(', ') : 'is on but not placed on any page yet') : 'is off'}.`
  const diningPage = portal.pages.find(p => p.id === 'dining') || portal.pages.find(p => p.blocks.some(b => b.type === 'buffet' || b.type === 'menu'))
  const previewBlock = { ...makeBlock(show === 'buffet' ? 'buffet' : 'menu', {}, layout), id: 'preview-dining' }
  return (
    <div className="h-full grid grid-cols-[minmax(0,1fr)_440px] min-h-0">
      <div className="overflow-y-auto scroll-thin p-6 xl:p-8 space-y-6">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Food & dining</h1>
          <p className="text-sm text-mute mt-1 max-w-xl">Buffet and food ordering are separate services with their own prices, timings and availability. Turn on one, both, or neither.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <MethodCard icon={<Soup size={20} />} title="Buffet" text="Timings, menus and what’s included. Optional paid reservations." on={B} onToggle={v => { edit(p => { p.dining.buffet.enabled = v }); if (v) setView('buffet') }} stats={`${d.buffet.sessions.length} session${d.buffet.sessions.length === 1 ? '' : 's'}`} active={show === 'buffet'} onOpen={() => setView('buffet')} />
          <MethodCard icon={<UtensilsCrossed size={20} />} title="Food ordering" text="A menu guests order from, for in-room dining or pickup." on={O} onToggle={v => { edit(p => { p.dining.ordering.enabled = v }); if (v) setView('menu') }} stats={`${d.ordering.categories.length} categories · ${items} items`} active={show === 'menu'} onOpen={() => setView('menu')} />
        </div>
        <div className="flex gap-2.5 rounded-xl bg-forest-50 text-forest px-4 py-3 text-[13px]"><Info size={16} className="shrink-0 mt-0.5" /><span><b>What guests see.</b> {mode}</span></div>
        {show === 'buffet' && <BuffetManager />}
        {show === 'menu' && <><FoodMenuManager /><OrderingSettings /></>}
        {!show && <div className="rounded-2xl border border-dashed border-line bg-white"><Empty icon={<UtensilsCrossed size={22} />} title="Dining is switched off" text="Turn on Buffet, Food ordering, or both to start setting them up." /></div>}
      </div>
      <aside className="border-l border-line bg-[#f1f0ea] flex flex-col min-h-0">
        <div className="h-12 shrink-0 flex items-center gap-2 px-4 border-b border-line">
          <b className="text-[13px] flex-1">Guest preview</b>
          <Segmented value={String(layout) as '0' | '1' | '2'} onChange={v => setLayout(+v as 0 | 1 | 2)} options={show === 'buffet' ? [['0', 'Cards'], ['1', 'Schedule'], ['2', 'Banner']] : [['0', 'Full menu'], ['1', 'Featured'], ['2', 'Banner']]} />
        </div>
        <div className="flex-1 min-h-0 p-5">
          <DeviceFrame device="mobile">
            <GuestShell portal={portal} pageId={diningPage?.id || portal.pages[0].id} go={() => {}} mode="guest" desktop={false}>
              <BlockView block={previewBlock} />
            </GuestShell>
          </DeviceFrame>
        </div>
        <p className="text-[11.5px] text-mute text-center pb-3 px-4">Try the layouts here. The layout guests get is set on the Buffet and Food menu components in the builder.</p>
      </aside>
    </div>
  )
}
