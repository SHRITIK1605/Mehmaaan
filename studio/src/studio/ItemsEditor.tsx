import { useState } from 'react'
import { ChevronDown, ChevronUp, Copy, Plus, Trash2, GripVertical, Upload } from 'lucide-react'
import type { Block, Item } from '../types'
import type { Def, ItemsCfg } from '../data/registry'
import { ICON_KEYS, iconFor, readIcon } from '../data/icons'
import { cx, inr, uid } from '../lib'
import { useStore } from '../store'
import { Button, Field, IconBtn, ImageField, Input, Menu, Select, Textarea, Toggle, toast } from '../ui'

export function IconPicker({ value, onChange }: { value?: string; onChange: (k: string) => void }) {
  const { portal, edit } = useStore()
  const I = iconFor(value)
  const [tint, setTint] = useState(true)
  const [err, setErr] = useState('')
  const mine = portal.customIcons || []
  const upload = async (f: File | undefined, close: () => void) => {
    if (!f) return
    try {
      const url = await readIcon(f)
      const k = (tint ? 'mask:' : 'img:') + url
      edit(p => { p.customIcons = [k, ...(p.customIcons || []).filter(x => x !== k)].slice(0, 24) })
      onChange(k); setErr(''); close(); toast('Icon uploaded')
    } catch (e) { setErr((e as Error).message) }
  }
  return (
    <Menu width={284} trigger={(_, t) => <button type="button" onClick={t} className="h-9 px-3 rounded-[9px] border border-line bg-white flex items-center gap-2 text-sm hover:border-sage cursor-pointer"><I size={16} className="text-forest" />Change icon<ChevronDown size={14} className="text-mute" /></button>}>
      {close => <div>
        <div className="grid grid-cols-7 gap-1 max-h-48 overflow-y-auto scroll-thin">{ICON_KEYS.map(k => { const K = iconFor(k); return (
          <button key={k} type="button" aria-label={k} title={k} onClick={() => { onChange(k); close() }} className={cx('size-8 grid place-items-center rounded-lg cursor-pointer', value === k ? 'bg-forest text-white' : 'hover:bg-cream text-ink/75')}><K size={16} /></button>) })}</div>
        <div className="border-t border-line mt-2 pt-2">
          <p className="text-[11.5px] font-semibold text-mute uppercase tracking-wide mb-1.5">Your icons</p>
          {mine.length > 0 && <div className="grid grid-cols-7 gap-1 mb-2">{mine.map(k => { const K = iconFor(k); return (
            <span key={k} className="relative group">
              <button type="button" aria-label="Uploaded icon" onClick={() => { onChange(k); close() }} className={cx('size-8 grid place-items-center rounded-lg cursor-pointer', value === k ? 'bg-forest text-white' : 'hover:bg-cream text-ink/75')}><K size={18} /></button>
              <button type="button" aria-label="Remove uploaded icon" onClick={() => edit(p => { p.customIcons = (p.customIcons || []).filter(x => x !== k) })} className="absolute -top-1 -right-1 size-4 rounded-full bg-white border border-line text-mute hidden group-hover:grid place-items-center cursor-pointer"><Trash2 size={9} /></button>
            </span>) })}</div>}
          <label className="flex items-center justify-between text-[12px] mb-2">Use the icon colour<Toggle size="sm" on={tint} onChange={setTint} label="Tint uploaded icon" /></label>
          <label className="h-8 rounded-lg border border-dashed border-line hover:border-sage flex items-center justify-center gap-1.5 text-[12.5px] font-medium cursor-pointer"><Upload size={13} />Upload SVG or PNG<input type="file" accept="image/svg+xml,image/png,image/webp,image/jpeg" className="sr-only" onChange={e => { upload(e.target.files?.[0], close); e.target.value = '' }} /></label>
          <p className="text-[11px] text-mute mt-1.5">{err ? <span className="text-red-700">{err}</span> : tint ? 'Best for one-colour icons with a transparent background.' : 'Keeps the icon’s own colours.'}</p>
        </div>
      </div>}
    </Menu>
  )
}

export function LinkSelect({ value, onChange, allowRequest = true }: { value?: string; onChange: (v: string) => void; allowRequest?: boolean }) {
  const { portal } = useStore()
  const opts: [string, string][] = [['none', 'Does nothing'], ...(allowRequest ? [['request', 'Opens booking / request sheet']] as [string, string][] : []),
    ...portal.pages.map(p => ['page:' + p.id, 'Opens page: ' + p.name + (p.disabled ? ' (disabled)' : '')] as [string, string]), ['call', 'Calls reception'], ['whatsapp', 'WhatsApp reception']]
  return <Select value={value || 'none'} onChange={onChange} options={opts} />
}

