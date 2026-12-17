import type { Block, BlockType, Content, Dining, FoodItem, Page, Portal, Theme , Property } from '../types'
import { DEF } from './registry'
import { uid, un } from '../lib'

export const PRESETS: Record<'forest' | 'coastal' | 'minimal' | 'terracotta' | 'monsoon' | 'heritage' | 'desert' | 'himalaya' | 'tea' | 'midnight', { name: string; desc: string; theme: Theme }> = {
  forest: { name: 'Forest', desc: 'Premium green and cream', theme: { preset: 'forest', logo: '', brand: '#244D39', secondary: '#91A88F', bg: '#F8F7F2', font: 'classic', button: 'rounded', radius: 14, header: 'solid' } },
  coastal: { name: 'Coastal', desc: 'Ocean blue and white', theme: { preset: 'coastal', logo: '', brand: '#1F5F8B', secondary: '#8EC5E0', bg: '#F4F8FB', font: 'clean', button: 'pill', radius: 18, header: 'transparent' } },
  minimal: { name: 'Minimal', desc: 'Neutral beige and charcoal', theme: { preset: 'minimal', logo: '', brand: '#2D2A26', secondary: '#C9B79C', bg: '#F3EFE8', font: 'modern', button: 'square', radius: 6, header: 'minimal' } },
  terracotta: { name: 'Terracotta', desc: 'Warm clay and sand', theme: { preset: 'terracotta', logo: '', brand: '#9A4A2F', secondary: '#E3B68A', bg: '#FBF6F0', font: 'warm', button: 'rounded', radius: 12, header: 'solid' } },
  monsoon: { name: 'Monsoon', desc: 'Deep teal and mist', theme: { preset: 'monsoon', logo: '', brand: '#155E63', secondary: '#A7D3CF', bg: '#F2F7F6', font: 'clean', button: 'pill', radius: 16, header: 'transparent' } },
  heritage: { name: 'Heritage', desc: 'Royal maroon and gold', theme: { preset: 'heritage', logo: '', brand: '#6E1F2B', secondary: '#D9A441', bg: '#FBF7F0', font: 'classic', button: 'square', radius: 4, header: 'solid' } },
  desert: { name: 'Desert', desc: 'Sandstone and camel', theme: { preset: 'desert', logo: '', brand: '#8B5E34', secondary: '#E6CBA8', bg: '#FAF5EC', font: 'warm', button: 'rounded', radius: 10, header: 'solid' } },
  himalaya: { name: 'Himalaya', desc: 'Slate blue and snow', theme: { preset: 'himalaya', logo: '', brand: '#2F4858', secondary: '#9FB8C8', bg: '#F5F7F8', font: 'modern', button: 'rounded', radius: 12, header: 'transparent' } },
  tea: { name: 'Tea estate', desc: 'Olive leaf and fresh green', theme: { preset: 'tea', logo: '', brand: '#4E6B2E', secondary: '#C8D5A3', bg: '#F7F8F0', font: 'classic', button: 'pill', radius: 18, header: 'minimal' } },
  midnight: { name: 'Midnight', desc: 'Navy and brass', theme: { preset: 'midnight', logo: '', brand: '#1E2A44', secondary: '#C9A86A', bg: '#F6F5F1', font: 'modern', button: 'square', radius: 6, header: 'solid' } },
}

export function makeBlock(type: BlockType, content: Partial<Content> = {}, layout: 0 | 1 | 2 = 0, vis: Partial<Block['vis']> = {}): Block {
  return {
    id: uid('b'), type, layout,
    content: { ...DEF[type].defaults(), ...content },
    design: { bg: '', text: '' },
    vis: { hidden: false, timing: 'always', condition: 'none', ...vis },
  }
}

const food = (name: string, price: number, image: string, desc: string, veg = true, o: Partial<FoodItem> = {}): FoodItem =>
  ({ id: uid('f'), name, price, image, desc, veg, available: true, prep: 20, maxQty: 6, addOns: [], ...o })

