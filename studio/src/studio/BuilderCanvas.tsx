import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type Modifier } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowUp, ArrowDown, Copy, Eye, EyeOff, Trash2, Plus, Smartphone, Monitor, ChevronDown, UserRound, FilePlus2, Search, CalendarClock, RefreshCw, RefreshCwOff, Check, Rocket, Building2 } from 'lucide-react'
import type { Block, BlockType, Page, Portal, Property, Stage } from '../types'
import { CATEGORIES, DEFS, DEF } from '../data/registry'
import { iconFor } from '../data/icons'
import { STAGES, TIMING, cx, ruleLabel, shows, uid, clone, isSynced, layoutOf, layoutDiffs, syncLayouts, unsyncLayouts } from '../lib'
import { useGuest } from '../guest/context'
import { useStore } from '../store'
import { GuestShell } from '../guest/GuestShell'
import { BlockView } from '../guest/sections'
import { Menu, MenuItem, Toggle, Segmented, Input, toast } from '../ui'
import { makeBlock } from '../data/seed'

export type Device = 'mobile' | 'desktop'

export function canAdd(page: Page, type: BlockType) { return !DEF[type].global && (DEF[type].multi || !page.blocks.some(b => b.type === type)) }

/** A page component, or the portal's header / footer (shared by every page). */
export function findBlock(portal: Portal, page: Page, id: string | null): Block | undefined {
  if (id === 'header') return portal.header
  if (id === 'footer') return portal.footer
  return page.blocks.find(b => b.id === id)
}

/** Components added in this session: their settings open with the guide expanded. */
export const justAdded = new Set<string>()

/** Insert a component; returns the new block id (or null if it would duplicate). */
export function useAddBlock() {
  const { edit } = useStore()
  return (page: Page, type: BlockType, at?: number) => {
    if (!canAdd(page, type)) { toast(`${DEF[type].name} is already on this page`); return null }
    const b = makeBlock(type)
    justAdded.add(b.id)
    edit(p => { const pg = p.pages.find(x => x.id === page.id)!; pg.blocks.splice(at ?? pg.blocks.length, 0, b); if (type === 'buffet') p.dining.buffet.enabled = true; if (type === 'menu') p.dining.ordering.enabled = true })
    toast(`${DEF[type].name} added`)
    return b.id
  }
}

function QuickAdd({ page, at, onAdded, trigger }: { page: Page; at: number; onAdded: (id: string) => void; trigger: (open: boolean, t: () => void) => React.ReactNode }) {
  const add = useAddBlock()
  const [q, setQ] = useState('')
  const list = DEFS.filter(d => !d.global && (d.name + d.desc + d.category).toLowerCase().includes(q.toLowerCase()))
  return (
    <Menu width={300} trigger={trigger}>
      {close => (
        <div>
          <div className="relative mb-1.5"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute" /><Input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search components" className="pl-8 h-8" /></div>
          <div className="max-h-72 overflow-y-auto scroll-thin">
            {CATEGORIES.map(c => { const ds = list.filter(d => d.category === c); if (!ds.length) return null; return (
              <div key={c}><p className="text-[11px] font-semibold text-mute uppercase tracking-wide px-2 pt-2 pb-1">{c}</p>
                {ds.map(d => { const ok = canAdd(page, d.type), I = d.icon; return (
                  <button key={d.type} disabled={!ok} onClick={() => { const id = add(page, d.type, at); if (id) onAdded(id); close() }} className="w-full flex items-center gap-2.5 px-2 h-9 rounded-lg text-sm text-left hover:bg-cream disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed">
                    <I size={15} className="text-forest" /><span className="flex-1">{d.name}</span>{!ok && <span className="text-[11px] text-mute">On page</span>}
                  </button>) })}
              </div>) })}
          </div>
        </div>
      )}
    </Menu>
  )
}

