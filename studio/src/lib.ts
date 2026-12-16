import type { Block, Condition, Portal, Stage, Theme, Timing } from './types'

export const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 9)
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** Unsplash photo by id. The guest preview falls back to an illustration if it can't load. */
export const un = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`

export const TIMING: Record<Timing, string> = {
  always: 'Always visible', before_arrival: 'Before arrival', during_stay: 'During stay',
  after_checkout: 'After checkout',
}
export const STAGES: Stage[] = ['before_arrival', 'during_stay', 'after_checkout']
/** Guests get a bottom bar with at most this many pages. */
export const NAV_MAX = 5
export const CONDITION: Record<Condition, string> = {
  none: 'No condition', breakfast_included: 'Breakfast included', breakfast_not_included: 'Breakfast not included',
  upgrade_available: 'Room upgrade available', service_enabled: 'Service is enabled', checked_in: 'Guest has checked in',
}

export function serviceEnabled(b: Block, p: Portal) {
  if (b.type === 'buffet') return p.dining.buffet.enabled && p.dining.buffet.sessions.length > 0
  if (b.type === 'menu') return p.dining.ordering.enabled
  if (b.content.items) return b.content.items.some(i => i.available !== false)
  return true
}

/** Whether a block shows for the sample guest right now. */
export function shows(b: Block, p: Portal): boolean {
  const g = p.booking
  if (b.vis.hidden) return false
  if (b.vis.timing !== 'always' && b.vis.timing !== g.stage) return false
  switch (b.vis.condition) {
    case 'breakfast_included': return g.breakfast
    case 'breakfast_not_included': return !g.breakfast
    case 'upgrade_available': return g.upgrade
    case 'checked_in': return g.checkedIn
    case 'service_enabled': return serviceEnabled(b, p)
    default: return true
  }
}

export function ruleLabel(b: Block) {
  if (b.vis.hidden) return 'Hidden'
  const parts = [] as string[]
  if (b.vis.timing !== 'always') parts.push(TIMING[b.vis.timing])
  if (b.vis.condition !== 'none') parts.push('if ' + CONDITION[b.vis.condition].toLowerCase())
  return parts.join(' · ')
}

export const fill = (s: string | undefined, p: Portal) =>
  (s || '').replace(/\{guest_name\}/g, p.booking.guest).replace(/\{property\}/g, p.name).replace(/\{room\}/g, p.booking.room).replace(/\{city\}/g, p.location.split(',')[0].trim())

export const fdate = (iso: string) => {
  const d = new Date(iso + 'T00:00')
  return isNaN(+d) ? iso : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}
export const nights = (a: string, b: string) => Math.max(1, Math.round((+new Date(b) - +new Date(a)) / 864e5))
export const ago = (t: number) => {
  const s = (Date.now() - t) / 1000
  if (s < 50) return 'just now'
  if (s < 3600) return Math.round(s / 60) + ' min ago'
  if (s < 86400) return Math.round(s / 3600) + ' h ago'
  return Math.round(s / 86400) + ' d ago'
}

/** Reads an image file, scales it down and returns a JPEG data URL. */
export function readImage(file: File, max = 1000, type = 'image/jpeg'): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onerror = rej
    r.onload = () => {
      const img = new Image()
      img.onerror = rej
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        const out = c.toDataURL(type, type === 'image/jpeg' ? 0.8 : 0.9)
        res(out.startsWith('data:' + type) ? out : c.toDataURL('image/jpeg', 0.85))
      }
      img.src = r.result as string
    }
    r.readAsDataURL(file)
  })
}

/** Whether this page may be switched on in the bottom navigation. */
export const navFull = (p: Portal, pageId?: string) => p.pages.filter(x => x.inNav && !x.disabled && x.id !== pageId).length >= NAV_MAX
export const NAV_FULL_MSG = `The bottom bar holds up to ${NAV_MAX} pages. Remove one first.`

/** The layout a block uses on this device (phone and desktop can differ when layouts are not synced). */
export const layoutOf = (b: Block, desktop: boolean): 0 | 1 | 2 => desktop && b.layoutDesktop != null ? b.layoutDesktop : b.layout
export const headerOf = (t: Theme, desktop: boolean) => desktop && t.headerDesktop ? t.headerDesktop : t.header
export const isSynced = (p: Portal) => p.layoutSync !== false
/** Turn sync back on, keeping the phone or the desktop layouts everywhere. */
export function syncLayouts(p: Portal, keep: 'mobile' | 'desktop') {
  const all = [p.header, p.footer, ...p.pages.flatMap(pg => pg.blocks)]
  for (const b of all) { if (keep === 'desktop' && b.layoutDesktop != null) b.layout = b.layoutDesktop; delete b.layoutDesktop }
  if (keep === 'desktop' && p.theme.headerDesktop) p.theme.header = p.theme.headerDesktop
  delete p.theme.headerDesktop; delete p.layoutSync
}
/** Turn sync off: both devices start from today's layouts. */
export function unsyncLayouts(p: Portal) {
  for (const b of [p.header, p.footer, ...p.pages.flatMap(pg => pg.blocks)]) b.layoutDesktop = b.layout
  p.theme.headerDesktop = p.theme.header; p.layoutSync = false
}
/** How many components look different on phone and desktop. */
export const layoutDiffs = (p: Portal) => [p.footer, ...p.pages.flatMap(pg => pg.blocks)].filter(b => b.layoutDesktop != null && b.layoutDesktop !== b.layout).length + (p.theme.headerDesktop && p.theme.headerDesktop !== p.theme.header ? 1 : 0)

export const portalLabel = (p: Portal) => p.label || p.name