export function seedDining(): Dining {
  return {
    buffet: {
      enabled: true,
      sessions: [
        { id: uid('s'), name: 'Valley breakfast', meal: 'Breakfast', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], start: '08:00', end: '10:30', location: 'The Verandah, ground floor',
          description: 'Breakfast is included in your stay. Fresh poha, dosa station, eggs to order, fruit and filter coffee.', images: [un('1525351484163-7529414344d8')],
          mode: 'included', priceAdult: 0, priceChild: 0, plans: ['Bed & breakfast', 'Half board', 'Full board'], reservation: false, capacity: 0, contact: 'Ext. 9' },
        { id: uid('s'), name: 'Saturday dinner buffet', meal: 'Dinner', days: ['Sat'], start: '19:30', end: '22:30', location: 'Poolside lawn',
          description: 'Live tandoor, Maharashtrian thali counter and desserts under the stars.', images: [un('1555396273-367ea4eb4db5')],
          mode: 'paid', priceAdult: 899, priceChild: 449, plans: ['Room only', 'Bed & breakfast', 'Half board'], reservation: true, capacity: 60, contact: '+91 98200 11223' },
      ],
    },
    ordering: {
      enabled: true, name: 'The Verandah Kitchen', description: 'Home-style Indian and continental, cooked to order.', open: '07:00', close: '23:00',
      inRoom: true, pickup: true, minOrder: 300, instructions: 'In-room dining is billed to your room. Tell us about allergies in the note.',
      categories: [
        { id: uid('c'), name: 'All-day breakfast', items: [
          food('Kanda poha', 220, un('1606491956689-2ea866880c84'), 'Flattened rice, onion, peanuts, lemon and sev', true, { prep: 15 }),
          food('Masala omelette', 260, un('1525351484163-7529414344d8'), 'Three eggs, green chilli, coriander, buttered toast', false, { prep: 15 }),
        ] },
        { id: uid('c'), name: 'Mains', items: [
          food('Paneer butter masala', 420, un('1631452180519-c014fe946bc7'), 'Cottage cheese in a creamy tomato gravy', true, { addOns: [{ id: uid('a'), name: 'Butter naan', price: 70 }, { id: uid('a'), name: 'Jeera rice', price: 160 }] }),
          food('Chicken biryani', 520, un('1563379091339-03b21ab4a4f8'), 'Dum-cooked basmati, raita and salan', false, { prep: 30 }),
          food('Dal tadka & rice', 320, un('1546833999-b9f581a1996d'), 'Yellow dal tempered with ghee and garlic', true),
        ] },
        { id: uid('c'), name: 'Snacks & drinks', items: [
          food('Vada pav (2 pcs)', 160, un('1606491956689-2ea866880c84'), 'Lonavala’s favourite, with garlic chutney', true, { prep: 10 }),
          food('Masala chai', 90, un('1571934811356-5cc061b6821f'), 'Brewed with ginger and cardamom', true, { prep: 5 }),
          food('Chikki platter', 180, un('1551024601-bec78aea704b'), 'Local peanut and sesame chikki', true, { prep: 5, available: false }),
        ] },
      ],
    },
  }
}

const P = (name: string, icon: string, blocks: Block[], id = uid('p'), inNav = true): Page => ({ id, name, icon, inNav, blocks })