function Inserter({ page, at, onAdded }: { page: Page; at: number; onAdded: (id: string) => void }) {
  return (
    <div className="relative h-0 z-20 group/ins">
      <div className="absolute inset-x-0 -top-2.5 h-5 flex items-center justify-center opacity-0 group-hover/ins:opacity-100 focus-within:opacity-100 transition" data-chrome>
        <div className="absolute inset-x-3 h-0.5 bg-[#2f6fe4] rounded" />
        <QuickAdd page={page} at={at} onAdded={onAdded} trigger={(_, t) => <button aria-label="Add component here" onClick={t} className="relative size-6 rounded-full bg-[#2f6fe4] text-white grid place-items-center shadow cursor-pointer"><Plus size={14} /></button>} />
      </div>
    </div>
  )
}

function SortableBlock({ block, selected, onSelect }: { block: Block; selected: boolean; onSelect: (id: string | null) => void }) {
  const { portal } = useStore()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  const vis = shows(block, portal), rule = ruleLabel(block)
  return (
    <div ref={setNodeRef} data-block-id={block.id} style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0, scaleX: 1, scaleY: 1 }), transition, zIndex: isDragging ? 30 : undefined }}
      className={cx('relative group/blk', isDragging && 'opacity-80 shadow-2xl')}
      {...attributes} {...listeners} tabIndex={-1}
      onClickCapture={e => { if ((e.target as HTMLElement).closest('[data-chrome]')) return; e.preventDefault(); e.stopPropagation(); onSelect(block.id) }}>
      <div className={cx('transition', !vis && 'opacity-35 saturate-50')}><BlockView block={block} /></div>
      <div className={cx('pointer-events-none absolute inset-0 transition', selected ? 'ring-2 ring-inset ring-[#2f6fe4]' : 'group-hover/blk:ring-1 group-hover/blk:ring-inset group-hover/blk:ring-[#2f6fe4]/60')} />
      {(rule || !vis) && !selected && (
        <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 h-6 px-2 rounded-md text-[11px] font-semibold bg-white/95 text-ink shadow-sm pointer-events-none">
          {block.vis.hidden ? <EyeOff size={12} /> : <CalendarClock size={12} className="text-forest" />}{rule || 'Hidden'}{!vis && !block.vis.hidden && <span className="text-amber-700">· not shown now</span>}
        </span>
      )}
    </div>
  )
}

/**
 * The selected component's name and tools, drawn outside the device frame so they never cover the component.
 * Beside the phone when there is room; above or below the component on the desktop frame.
 */
