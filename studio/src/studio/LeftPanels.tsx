import { useEffect, useState } from 'react'
import { ChevronsDownUp, ChevronsUpDown, PanelLeftClose, Search, ChevronDown, Plus, Check, Navigation, MoreHorizontal, Pencil, Copy, Trash2, ArrowUp, ArrowDown, Home, Eye, Info, MousePointerClick } from 'lucide-react'
import type { Page, Theme } from '../types'
import { ABOUT, CATEGORIES, DEF, DEFS } from '../data/registry'
import type { BlockType } from '../types'
import { iconFor } from '../data/icons'
import { PRESETS } from '../data/seed'
import { FONT_LABEL } from '../guest/context'
import { cx, uid, clone } from '../lib'
import { useStore } from '../store'
import { Button, ColorField, Field, IconBtn, ImageField, Input, Menu, MenuItem, Modal, Segmented, Select, Toggle, toast } from '../ui'
import { canAdd, useAddBlock } from './BuilderCanvas'
import { IconPicker } from './ItemsEditor'

export function PanelHead({ title, sub, onMinimize, action }: { title: string; sub?: React.ReactNode; onMinimize: () => void; action?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        <h2 className="font-semibold text-[15px] flex-1">{title}</h2>
        {action}
        <IconBtn label="Minimize panel" onClick={onMinimize}><PanelLeftClose size={16} /></IconBtn>
      </div>
      {sub && <p className="text-xs text-mute mt-0.5">{sub}</p>}
    </div>
  )
}

