import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AppState, Portal } from './types'
import { seed, makeBlock, chromeBlock, BRAND, seedProperties, afterStay } from './data/seed'
import { clone, uid } from './lib'
import { toast } from './ui'


const KEY = 'mehmaaan-studio-v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.portals?.length) {
        for (const p of s.portals) {
          // "Before checkout" was folded into "During stay"; bottom navigation holds 5 pages.
          if ((p.booking.stage as string) === 'before_checkout') p.booking.stage = 'during_stay'
          let n = 0
          for (const pg of p.pages) {
            if (pg.inNav && ++n > 5) pg.inNav = false
            for (const b of pg.blocks) if ((b.vis.timing as string) === 'before_checkout') b.vis.timing = 'during_stay'
          }
        }
        // Older saves had one Dining and one Transport component: split them into the separate ones.
        for (const p of s.portals) for (const pg of p.pages) pg.blocks = pg.blocks.flatMap(b => {
          const t = b.type as string
          if (t === 'dining') return [
            ...(p.dining.buffet.enabled ? [makeBlock('buffet', {}, 0)] : []),
            ...(p.dining.ordering.enabled || !p.dining.buffet.enabled ? [makeBlock('menu', {}, 0)] : []),
          ]
          if (t === 'transport') return [makeBlock('transfers', {}, 0), makeBlock('trip', {}, 0), makeBlock('rentals', {}, 0)]
          return [b]
        })
        // Header and footer became components: add them to older saves.
        for (const p of s.portals) { p.header ||= chromeBlock('header'); p.footer ||= chromeBlock('footer') }
        // Portals are named by brand; properties are assigned to a portal.
        s.brand ||= BRAND
        if (!s.properties) {
          s.properties = s.portals.map(p => ({ id: uid('prop'), name: p.name, location: p.location, phone: p.phone, portalId: p.id }))
          if (s.portals.some(p => p.id === 'palm')) s.properties.push(...seedProperties().filter(x => x.id !== 'prop-palm' && !s.properties!.some(y => y.name === x.name)))
        }
        for (const p of s.portals) p.label ||= `${s.brand} · ${p.template ? p.template[0].toUpperCase() + p.template.slice(1) : 'Portal'}`
        for (const p of s.portals) for (const pg of p.pages) for (const b of pg.blocks) if (b.type === 'hero' && b.content.subtitle === 'Palm Retreat · Lonavala') b.content.subtitle = '{property} · {city}'
        // Local partners arrived later: give the sample property its partner list once.
        for (const p of s.portals) {
          const seen = (p.migrated ||= [])
          if (p.id === 'palm' && !seen.includes('partners')) {
            seen.push('partners')
            const pg = p.pages.find(x => x.id === 'experiences') || p.pages[0]
            if (!p.pages.some(x => x.blocks.some(b => b.type === 'partners'))) pg.blocks.push(makeBlock('partners', {}, 1))
          }
        }
        // 17 Dec: footer layouts reordered (two columns first), social links, header logo/name choice,
        // promo banners became a sliding list, and partner commissions.
        for (const p of s.portals) {
          const seen = (p.migrated ||= [])
          if (seen.includes('dec17')) continue
          seen.push('dec17')
          const f = p.footer, remap = { 0: 1, 1: 2, 2: 0 } as const
          f.layout = remap[f.layout]; if (f.layoutDesktop !== undefined) f.layoutDesktop = remap[f.layoutDesktop]
          f.content.social ||= { instagram: 'instagram.com/palmstays', facebook: 'facebook.com/palmstays', google: 'g.page/palmstays' }
          f.content.show = { ...(f.content.show || {}), socialNames: false }; delete f.content.show.credit
          const h = p.header.content
          h.brandMode ||= h.showLogo === false ? 'name' : 'both'
          if (h.show) delete h.show.name
          for (const pg of p.pages) for (const b of pg.blocks) {
            if (b.type === 'promo' && !b.content.items?.length) {
              const c = b.content, fresh = makeBlock('promo').content
              b.content = { ...fresh, items: [{ id: uid('i'), title: c.title || 'Offer', tag: c.subtitle, desc: c.description, image: c.image, extra: c.cta, link: c.ctaAction, available: true }, ...fresh.items!.slice(1)] }
            }
            if (b.type === 'partners') for (const i of b.content.items || []) if (i.offer && i.commission === undefined) i.commission = 10
          }
          const home = p.pages[0], pi = home.blocks.findIndex(b => b.type === 'promo'), hi = home.blocks.findIndex(b => b.type === 'hero')
          if (p.id === 'palm' && pi > hi + 1 && hi >= 0) { const [pr] = home.blocks.splice(pi, 1); home.blocks.splice(hi + 1, 0, pr) }
        }
        // 17 Dec: after-stay components (thank-you note, book again, other stays) on the sample portal's home page.
        for (const p of s.portals) {
          const seen = (p.migrated ||= [])
          if (p.id !== 'palm' || seen.includes('afterstay')) continue
          seen.push('afterstay')
          const home = p.pages[0]
          if (!home.blocks.some(b => b.type === 'thanks' || b.type === 'rebook' || b.type === 'explore')) {
            const fi = home.blocks.findIndex(b => b.type === 'feedback')
            home.blocks.splice(fi < 0 ? home.blocks.length : fi, 0, ...afterStay())
          }
        }
        return s
      }
    }
  } catch { /* storage blocked */ }
  return seed()
}