export function palmRetreat(): Portal {
  const pages: Page[] = [
    P('Home', 'home', [], 'home'),
    P('Dining', 'utensils', [makeBlock('hero', { title: 'Food & dining', subtitle: 'The Verandah Kitchen', description: 'Breakfast with a view, room service till 11 PM, and a Saturday buffet by the pool.', image: un('1414235077428-338989a2e8c0'), showLogo: false, cta: '', ctaAction: 'none' }, 2), makeBlock('buffet', {}, 0), makeBlock('menu', {}, 0)], 'dining'),
    P('Facilities', 'building', [makeBlock('breadcrumb', { show: { title: false } }, 0), makeBlock('facilities', {}, 2), makeBlock('gallery', {}, 2)], 'facilities'),
    P('Room Directory', 'book', [makeBlock('directory', { title: 'Room directory' }, 1)], 'directory'),
    P('Experiences', 'mountain', [makeBlock('experiences', {}, 2), makeBlock('partners', {}, 1)], 'experiences', false),
    P('Transportation', 'car', [makeBlock('transfers', {}, 0), makeBlock('trip', {}, 0), makeBlock('rentals', {}, 0)], 'transport', false),
    P('Guest Assistance', 'concierge', [makeBlock('assistance', {}, 1)], 'assistance'),
  ]
  pages[0].blocks = [
    makeBlock('announcement', { title: 'Saturday buffet by the pool, ₹899 per person', description: '', cta: 'Reserve', ctaAction: 'page:dining' }, 1, { timing: 'during_stay' }),
    makeBlock('hero', {}, 0),
    makeBlock('promo', {}, 0),
    makeBlock('booking', {}, 0),
    makeBlock('quicknav', { items: [
      { id: uid('i'), title: 'Dining', icon: 'utensils', link: 'page:dining' },
      { id: uid('i'), title: 'Facilities', icon: 'pool', link: 'page:facilities' },
      { id: uid('i'), title: 'Experiences', icon: 'mountain', link: 'page:experiences' },
      { id: uid('i'), title: 'Transport', icon: 'cab', link: 'page:transport' },
      { id: uid('i'), title: 'Wi-Fi & info', icon: 'wifi', link: 'page:directory' },
      { id: uid('i'), title: 'Need help', icon: 'concierge', link: 'page:assistance' },
    ] }, 0),
    makeBlock('upgrade', {}, 0, { condition: 'upgrade_available' }),
    makeBlock('menu', { title: 'Hungry?', subtitle: 'Chef’s picks, delivered to your room' }, 1),
    makeBlock('experiences', {}, 1),
    makeBlock('facilities', {}, 1),
    makeBlock('assistance', {}, 0, { condition: 'checked_in' }),
    ...afterStay(),
    makeBlock('feedback', {}, 1, { timing: 'after_checkout' }),
  ]
  return {
    id: 'palm', migrated: ['partners', 'dec17', 'afterstay'], label: 'Palm Stays · Resort', name: 'Palm Retreat', location: 'Lonavala, Maharashtra', phone: '+91 98200 11223', template: 'resort',
    theme: { ...PRESETS.forest.theme }, pages, dining: seedDining(),
    booking: { guest: 'Riya', fullName: 'Riya Sharma', room: '204', roomType: 'Garden Room', checkIn: isoDay(0), checkOut: isoDay(3), guests: 2, code: '7KQ2MX',
      stage: 'during_stay', breakfast: true, upgrade: true, checkedIn: true },
    published: { at: Date.now() - 2 * 864e5, version: 3 }, changedSincePublish: true,
    header: chromeBlock('header'), footer: chromeBlock('footer'),
  }
}

/** Header and footer: one each per portal, shown on every page. */
/** Thank-you note, book again and sister properties: shown once the guest has checked out. */
export const afterStay = () => [
  makeBlock('thanks', {}, 0, { timing: 'after_checkout' }),
  makeBlock('rebook', {}, 1, { timing: 'after_checkout' }),
  makeBlock('explore', {}, 1, { timing: 'after_checkout' }),
]

export function chromeBlock(type: 'header' | 'footer'): Block {
  const b = makeBlock(type); b.id = type; return b
}