export function ComponentLibrary({ page, selected, onAdded, onMinimize }: { page: Page; selected: string | null; onAdded: (id: string) => void; onMinimize: () => void }) {
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState<string[]>([])
  const [peek, setPeek] = useState<BlockType | null>(null)
  const selType = page.blocks.find(b => b.id === selected)?.type
  const selCat = selType && DEFS.find(d => d.type === selType)?.category
  useEffect(() => {
    if (!selType) return
    if (selCat) setClosed(x => x.filter(c => c !== selCat))
    const t = setTimeout(() => document.querySelector(`[data-lib="${selType}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60)
    return () => clearTimeout(t)
  }, [selType, selCat])
  const allShut = closed.length === CATEGORIES.length
  const add = useAddBlock()
  const list = DEFS.filter(d => (d.name + ' ' + d.desc + ' ' + d.category).toLowerCase().includes(q.trim().toLowerCase()))
  const at = () => { const i = page.blocks.findIndex(b => b.id === selected); return i < 0 ? page.blocks.length : i + 1 }
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 pb-3">
        <PanelHead title="Components" onMinimize={onMinimize} sub={<>Adding to <b className="text-ink font-medium">{page.name}</b>{selected ? ', below selection' : ''}</>}
          action={<IconBtn label={allShut ? 'Expand all groups' : 'Collapse all groups'} onClick={() => setClosed(allShut ? [] : [...CATEGORIES])}>{allShut ? <ChevronsUpDown size={16} /> : <ChevronsDownUp size={16} />}</IconBtn>} />
        <div className="relative mt-3"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search components" className="pl-9" aria-label="Search components" /></div>
      </div>
      <div className="flex-1 overflow-y-auto scroll-thin px-2 pb-4">
        {!list.length && <p className="text-sm text-mute text-center py-8">No component matches “{q}”.</p>}
        {CATEGORIES.map(c => {
          const ds = list.filter(d => d.category === c); if (!ds.length) return null
          const shut = closed.includes(c) && !q, hot = c === selCat
          return (
            <div key={c} className={cx('mb-1 rounded-xl transition', hot && 'bg-forest-50 ring-1 ring-forest/25 pb-1')}>
              <button onClick={() => setClosed(x => shut ? x.filter(y => y !== c) : [...x, c])} aria-expanded={!shut} className={cx('w-full flex items-center gap-1.5 px-2 h-8 text-[12px] font-semibold uppercase tracking-wide cursor-pointer', hot ? 'text-forest' : 'text-mute hover:text-ink')}>
                <ChevronDown size={14} className={cx('transition', shut && '-rotate-90')} />{c}<span className="ml-auto font-normal normal-case tracking-normal">{ds.length}</span>
              </button>
              {!shut && <div className="grid grid-cols-2 gap-1.5 px-1">{ds.map(d => {
                const ok = canAdd(page, d.type), I = d.icon, on = d.type === selType
                const pick = () => { if (ok) { const id = add(page, d.type, at()); if (id) onAdded(id) } else { const b = page.blocks.find(x => x.type === d.type); if (b) onAdded(b.id) } }
                return (
                  <button key={d.type} data-lib={d.type} aria-current={on ? 'true' : undefined} onClick={pick} onMouseEnter={() => setPeek(d.type)} onFocus={() => setPeek(d.type)}
                    aria-label={ok ? `Add ${d.name}` : `${d.name} is on this page. Select it`} title={`${d.name}: ${d.desc}${ok ? '' : ' (already on this page)'}`}
                    className={cx('group relative flex flex-col items-center gap-1.5 pt-3 pb-2 px-1 rounded-xl border transition cursor-pointer', on ? 'bg-white border-forest ring-1 ring-forest shadow-sm' : 'bg-white border-line hover:border-sage hover:shadow-sm')}>
                    <span className={cx('size-9 rounded-[10px] grid place-items-center', on ? 'bg-forest text-white' : 'bg-forest-50 text-forest')}><I size={18} /></span>
                    <span className="text-[11.5px] font-medium leading-tight text-center text-ink">{d.short}</span>
                    {ok ? <Plus size={13} className="absolute top-1.5 right-1.5 text-mute opacity-0 group-hover:opacity-100" /> : <Check size={13} className="absolute top-1.5 right-1.5 text-forest" aria-hidden="true" />}
                  </button>
                )
              })}</div>}
            </div>
          )
        })}
      </div>
      <LibraryInfo type={peek || selType || null} page={page} onAdd={t => { const ok = canAdd(page, t); if (ok) { const id = add(page, t, at()); if (id) onAdded(id) } else { const b = page.blocks.find(x => x.type === t); if (b) onAdded(b.id) } }} />
    </div>
  )
}

function LibraryInfo({ type, page, onAdd }: { type: BlockType | null; page: Page; onAdd: (t: BlockType) => void }) {
  if (!type) return (
    <div className="m-3 mt-0 p-3 rounded-xl bg-white border border-line text-[12px] text-mute flex gap-2"><MousePointerClick size={14} className="shrink-0 mt-0.5 text-forest" />Point at a component to see what it does and how guests use it. Click to add it.</div>
  )
  const d = DEF[type], a = ABOUT[type], I = d.icon, ok = canAdd(page, type)
  return (
    <div className="m-3 mt-0 rounded-xl bg-white border border-line shadow-sm text-[12px] anim-fade" aria-live="polite">
      <div className="flex items-center gap-2 px-3 pt-3"><span className="size-7 rounded-lg bg-forest-50 text-forest grid place-items-center shrink-0"><I size={15} /></span><b className="text-[13px] leading-tight flex-1">{d.name}</b></div>
      <p className="px-3 pt-2 text-ink/75 leading-relaxed line-clamp-4">{a.info}</p>
      {a.flow.length > 1 && <p className="px-3 pt-1.5 text-mute flex gap-1.5"><Info size={13} className="shrink-0 mt-px" />{a.flow.length} steps for guests, ending {a.flow[a.flow.length - 1].charAt(0).toLowerCase() + a.flow[a.flow.length - 1].slice(1)}</p>}
      <div className="p-3 pt-2.5"><Button size="sm" variant={ok ? 'primary' : 'ghost'} className="w-full" icon={ok ? <Plus size={14} /> : <Check size={14} />} onClick={() => onAdd(type)}>{ok ? 'Add to ' + page.name : 'On this page. Select it'}</Button></div>
    </div>
  )
}

export function NewPageModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { portal, edit } = useStore()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('star')
  const [nav, setNav] = useState(true)
  const [from, setFrom] = useState('blank')
  const [err, setErr] = useState('')
  const create = () => {
    const n = name.trim()
    if (!n) return setErr('Give the page a name')
    if (portal.pages.some(p => p.name.toLowerCase() === n.toLowerCase())) return setErr('A page with this name already exists')
    const id = uid('p')
    const src = portal.pages.find(p => p.id === from)
    edit(p => { p.pages.push({ id, name: n, icon, inNav: nav, blocks: src ? clone(src.blocks).map(b => ({ ...b, id: uid('b') })) : [] }) })
    toast(`Page “${n}” created`); onCreated(id); onClose()
  }
  return (
    <Modal title="New page" onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={create}>Create page</Button></>}>
      <div className="space-y-4">
        <Field label="Page name" error={err}><Input autoFocus value={name} onChange={e => { setName(e.target.value); setErr('') }} placeholder="e.g. Spa menu, Kids club, Local guide" onKeyDown={e => e.key === 'Enter' && create()} /></Field>
        <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Icon</span><IconPicker value={icon} onChange={setIcon} /></div>
        <Field label="Start from"><Select value={from} onChange={setFrom} options={[['blank', 'Blank page'], ...portal.pages.map(p => [p.id, 'Copy of ' + p.name] as [string, string])]} /></Field>
        <label className="flex items-center justify-between text-sm">Show in guest navigation<Toggle on={nav} onChange={setNav} label="Show in navigation" /></label>
      </div>
    </Modal>
  )
}

export function PageManager({ pageId, setPage, onNew, onMinimize }: { pageId: string; setPage: (id: string) => void; onNew: () => void; onMinimize: () => void }) {
  const { portal, edit } = useStore()
  const [renaming, setRenaming] = useState<string | null>(null)
  const [del, setDel] = useState<Page | null>(null)
  const navCount = portal.pages.filter(p => p.inNav).length
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 pb-3"><PanelHead title="Pages" onMinimize={onMinimize} sub={`${portal.pages.length} pages · ${navCount} in guest navigation`} action={<Button size="sm" icon={<Plus size={14} />} onClick={onNew}>New</Button>} /></div>
      <div className="flex-1 overflow-y-auto scroll-thin px-2 pb-4 space-y-0.5">
        {portal.pages.map((p, i) => {
          const I = iconFor(p.icon), on = p.id === pageId
          return (
            <div key={p.id} className={cx('group flex items-center gap-2 pl-2 pr-1 h-11 rounded-xl transition', on ? 'bg-white shadow-sm ring-1 ring-line' : 'hover:bg-white/70')}>
              <span className={cx('size-7 rounded-lg grid place-items-center shrink-0', on ? 'bg-forest text-white' : 'bg-white text-forest border border-line')}><I size={14} /></span>
              {renaming === p.id
                ? <Input autoFocus defaultValue={p.name} className="h-8" onBlur={e => { const v = e.target.value.trim(); if (v) edit(x => { x.pages[i].name = v }); setRenaming(null) }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenaming(null) }} />
                : <button onClick={() => setPage(p.id)} onDoubleClick={() => setRenaming(p.id)} className="flex-1 text-left min-w-0 cursor-pointer"><span className="block text-[13.5px] font-medium truncate">{p.name}</span><span className="block text-[11px] text-mute">{p.blocks.length} components{i === 0 ? ' · Home' : ''}</span></button>}
              <IconBtn label={p.inNav ? 'In navigation (click to remove)' : 'Not in navigation (click to add)'} active={p.inNav} onClick={() => edit(x => { x.pages[i].inNav = !x.pages[i].inNav })}><Navigation size={14} /></IconBtn>
              <Menu align="right" width={190} trigger={(_, t) => <IconBtn label="Page actions" onClick={t}><MoreHorizontal size={16} /></IconBtn>}>
                {close => <>
                  <MenuItem icon={<Eye size={15} />} onClick={() => { setPage(p.id); close() }}>Open</MenuItem>
                  <MenuItem icon={<Pencil size={15} />} onClick={() => { setRenaming(p.id); close() }}>Rename</MenuItem>
                  <MenuItem icon={<Copy size={15} />} onClick={() => { const id = uid('p'); edit(x => { x.pages.splice(i + 1, 0, { ...clone(p), id, name: p.name + ' copy', blocks: clone(p.blocks).map(b => ({ ...b, id: uid('b') })) }) }); setPage(id); toast('Page duplicated'); close() }}>Duplicate</MenuItem>
                  {i > 1 && <MenuItem icon={<ArrowUp size={15} />} onClick={() => { edit(x => { [x.pages[i - 1], x.pages[i]] = [x.pages[i], x.pages[i - 1]] }); close() }}>Move up</MenuItem>}
                  {i > 0 && i < portal.pages.length - 1 && <MenuItem icon={<ArrowDown size={15} />} onClick={() => { edit(x => { [x.pages[i + 1], x.pages[i]] = [x.pages[i], x.pages[i + 1]] }); close() }}>Move down</MenuItem>}
                  {i > 0 && <><div className="h-px bg-line my-1" /><MenuItem danger icon={<Trash2 size={15} />} onClick={() => { setDel(p); close() }}>Delete</MenuItem></>}
                </>}
              </Menu>
            </div>
          )
        })}
      </div>
      <div className="m-3 p-3 rounded-xl bg-white border border-line text-[12px] text-mute flex gap-2"><Home size={14} className="shrink-0 mt-0.5 text-forest" />Home opens first and can’t be deleted. Guests see up to five tabs; extra pages go under “More”.</div>
      {del && (
        <Modal title={`Delete “${del.name}”?`} onClose={() => setDel(null)} footer={<><Button variant="ghost" onClick={() => setDel(null)}>Keep page</Button><Button variant="danger" onClick={() => {
          edit(x => {
            x.pages = x.pages.filter(pg => pg.id !== del.id)
            x.pages.forEach(pg => pg.blocks.forEach(b => { if (b.content.ctaAction === 'page:' + del.id) b.content.ctaAction = 'none'; b.content.items?.forEach(it => { if (it.link === 'page:' + del.id) it.link = '' }) }))
          })
          if (pageId === del.id) setPage(portal.pages[0].id)
          toast('Page deleted'); setDel(null)
        }}>Delete page</Button></>}>
          <p className="text-sm text-mute">Its {del.blocks.length} component{del.blocks.length === 1 ? '' : 's'} will be removed, and buttons that open this page will stop linking to it.</p>
        </Modal>
      )}
    </div>
  )
}

export function ThemeEditor({ onMinimize }: { onMinimize: () => void }) {
  const { portal, edit } = useStore()
  const t = portal.theme
  const set = (fn: (t: Theme) => void) => edit(p => { fn(p.theme); p.theme.preset = 'custom' })
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 pb-2"><PanelHead title="Design" sub="Applies to every page of the portal." onMinimize={onMinimize} /></div>
      <div className="flex-1 overflow-y-auto scroll-thin px-4 pb-6 space-y-5">
        <div>
          <span className="block text-[12.5px] font-medium text-ink/80 mb-2">Theme presets</span>
          <div className="grid gap-1.5">
            {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map(k => { const P = PRESETS[k], on = t.preset === k; return (
              <button key={k} aria-pressed={on} onClick={() => edit(p => { p.theme = { ...P.theme, logo: p.theme.logo } })} className={cx('rounded-xl border p-1.5 text-left cursor-pointer transition grid grid-cols-[56px_1fr] gap-x-2.5 items-center', on ? 'border-forest ring-1 ring-forest bg-white' : 'border-line hover:border-sage bg-white')}>
                <div className="h-11 row-span-2 rounded-lg overflow-hidden flex flex-col" style={{ background: P.theme.bg }}>
                  <div className="h-4" style={{ background: P.theme.brand }} />
                  <div className="flex-1 p-1.5 flex gap-1"><span className="flex-1 bg-white" style={{ borderRadius: P.theme.radius / 3 }} /><span className="flex-1" style={{ background: P.theme.secondary, borderRadius: P.theme.radius / 3 }} /></div>
                </div>
                <b className="block text-[12.5px] font-semibold self-end">{P.name}</b><span className="block text-[11px] text-mute leading-tight self-start">{P.desc}</span>
              </button>) })}
          </div>
          {t.preset === 'custom' && <p className="text-[11.5px] text-mute mt-1.5">Custom theme. Pick a preset to start over.</p>}
        </div>
        <ImageField label="Property logo" value={t.logo} onChange={v => edit(p => { p.theme.logo = v })} />
        {!t.logo && <p className="text-[11.5px] text-mute -mt-3">Without a logo, guests see your initials in a circle.</p>}
        <ColorField label="Brand colour" value={t.brand} onChange={v => set(x => { x.brand = v })} swatches={['#244D39', '#1F5F8B', '#2D2A26', '#7A3E2E']} />
        <ColorField label="Secondary colour" value={t.secondary} onChange={v => set(x => { x.secondary = v })} swatches={['#91A88F', '#8EC5E0', '#C9B79C', '#E3B68A']} />
        <ColorField label="Page background" value={t.bg} onChange={v => set(x => { x.bg = v })} swatches={['#F8F7F2', '#FFFFFF', '#F4F8FB', '#F3EFE8']} />
        <Field label="Font"><Select value={t.font} onChange={v => set(x => { x.font = v as Theme['font'] })} options={(Object.keys(FONT_LABEL) as Theme['font'][]).map(k => [k, FONT_LABEL[k]])} /></Field>
        <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Button style</span><Segmented full value={t.button} onChange={v => set(x => { x.button = v })} options={[['rounded', 'Rounded'], ['pill', 'Pill'], ['square', 'Square']]} /></div>
        <div>
          <span className="flex justify-between text-[12.5px] font-medium text-ink/80 mb-1.5">Card radius<span className="text-mute font-normal">{t.radius}px</span></span>
          <input type="range" min={0} max={24} value={t.radius} onChange={e => set(x => { x.radius = +e.target.value })} className="w-full accent-forest" aria-label="Card radius" />
        </div>
        <div><span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">Header style</span><Segmented full value={t.header} onChange={v => set(x => { x.header = v })} options={[['solid', 'Solid'], ['transparent', 'Over image'], ['minimal', 'Minimal']]} /></div>
      </div>
    </div>
  )
}