export function ItemsEditor({ block, def, onChange, cfg: own, hideHeader }: { block: Block; def: Def; onChange: (fn: (b: Block) => void) => void; cfg?: ItemsCfg; hideHeader?: boolean }) {
  const cfg = own || def.items!
  const { portal } = useStore()
  const L = (b: Block) => (b.content.items ||= [])
  const items = block.content.items || []
  const [open, setOpen] = useState<string | null>(null)
  const has = (f: string) => cfg.fields.includes(f as never)
  const upd = (id: string, fn: (i: Item) => void) => onChange(b => { const it = L(b).find(x => x.id === id); if (it) fn(it) })
  const move = (i: number, d: number) => onChange(b => { const a = L(b); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]] })

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12.5px] font-medium text-ink/80">{hideHeader ? '' : cfg.label} <span className="text-mute">{hideHeader ? items.length + ' ' + cfg.label.toLowerCase() : '· ' + items.length}</span></span>
        <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => { const n = cfg.add(); onChange(b => { L(b).push(n) }); setOpen(n.id) }}>Add</Button>
      </div>
      {!items.length && <p className="text-[13px] text-mute rounded-xl border border-dashed border-line p-4 text-center">No {cfg.label.toLowerCase()} yet.</p>}
      <div className="space-y-1.5">
        {items.map((it, i) => {
          const I = iconFor(it.icon), on = open === it.id, bad = !it.title.trim()
          return (
            <div key={it.id} className={cx('rounded-xl border bg-white transition', on ? 'border-sage shadow-sm' : 'border-line', bad && 'border-red-300')}>
              <div className="flex items-center gap-2 pl-1.5 pr-1.5 h-12">
                <GripVertical size={14} className="text-mute/50 shrink-0" />
                {has('image') ? <span className="size-8 rounded-md bg-cream overflow-hidden shrink-0">{it.image && <img src={it.image} alt="" className="size-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />}</span>
                  : <span className="size-8 rounded-md bg-forest-50 text-forest grid place-items-center shrink-0"><I size={15} /></span>}
                <button type="button" onClick={() => setOpen(on ? null : it.id)} className="flex-1 text-left min-w-0 cursor-pointer">
                  <span className={cx('block text-[13px] font-medium truncate', it.available === false && 'text-mute line-through')}>{it.title || 'Untitled'}</span>
                  {has('from') ? <span className="block text-[11.5px] text-mute truncate">{(it.from || 'A').replace('{property}', portal.name)} → {(it.to || 'B').replace('{property}', portal.name)} · {inr(it.price || 0)}</span> : has('price') && <span className="block text-[11.5px] text-mute">{it.price ? inr(it.price) + (it.unit ? ' ' + it.unit : '') : it.unit || 'Free'}</span>}
                </button>
                {has('available') && <Toggle size="sm" on={it.available !== false} onChange={v => upd(it.id, x => { x.available = v })} label={'Available: ' + it.title} />}
                <IconBtn label={on ? 'Collapse' : 'Edit'} onClick={() => setOpen(on ? null : it.id)}><ChevronDown size={15} className={cx('transition', on && 'rotate-180')} /></IconBtn>
              </div>
              {on && (
                <div className="px-3 pb-3 pt-1 space-y-3 border-t border-line">
                  {has('title') && <Field label={block.type === 'gallery' ? 'Caption' : 'Name'} error={bad ? 'Add a name so guests know what this is' : undefined}><Input value={it.title} onChange={e => upd(it.id, x => { x.title = e.target.value })} /></Field>}
                  {has('from') && <div className="grid grid-cols-2 gap-2">
                    <Field label="From (A)"><Input value={it.from || ''} placeholder="Pune Airport" onChange={e => upd(it.id, x => { x.from = e.target.value })} /></Field>
                    <Field label="To (B)"><Input value={it.to || ''} placeholder="{property}" onChange={e => upd(it.id, x => { x.to = e.target.value })} /></Field>
                    <p className="col-span-2 -mt-1 text-xs text-mute">{'{property}'} stands for your stay. Guests can book either direction or both ways.</p>
                  </div>}
                  {has('desc') && <Field label="Description"><Textarea rows={2} value={it.desc || ''} onChange={e => upd(it.id, x => { x.desc = e.target.value })} /></Field>}
                  {has('price') && (
                    <div className="grid grid-cols-2 gap-2">
                      <Field label={cfg.priceLabel || 'Price (₹)'}><Input type="number" min={0} value={it.price ?? 0} onChange={e => upd(it.id, x => { x.price = Math.max(0, +e.target.value) })} /></Field>
                      {has('unit') && <Field label="Unit"><Input value={it.unit || ''} placeholder="per person" onChange={e => upd(it.id, x => { x.unit = e.target.value })} /></Field>}
                    </div>
                  )}
                  {has('tag') && <Field label={cfg.tagLabel || 'Tag'} hint={cfg.tagHint || 'Short label such as a time or duration'}><Input value={it.tag || ''} onChange={e => upd(it.id, x => { x.tag = e.target.value })} /></Field>}
                  {has('extra') && <Field label={cfg.extraLabel || 'Extra'}><Input value={it.extra || ''} onChange={e => upd(it.id, x => { x.extra = e.target.value })} /></Field>}
                  {has('offer') && <div className="grid grid-cols-2 gap-2">
                    <Field label="Guest offer"><Input value={it.offer || ''} placeholder="10% off the bill" onChange={e => upd(it.id, x => { x.offer = e.target.value })} /></Field>
                    <Field label="Offer code"><Input value={it.code || ''} placeholder="PALM10" onChange={e => upd(it.id, x => { x.code = e.target.value })} /></Field>
                  </div>}
                  {has('phone') && <div className="grid grid-cols-2 gap-2">
                    <Field label="Partner phone"><Input value={it.phone || ''} placeholder="+91…" onChange={e => upd(it.id, x => { x.phone = e.target.value })} /></Field>
                    {has('url') && <Field label="Website"><Input value={it.url || ''} placeholder="https://" onChange={e => upd(it.id, x => { x.url = e.target.value })} /></Field>}
                  </div>}
                  {has('image') && <ImageField value={it.image} onChange={v => upd(it.id, x => { x.image = v })} slot={block.type === 'gallery' ? 'gallery' : 'card'} />}
                  {has('images') && <div>
                    <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">More photos <span className="text-mute font-normal">· {(it.images || []).length}</span></span>
                    <div className="space-y-2">
                      {(it.images || []).map((src, k) => (
                        <div key={k} className="relative">
                          <ImageField label={`Photo ${k + 2}`} value={src} onChange={v => upd(it.id, x => { x.images![k] = v })} slot="card" />
                          <button type="button" onClick={() => upd(it.id, x => { x.images!.splice(k, 1) })} className="absolute top-0 right-0 text-[12px] text-red-700 font-medium cursor-pointer">Remove</button>
                        </div>
                      ))}
                      {(it.images || []).length < 8 && <Button size="sm" variant="ghost" className="w-full" icon={<Plus size={14} />} onClick={() => upd(it.id, x => { (x.images ||= []).push('') })}>Add photo</Button>}
                    </div>
                    <p className="text-xs text-mute mt-1.5">Guests swipe through these after the main photo. Up to 9 in all.</p>
                  </div>}
                  {has('commission') && <Field label="Your commission (%)" hint="Private. Shown only to you in Requests, to settle up with the partner."><Input type="number" min={0} max={100} value={it.commission ?? 0} onChange={e => upd(it.id, x => { x.commission = Math.min(100, Math.max(0, +e.target.value)) })} /></Field>}
                  {has('icon') && <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Icon</span><IconPicker value={it.icon} onChange={k => upd(it.id, x => { x.icon = k })} /></div>}
                  {has('link') && (block.type === 'partners'
                    ? <label className="flex items-center justify-between text-sm gap-3"><span>Guests can reserve through you<span className="block text-xs text-mute">Off: guests see details, offer, directions and contact only.</span></span><Toggle on={it.link === 'request'} onChange={v => upd(it.id, x => { x.link = v ? 'request' : 'none' })} label="Reserve through you" /></label>
                    : <Field label="When tapped"><LinkSelect value={it.link} onChange={v => upd(it.id, x => { x.link = v })} allowRequest={block.type !== 'quicknav'} /></Field>)}
                  <div className="flex items-center gap-1 pt-1">
                    <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={15} /></IconBtn>
                    <IconBtn label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ChevronDown size={15} /></IconBtn>
                    <IconBtn label="Duplicate" onClick={() => onChange(b => { L(b).splice(i + 1, 0, { ...it, id: uid('i'), title: it.title + ' copy' }) })}><Copy size={14} /></IconBtn>
                    <span className="flex-1" />
                    <Button size="sm" variant="quiet" className="!text-red-700" icon={<Trash2 size={14} />} onClick={() => onChange(b => { b.content.items = L(b).filter(x => x.id !== it.id) })}>Remove</Button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