export function isoDay(n: number) {
  const d = new Date(); d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const TEMPLATES = [
  { id: 'resort', name: 'Resort', desc: 'Every component: dining, experiences, upgrades, transport', image: un('1566073771259-6a8506099945', 600), pages: 7 },
  { id: 'homestay', name: 'Homestay', desc: 'Warm and simple: welcome, house guide, home-cooked meals', image: un('1470770841072-f978cf4d019e', 600), pages: 3 },
  { id: 'boutique', name: 'Boutique hotel', desc: 'Coastal look with in-room dining and transfers', image: un('1571896349842-33c89424de2d', 600), pages: 4 },
] as const

export function fromTemplate(tpl: string, name: string, location: string): Portal {
  const base = palmRetreat()
  base.id = uid('pt'); base.name = name || 'New property'; base.location = location; base.template = tpl
  base.published = null; base.changedSincePublish = true
  const sub = '{property} · {city}'
  base.pages.forEach(pg => pg.blocks.forEach(b => { if (b.type === 'hero' && pg.id === 'home') b.content.subtitle = sub }))
  if (tpl === 'homestay') {
    base.theme = { ...PRESETS.minimal.theme }
    base.dining.buffet.enabled = false
    base.dining.ordering.name = 'Home kitchen'
    base.dining.ordering.description = 'Home-cooked meals made by our family. Order two hours ahead.'
    base.pages = [
      P('Home', 'home', [makeBlock('hero', { subtitle: sub, image: un('1470770841072-f978cf4d019e') }, 2), makeBlock('promo', {}, 1), makeBlock('booking', {}, 2), makeBlock('directory', { title: 'House guide' }, 1), makeBlock('menu', { title: 'Meals at home', subtitle: 'Order two hours ahead' }, 1), makeBlock('assistance', {}, 2), ...afterStay(), makeBlock('feedback', {}, 0, { timing: 'after_checkout' })], 'home'),
      P('Dining', 'utensils', [makeBlock('menu', { title: 'Home kitchen', subtitle: '' }, 0)], 'dining'),
      P('Around us', 'compass', [makeBlock('experiences', { title: 'Things to do nearby' }, 2), makeBlock('rentals', {}, 2), makeBlock('partners', { title: 'Nearby places' }, 0)], 'experiences'),
    ]
  }
  if (tpl === 'boutique') {
    base.theme = { ...PRESETS.coastal.theme }
    base.dining.buffet.sessions = base.dining.buffet.sessions.slice(0, 1)
    base.pages = [
      P('Home', 'home', [makeBlock('hero', { subtitle: sub, image: un('1571896349842-33c89424de2d') }, 1), makeBlock('promo', {}, 0), makeBlock('booking', {}, 1), makeBlock('quicknav', { items: base.pages[0].blocks.find(b => b.type === 'quicknav')!.content.items!.filter(i => !/experiences|assistance/.test(i.link || '')) }, 1), makeBlock('upgrade', {}, 1, { timing: 'before_arrival' }), makeBlock('menu', {}, 2), makeBlock('gallery', {}, 1)], 'home'),
      P('Dining', 'utensils', [makeBlock('buffet', {}, 1), makeBlock('menu', {}, 0)], 'dining'),
      P('Transportation', 'car', [makeBlock('transfers', {}, 1), makeBlock('trip', {}, 1)], 'transport'),
      P('Room Directory', 'book', [makeBlock('directory', {}, 0)], 'directory'),
    ]
  }
  return base
}

export const BRAND = 'Palm Stays'
export const seedProperties = (): Property[] => [
  { id: 'prop-palm', name: 'Palm Retreat', location: 'Lonavala, Maharashtra', phone: '+91 98200 11223', portalId: 'palm' },
  { id: 'prop-bay', name: 'Palm Bay Villa', location: 'Alibaug, Maharashtra', phone: '+91 98200 44770', portalId: 'palm' },
  { id: 'prop-heights', name: 'Palm Heights', location: 'Mahabaleshwar, Maharashtra', phone: '+91 98200 55881', portalId: 'palm' },
]
export const seed = () => ({ portals: [palmRetreat()], currentId: 'palm', requests: seedRequests(), brand: BRAND, properties: seedProperties() })

function seedRequests() {
  const h = 36e5
  return [
    { id: uid('r'), portalId: 'palm', at: Date.now() - 0.4 * h, guest: 'Riya Sharma', room: '204', kind: 'Experience' as const, title: 'Tiger Point trek', detail: '2 guests · tomorrow 6:00 AM', amount: 2400, status: 'New' as const },
    { id: uid('r'), portalId: 'palm', at: Date.now() - 3 * h, guest: 'Kabir Malhotra', room: '112', kind: 'Room upgrade' as const, title: 'Valley View Suite', detail: '2 nights · from Garden Room', amount: 5000, status: 'Confirmed' as const },
    { id: uid('r'), portalId: 'palm', at: Date.now() - 5 * h, guest: 'Ananya Iyer', room: '308', kind: 'Food order' as const, title: '3 items · In-room dining', detail: 'Paneer butter masala, Butter naan ×2, Masala chai', amount: 720, status: 'Confirmed' as const },
    { id: uid('r'), portalId: 'palm', at: Date.now() - 2 * h, guest: 'Riya Sharma', room: '204', kind: 'Transport' as const, title: 'Palm Retreat → Tiger Point (return)', detail: 'Own trip · Tomorrow 6:00 AM · 2 guests · Sedan', amount: 900, status: 'Quoted' as const, quote: true },
    { id: uid('r'), portalId: 'palm', at: Date.now() - 20 * h, guest: 'Dev Patel', room: '115', kind: 'Transport' as const, title: 'Pune Airport (PNQ) → Palm Retreat', detail: 'Transfer · Fri 11:30 AM · 3 guests · Flight 6E 5321', amount: 3200, status: 'Confirmed' as const },
    { id: uid('r'), portalId: 'palm', at: Date.now() - 26 * h, guest: 'Meera Nair', room: '210', kind: 'Buffet' as const, title: 'Saturday dinner buffet', detail: '2 adults, 1 child', amount: 2247, status: 'Declined' as const },
  ]
}