function SelectionChrome({ wrap, page, selected, onSelect, device }: { wrap: React.RefObject<HTMLDivElement | null>; page: Page; selected: string | null; onSelect: (id: string | null) => void; device: Device }) {
  const { portal, edit } = useStore()
  const [pos, setPos] = useState<{ side: boolean; top: number; left: number; tagRight: number; tagTop: number; tagLeft: number } | null>(null)
  useEffect(() => {
    if (!selected) { setPos(null); return }
    let raf = 0, last = ''
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const w = wrap.current, el = w?.querySelector<HTMLElement>(`[data-block-id="${selected}"]`), root = el?.closest('.g-root')
      if (!w || !el || !root) { if (last !== 'none') { last = 'none'; setPos(null) } return }
      const c = w.getBoundingClientRect(), r = el.getBoundingClientRect(), f = root.getBoundingClientRect()
      if (r.bottom < f.top + 8 || r.top > f.bottom - 8) { if (last !== 'none') { last = 'none'; setPos(null) } return }
      const vt = Math.max(r.top, f.top) - c.top
      const side = c.right - f.right >= 60 && f.left - c.left >= 150
      const next = side
        ? { side, top: Math.min(vt, f.bottom - c.top - 200), left: f.right - c.left + 10, tagRight: c.right - f.left + 10, tagTop: vt, tagLeft: 0 }
        : (() => { const above = r.top - c.top - 38, t = above > f.top - c.top + 4 ? above : Math.min(r.bottom - c.top + 6, c.height - 40); return { side, top: t, left: Math.min(r.right, f.right) - c.left, tagRight: 0, tagTop: t, tagLeft: Math.max(r.left, f.left) - c.left } })()
      const key = JSON.stringify(next)
      if (key !== last) { last = key; setPos(next) }
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [selected, wrap, device])
  if (!selected || !pos) return null
  const global = selected === 'header' || selected === 'footer'
  const block = global ? (selected === 'header' ? portal.header : portal.footer) : page.blocks.find(b => b.id === selected)
  if (!block) return null
  const index = page.blocks.findIndex(b => b.id === selected)
  const def = DEF[block.type], synced = isSynced(portal), desktop = device === 'desktop'
  const rule = ruleLabel(block)
  const ch = (fn: (blocks: Block[]) => void) => edit(p => fn(p.pages.find(x => x.id === page.id)!.blocks))
  const tag = (
    <span className="inline-flex flex-col items-end gap-1 pointer-events-none">
      <span className="h-6 px-2 rounded-md text-[11px] font-semibold bg-[#2f6fe4] text-white inline-flex items-center whitespace-nowrap shadow-sm">
        {def.name}{global ? ' · every page' : ` · ${'ABC'[layoutOf(block, desktop)]}`}{!synced && !global && <span className="opacity-75 font-medium ml-1">{desktop ? 'desktop' : 'phone'}</span>}
      </span>
      {(rule || block.vis.hidden) && <span className="h-6 px-2 rounded-md text-[11px] font-semibold bg-white text-ink inline-flex items-center gap-1 whitespace-nowrap shadow-sm border border-line">{block.vis.hidden ? <EyeOff size={12} /> : <CalendarClock size={12} className="text-forest" />}{block.vis.hidden ? 'Hidden' : rule}</span>}
    </span>
  )
  const tools = !global && (
    <div data-chrome className={cx('flex gap-0.5 bg-white rounded-lg shadow-lg border border-line p-0.5 anim-pop', pos.side ? 'flex-col' : 'items-center')} onPointerDown={e => e.stopPropagation()}>
      <TB label="Move up" disabled={index === 0} onClick={() => ch(b => { [b[index - 1], b[index]] = [b[index], b[index - 1]] })}><ArrowUp size={14} /></TB>
      <TB label="Move down" disabled={index === page.blocks.length - 1} onClick={() => ch(b => { [b[index + 1], b[index]] = [b[index], b[index + 1]] })}><ArrowDown size={14} /></TB>
      {def.multi && <TB label="Duplicate" onClick={() => { const c = clone(block); c.id = uid('b'); ch(b => { b.splice(index + 1, 0, c) }); onSelect(c.id); toast('Component duplicated') }}><Copy size={14} /></TB>}
      <TB label={block.vis.hidden ? 'Show' : 'Hide'} onClick={() => ch(b => { b[index].vis.hidden = !b[index].vis.hidden })}>{block.vis.hidden ? <Eye size={14} /> : <EyeOff size={14} />}</TB>
      <TB label="Remove" danger onClick={() => { ch(b => { b.splice(index, 1) }); onSelect(null); toast(`${def.name} removed`) }}><Trash2 size={14} /></TB>
    </div>
  )
  if (pos.side) return <>
    <div className="absolute z-30" style={{ right: pos.tagRight, top: pos.tagTop }}>{tag}</div>
    {tools && <div className="absolute z-30" style={{ left: pos.left, top: pos.top }}>{tools}</div>}
  </>
  return (
    <div className="absolute z-30 flex items-center justify-between gap-2" style={{ left: pos.tagLeft, top: pos.tagTop, width: Math.max(0, pos.left - pos.tagLeft) }}>
      <span className="[&>span]:flex-row [&>span]:items-center">{tag}</span>{tools}
    </div>
  )
}

function TB({ label, children, onClick, disabled, danger }: { label: string; children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return <button aria-label={label} title={label} disabled={disabled} onClick={e => { e.stopPropagation(); onClick() }} className={cx('size-7 grid place-items-center rounded-md cursor-pointer disabled:opacity-30', danger ? 'text-red-700 hover:bg-red-50' : 'text-ink/75 hover:bg-cream')}>{children}</button>
}

function BuilderBody({ page, selected, onSelect }: { page: Page; selected: string | null; onSelect: (id: string | null) => void }) {
  const { edit } = useStore()
  const k = useFrameScale()
  // Components only ever move up or down: lock the horizontal axis.
  const unscale: Modifier = ({ transform }) => ({ ...transform, x: 0, y: transform.y / k })
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const end = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    edit(p => { const pg = p.pages.find(x => x.id === page.id)!; const from = pg.blocks.findIndex(b => b.id === e.active.id), to = pg.blocks.findIndex(b => b.id === e.over!.id); pg.blocks = arrayMove(pg.blocks, from, to) })
  }
  useEffect(() => { if (selected) document.querySelector(`[data-block-id="${selected}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [selected])
  if (!page.blocks.length) return (
    <div className="p-8 text-center">
      <div className="mx-auto size-14 rounded-2xl g-soft grid place-items-center"><FilePlus2 size={24} /></div>
      <h3 className="g-h text-[20px] mt-3">This page is empty</h3>
      <p className="text-[13px] g-mute mt-1">Add components from the library on the left, or start here.</p>
      <div className="mt-4 inline-block" data-chrome><QuickAdd page={page} at={0} onAdded={onSelect} trigger={(_, t) => <button onClick={t} className="g-btn sm"><Plus size={15} />Add component</button>} /></div>
    </div>
  )
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end} modifiers={[unscale]}>
      <SortableContext items={page.blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
        {page.blocks.map((b, i) => (
          <div key={b.id}>
            <Inserter page={page} at={i} onAdded={onSelect} />
            <SortableBlock block={b} selected={selected === b.id} onSelect={onSelect} />
          </div>
        ))}
        <Inserter page={page} at={page.blocks.length} onAdded={onSelect} />
        <div className="p-4 flex justify-center" data-chrome><QuickAdd page={page} at={page.blocks.length} onAdded={onSelect} trigger={(_, t) => <button onClick={t} className="h-9 px-4 rounded-full border-2 border-dashed border-black/15 text-[13px] font-medium g-mute hover:border-[#2f6fe4] hover:text-[#2f6fe4] inline-flex items-center gap-1.5 cursor-pointer"><Plus size={15} />Add component</button>} /></div>
      </SortableContext>
    </DndContext>
  )
}

export function SimControls() {
  const { portal, edit } = useStore()
  const b = portal.booking
  return (
    <Menu align="right" width={290} trigger={(open, t) => (
      <button onClick={t} aria-expanded={open} title="Viewing as" className="h-8 pl-2 pr-2 rounded-[9px] bg-white border border-line text-[13px] inline-flex items-center gap-1.5 hover:border-sage cursor-pointer whitespace-nowrap shrink min-w-0 max-w-[230px]">
        <UserRound size={14} className="text-forest shrink-0" /><span className="text-mute hidden 2xl:inline">Viewing as</span><b className="font-medium truncate hidden @[34rem]/tb:inline">{TIMING[b.stage]}</b><ChevronDown size={14} className="text-mute shrink-0" />
      </button>
    )}>
      {() => (
        <div className="p-2 space-y-3">
          <div><p className="text-[12px] font-medium text-mute mb-1.5">Stay stage</p>
            <div className="grid grid-cols-2 gap-1">{STAGES.map((s: Stage) => <button key={s} onClick={() => edit(p => { p.booking.stage = s })} className={cx('h-8 rounded-lg text-[12.5px] font-medium cursor-pointer', b.stage === s ? 'bg-forest text-white' : 'bg-cream hover:bg-forest-50')}>{TIMING[s]}</button>)}</div></div>
          <div className="space-y-2">
            {([['breakfast', 'Breakfast included'], ['upgrade', 'Room upgrade available'], ['checkedIn', 'Guest has checked in']] as const).map(([k, l]) => (
              <label key={k} className="flex items-center justify-between text-[13px]">{l}<Toggle size="sm" on={b[k]} onChange={v => edit(p => { p.booking[k] = v })} label={l} /></label>
            ))}
          </div>
          <p className="text-[11.5px] text-mute">Components with display rules show or hide as you change this.</p>
        </div>
      )}
    </Menu>
  )
}

/** Which properties use this portal, and which one the builder previews. Managed here, not on Studio home. */
function PropertiesMenu() {
  const { state, portal, set } = useStore()
  const props = state.properties || []
  const mine = props.filter(x => x.portalId === portal.id)
  const label = (id: string) => { const p = state.portals.find(x => x.id === id); return p ? (p.label || p.name) : '' }
  const preview = (x: Property) => set(s => { const p = s.portals.find(y => y.id === portal.id)!; p.name = x.name; p.location = x.location; p.phone = x.phone })
  return (
    <Menu width={320} trigger={(open, t) => (
      <button onClick={t} aria-expanded={open} title="Properties using this portal" className="h-8 pl-2.5 pr-2 rounded-[9px] bg-white border border-line text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-sage cursor-pointer whitespace-nowrap max-w-[190px]">
        <Building2 size={14} className="text-forest shrink-0" /><span className="truncate hidden @[47rem]/tb:inline">{portal.name}</span>{mine.length > 1 && <span className="text-[11px] text-mute">+{mine.length - 1}</span>}<ChevronDown size={14} className="text-mute shrink-0" />
      </button>
    )}>
      {() => (
        <div className="p-1">
          <p className="text-[11px] font-semibold text-mute uppercase tracking-wide px-1.5 pt-1 pb-2">Properties</p>
          <div className="space-y-1">
            {props.map(x => { const here = x.portalId === portal.id, viewing = here && x.name === portal.name; return (
              <div key={x.id} className={cx('flex items-center gap-2.5 rounded-lg px-2 py-2', viewing && 'bg-forest-50')}>
                <button disabled={!here} onClick={() => preview(x)} className="flex-1 min-w-0 text-left cursor-pointer disabled:cursor-default">
                  <b className="text-[13px] block truncate">{x.name}</b>
                  <span className="text-[11.5px] text-mute block truncate">{here ? (viewing ? 'Previewing now' : 'Tap to preview') : `Uses ${label(x.portalId)}`}</span>
                </button>
                <Toggle size="sm" on={here} label={`${x.name} uses this portal`} onChange={v => {
                  if (!v && state.portals.length < 2) { toast('Every property needs a portal. Create another portal from a template on Studio home first.'); return }
                  set(s => { const y = s.properties?.find(z => z.id === x.id); if (!y) return; y.portalId = v ? portal.id : (s.portals.find(p => p.id !== portal.id)?.id || portal.id) })
                  toast(v ? `${x.name} now uses this portal` : `${x.name} moved to ${label(state.portals.find(p => p.id !== portal.id)?.id || '')}`)
                }} />
              </div>) })}
          </div>
          <p className="text-[11.5px] text-mute px-1.5 pt-2 pb-1 leading-snug">Guests see their own property’s name, location and phone. Switch a property on to use this portal’s pages and design.</p>
        </div>
      )}
    </Menu>
  )
}

export function PageSelect({ pageId, setPage, onNew }: { pageId: string; setPage: (id: string) => void; onNew?: () => void }) {
  const { portal } = useStore()
  const page = portal.pages.find(p => p.id === pageId) || portal.pages[0]
  const I = iconFor(page.icon)
  return (
    <Menu width={240} trigger={(open, t) => (
      <button onClick={t} aria-expanded={open} className="h-8 pl-2.5 pr-2 rounded-[9px] bg-white border border-line text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-sage cursor-pointer whitespace-nowrap min-w-0 max-w-[180px]">
        <I size={14} className="text-forest shrink-0" /><span className="truncate hidden @[34rem]/tb:inline">{page.name}</span><ChevronDown size={14} className="text-mute shrink-0" />
      </button>
    )}>
      {close => <>
        {portal.pages.map(p => { const PI = iconFor(p.icon); return <MenuItem key={p.id} active={p.id === page.id} icon={<PI size={15} />} onClick={() => { setPage(p.id); close() }}>{p.name}{p.disabled ? <span className="text-[11px] text-amber-700 ml-1.5">disabled</span> : !p.inNav && <span className="text-[11px] text-mute ml-1.5">not in nav</span>}</MenuItem> })}
        {onNew && <><div className="h-px bg-line my-1" /><MenuItem icon={<Plus size={15} />} onClick={() => { onNew(); close() }}>New page</MenuItem></>}
      </>}
    </Menu>
  )
}

export const DEVICES: Record<Device, { w: number; h: number; label: string }> = {
  mobile: { w: 390, h: 844, label: 'Mobile · 390 × 844' },
  desktop: { w: 1440, h: 900, label: 'Desktop · 1440 × 900' },
}
const ScaleCtx = createContext(1)
export const useFrameScale = () => useContext(ScaleCtx)

/** A device at a fixed, standard size, scaled down (never up) to fit the space it's given. */
export function DeviceFrame({ device, children }: { device: Device; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [avail, setAvail] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setAvail({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  const d = DEVICES[device]
  const bezel = device === 'mobile' ? 20 : 0, chrome = device === 'mobile' ? 0 : 36
  const W = d.w + bezel, H = d.h + bezel + chrome
  const k = avail.w ? Math.min(1, avail.w / W, (avail.h - 26) / H) : 0
  return (
    <div ref={box} className="w-full h-full min-h-0 flex flex-col items-center">
      <div style={{ width: W * k, height: H * k }} className="relative shrink-0">
        <div style={{ width: W, height: H, transform: `scale(${k})` }} className="absolute left-0 top-0 origin-top-left">
          <ScaleCtx.Provider value={k || 1}>
            {device === 'mobile'
              ? <div className="w-full h-full rounded-[44px] bg-[#151816] p-[10px] shadow-[0_30px_60px_-20px_#1d262155]"><div className="h-full rounded-[34px] overflow-hidden bg-white relative">{children}</div></div>
              : (
                <div className="w-full h-full rounded-xl bg-white shadow-[0_30px_60px_-24px_#1d262140] border border-line overflow-hidden flex flex-col">
                  <div className="h-9 shrink-0 bg-[#f1f0ea] flex items-center gap-1.5 px-3 border-b border-line"><i className="size-2.5 rounded-full bg-[#e2786c]" /><i className="size-2.5 rounded-full bg-[#e8c062]" /><i className="size-2.5 rounded-full bg-[#7fbf73]" /><span className="ml-3 h-6 flex-1 max-w-sm rounded-md bg-white text-[11.5px] text-mute grid place-items-center">mehmaaan.in/c/7KQ2MX</span></div>
                  <div className="flex-1 min-h-0">{children}</div>
                </div>
              )}
          </ScaleCtx.Provider>
        </div>
      </div>
      {k > 0 && <p className="text-[11.5px] text-mute mt-2 shrink-0">{d.label} · {Math.round(k * 100)}%</p>}
    </div>
  )
}

/** Phone and desktop share one layout per component (synced) or each keeps its own. */
function SyncMenu({ device }: { device: Device }) {
  const { portal, edit } = useStore()
  const synced = isSynced(portal), diffs = synced ? 0 : layoutDiffs(portal)
  const opt = (on: boolean, title: string, text: string, fn: () => void, close: () => void) => (
    <button onClick={() => { fn(); close() }} className={cx('w-full flex gap-2.5 text-left px-2.5 py-2 rounded-lg cursor-pointer hover:bg-cream', on && 'bg-forest-50')}>
      <span className="w-4 pt-0.5 shrink-0 text-forest">{on && <Check size={15} />}</span>
      <span><span className="block text-[13px] font-semibold text-ink">{title}</span><span className="block text-xs text-mute leading-snug mt-0.5">{text}</span></span>
    </button>
  )
  return (
    <Menu align="right" width={300} trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} title="Sync phone and desktop layouts"
        aria-label={synced ? 'Layouts synced across phone and desktop' : 'Separate phone and desktop layouts'}
        className={cx('size-8 grid place-items-center rounded-lg border cursor-pointer', synced ? 'border-line bg-white text-ink hover:bg-cream' : 'border-forest/40 bg-forest-50 text-forest')}>
        {synced ? <RefreshCw size={15} /> : <RefreshCwOff size={15} />}
      </button>
    )}>
      {close => <>
        <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-mute">Phone and desktop layouts</p>
        {opt(synced, 'Synced', 'One layout per component, used on phones and desktops.', () => { if (!synced) edit(p => syncLayouts(p, device)) }, close)}
        {opt(!synced, 'Separate', 'Pick a different layout for phone and desktop. Switch the device at the top to edit each.', () => { if (synced) edit(p => unsyncLayouts(p)) }, close)}
        {!synced && <p className="px-2.5 pt-1.5 pb-1 text-xs text-mute leading-snug border-t border-line mt-1">{diffs ? `${diffs} component${diffs === 1 ? '' : 's'} differ now. ` : ''}Syncing keeps the {device === 'desktop' ? 'desktop' : 'phone'} layouts you are viewing.</p>}
      </>}
    </Menu>
  )
}

export function BuilderCanvas({ pageId, setPage, selected, onSelect, device, setDevice, onNewPage, onPreview, onPublish }: { pageId: string; setPage: (id: string) => void; selected: string | null; onSelect: (id: string | null) => void; device: Device; setDevice: (d: Device) => void; onNewPage: () => void; onPreview: () => void; onPublish: () => void }) {
  const { portal } = useStore()
  const page = useMemo(() => portal.pages.find(p => p.id === pageId) || portal.pages[0], [portal, pageId])
  const wrap = useRef<HTMLDivElement>(null)
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="@container/tb h-12 shrink-0 flex items-center gap-1 @[34rem]/tb:gap-2 px-3 border-b border-line bg-cream/80 [&>*]:shrink-0 [&>button]:shrink-0">
        <PageSelect pageId={page.id} setPage={id => { setPage(id); onSelect(null) }} onNew={onNewPage} />
        <PropertiesMenu />
        {page.disabled ? <span title="Guests can’t open this page" className="h-6 px-2 inline-flex items-center rounded-full bg-amber-50 text-amber-800 text-[11.5px] font-medium whitespace-nowrap">Disabled</span> : <span className="text-xs text-mute hidden 2xl:inline whitespace-nowrap">{page.blocks.length} component{page.blocks.length === 1 ? '' : 's'}</span>}
        <span className="flex-1" />
        <SimControls />
        <SyncMenu device={device} />
        <Segmented value={device} onChange={setDevice} options={[['mobile', <><Smartphone size={14} /><span className="sr-only">Mobile</span></>], ['desktop', <><Monitor size={14} /><span className="sr-only">Desktop</span></>]]} />
        <span className="w-px h-6 bg-line mx-0.5 shrink-0 hidden @[34rem]/tb:block" />
        <button onClick={onPreview} title="Preview as a guest" aria-label="Preview" className="h-8 px-3 shrink-0 whitespace-nowrap rounded-lg border border-line bg-white text-ink text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-cream cursor-pointer"><Eye size={15} className="shrink-0" /><span className="hidden @[30rem]/tb:inline">Preview</span></button>
        <button onClick={onPublish} aria-label="Publish" className="relative h-8 px-3 shrink-0 whitespace-nowrap rounded-lg bg-forest text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-forest/90 cursor-pointer"><Rocket size={15} className="shrink-0" /><span className="hidden @[30rem]/tb:inline">Publish</span>
          {portal.published && portal.changedSincePublish && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-amber-500 ring-2 ring-cream" title="Unpublished changes" />}</button>
      </div>
      <div ref={wrap} className="flex-1 min-h-0 p-5 relative" onClick={e => { if (!(e.target as HTMLElement).closest('.g-root, [data-chrome]')) onSelect(null) }}>
        <DeviceFrame device={device}>
          <GuestShell portal={portal} pageId={page.id} go={id => { setPage(id); onSelect(null) }} mode="builder" desktop={device === 'desktop'} pick={{ selected, onSelect }}>
            <BuilderBody page={page} selected={selected} onSelect={onSelect} />
          </GuestShell>
        </DeviceFrame>
        <SelectionChrome wrap={wrap} page={page} selected={selected} onSelect={onSelect} device={device} />
      </div>
    </div>
  )
}