interface Ctx {
  state: AppState
  portal: Portal
  saving: 'saved' | 'saving'
  savedAt: number
  /** Mutate a copy of the whole state. */
  set: (fn: (s: AppState) => void) => void
  /** Mutate a copy of the current portal; marks it changed since publish. */
  edit: (fn: (p: Portal) => void) => void
  reset: () => void
}
const StoreCtx = createContext<Ctx>(null!)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const [saving, setSaving] = useState<'saved' | 'saving'>('saved')
  const [savedAt, setSavedAt] = useState(Date.now())
  const first = useRef(true)

  useEffect(() => {
    if (first.current) { first.current = false; return }
    setSaving('saving')
    const t = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { toast('Browser storage is full, so the last change wasn’t saved. Remove a few uploaded photos. (Prototype only; the real app stores images online.)') }
      setSaving('saved'); setSavedAt(Date.now())
    }, 450)
    return () => clearTimeout(t)
  }, [state])

  // Keep tabs (and the guest portal window) in step.
  useEffect(() => {
    const h = (e: StorageEvent) => { if (e.key === KEY && e.newValue) try { setState(JSON.parse(e.newValue)) } catch { /* ignore */ } }
    window.addEventListener('storage', h)
    return () => window.removeEventListener('storage', h)
  }, [])

  const set = useCallback((fn: (s: AppState) => void) => setState(s => { const n = clone(s); fn(n); return n }), [])
  const edit = useCallback((fn: (p: Portal) => void) => set(s => {
    const p = s.portals.find(x => x.id === s.currentId) || s.portals[0]
    fn(p); p.changedSincePublish = true
  }), [set])
  const reset = useCallback(() => setState(seed()), [])
  const portal = state.portals.find(p => p.id === state.currentId) || state.portals[0]

  return <StoreCtx.Provider value={{ state, portal, saving, savedAt, set, edit, reset }}>{children}</StoreCtx.Provider>
}

export const useStore = () => useContext(StoreCtx)

/** Guest details handed over by the web check-in flow (same browser, prototype only). */
export const HANDOFF_KEY = 'mehmaaan-studio-guest'
export function readHandoff(): Partial<Portal['booking']> | null {
  try { return JSON.parse(localStorage.getItem(HANDOFF_KEY) || 'null') } catch { return null }
}
