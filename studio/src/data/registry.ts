import type { LucideIcon } from 'lucide-react'
import {
  PanelTop, LayoutGrid, Megaphone, Images, Rows3, CalendarCheck, BookOpen, Building2, UtensilsCrossed, ArrowUpCircle,
  Mountain, Car, ConciergeBell, Handshake, Heart, CalendarHeart, MapPinned, BellRing, MessageSquareHeart, Soup, Route, Navigation, KeyRound, PanelTopOpen, PanelBottom, ChevronsRight,
} from 'lucide-react'
import type { BlockType, Content, Item } from '../types'
import { uid, un } from '../lib'

export type Thumb =
  | 'hero-full' | 'hero-split' | 'hero-compact' | 'grid' | 'hscroll' | 'list' | 'banner' | 'split' | 'strip'
  | 'carousel' | 'thumbs' | 'booking-row' | 'booking-card' | 'booking-split' | 'accordion' | 'compare'
  | 'tabs' | 'cards' | 'stack' | 'stars' | 'emoji' | 'form'

export type FieldKind = 'text' | 'textarea' | 'image' | 'cta' | 'align' | 'columns' | 'logo' | 'confirm'
export interface FieldDef { key: keyof Content; label: string; kind: FieldKind; hint?: string }
export type ItemField = 'title' | 'desc' | 'price' | 'unit' | 'image' | 'icon' | 'link' | 'tag' | 'available' | 'extra' | 'from' | 'to' | 'offer' | 'code' | 'phone' | 'url' | 'images' | 'commission'
export interface ItemsCfg { label: string; fields: ItemField[]; add: () => Item; extraLabel?: string; priceLabel?: string; tagLabel?: string; tagHint?: string }

export interface Def {
  type: BlockType
  name: string
  short: string
  desc: string
  icon: LucideIcon
  category: string
  multi: boolean
  layouts: [string, Thumb][]
  fields: FieldDef[]
  items?: ItemsCfg
  /** What a booking from this component is filed as in Requests */
  kind?: 'Experience' | 'Transport' | 'Room upgrade' | 'Assistance' | 'Service' | 'Partner' | 'Stay'
  defaults: () => Content
  /** Name of this component's action buttons, when the host can switch them off or disable them. */
  btn?: string
  /** Parts the host can switch on or off (stored in content.show). */
  parts?: [string, string][]
  /** Shown on every page (header, footer): one per portal, not per page. */
  global?: boolean
}

/** Default text on each component's action buttons. Hosts can change it (content.btnText). */
export const BTN_TEXT: Partial<Record<BlockType, string>> = {
  services: 'Request', experiences: 'Book', upgrade: 'Upgrade', transfers: 'Book', trip: 'Request fare', rentals: 'Rent',
  assistance: 'Request', partners: 'Reserve through us', menu: 'ADD', rebook: 'Request dates', explore: 'Request a stay',
}
export const btnText = (c: Content, type: BlockType) => c.btnText?.trim() || BTN_TEXT[type] || ''

export const CATEGORIES = [
  'Layout', 'Hospitality', 'Food & Dining', 'Rooms & Upgrades', 'Experiences', 'Transportation', 'Guest Assistance', 'Local & partners', 'After the stay', 'Engagement',
]

const T = (key: keyof Content, label: string, kind: FieldKind = 'text', hint?: string): FieldDef => ({ key, label, kind, hint })
const head = [T('title', 'Section title'), T('subtitle', 'Subtitle')]
const it = (title: string, o: Partial<Item> = {}): Item => ({ id: uid('i'), title, available: true, ...o })

export const DEFS: Def[] = [
  {
    type: 'hero', short: 'Hero', name: 'Hero / Welcome', desc: 'Greet the guest and set the tone', icon: PanelTop, category: 'Layout', multi: false,
    layouts: [['Cover', 'hero-full'], ['Image + text', 'hero-split'], ['Card overlap', 'hero-compact']],
    fields: [T('title', 'Heading', 'text', 'Use {guest_name} to greet the guest by name'), T('subtitle', 'Subtitle', 'text', '{property} and {city} fill in for each property'), T('description', 'Description', 'textarea'),
      T('image', 'Cover image', 'image'), T('cta', 'Button', 'cta'), T('align', 'Text alignment', 'align')],
    btn: 'Button',
    defaults: () => ({ title: 'Welcome, {guest_name}', subtitle: '{property} · {city}', description: 'Slow mornings, misty valleys and everything you need for your stay, in one place.', image: un('1566073771259-6a8506099945'), showLogo: true, cta: 'Explore your stay', ctaAction: 'page:dining', align: 'left' }),
  },
  {
    type: 'header', short: 'Header', name: 'Header', desc: 'Logo, name and quick buttons at the top of every page', icon: PanelTopOpen, category: 'Layout', multi: false, global: true,
    layouts: [['Solid bar', 'strip'], ['Over the hero', 'hero-full'], ['Minimal', 'list']],
    fields: [T('title', 'Name shown', 'text', 'Leave empty to use your brand name. {property} shows the property instead.')],
    parts: [['requests', 'My requests button'], ['call', 'Call button'], ['whatsapp', 'Floating WhatsApp button (bottom right)'], ['links', 'Page links (desktop)']],
    defaults: () => ({ title: '', brandMode: 'both', align: 'left', sticky: true, show: { requests: true, call: true, whatsapp: true, links: true } }),
  },
  {
    type: 'breadcrumb', short: 'Breadcrumb', name: 'Breadcrumb', desc: 'Shows where the guest is and leads back home', icon: ChevronsRight, category: 'Layout', multi: false,
    layouts: [['Trail', 'strip'], ['Back button', 'list'], ['Title band', 'banner']],
    fields: [T('title', 'Home label')],
    parts: [['title', 'Show page title']],
    defaults: () => ({ title: 'Home', show: { title: true } }),
  },
  {
    type: 'footer', short: 'Footer', name: 'Footer', desc: 'Contact, quick links and address at the bottom of every page', icon: PanelBottom, category: 'Layout', multi: false, global: true,
    layouts: [['Two columns', 'grid'], ['Centred', 'strip'], ['Compact', 'cards']],
    fields: [T('title', 'Address line', 'text', 'Leave empty to use the property name and location'), T('description', 'About line', 'textarea')],
    parts: [['call', 'Call button'], ['whatsapp', 'WhatsApp button'], ['directions', 'Directions button'], ['links', 'Quick links'], ['socialNames', 'Names next to social icons']],
    items: { label: 'Quick links', fields: ['title', 'link'], add: () => it('New link', { link: '' }) },
    defaults: () => ({ title: '', description: 'A quiet valley retreat, 5 minutes from Lonavala market.', show: { call: true, whatsapp: true, directions: true, links: true, socialNames: false }, social: { instagram: 'instagram.com/palmstays', facebook: 'facebook.com/palmstays', google: 'g.page/palmstays' }, items: [
      it('House rules', { link: 'page:directory' }), it('Dining', { link: 'page:dining' }), it('Need help', { link: 'page:assistance' }),
    ] }),
  },
  {
    type: 'quicknav', short: 'Quick nav', name: 'Quick navigation', desc: 'Shortcuts to pages and services', icon: LayoutGrid, category: 'Layout', multi: false,
    layouts: [['Icon grid', 'grid'], ['Scrolling cards', 'hscroll'], ['Compact list', 'list']],
    fields: [...head, T('columns', 'Columns', 'columns')],
    items: { label: 'Shortcuts', fields: ['title', 'icon', 'link'], add: () => it('New shortcut', { icon: 'star', link: '' }) },
    defaults: () => ({ title: 'Your stay', columns: 3, items: [] }),
  },
  {
    type: 'promo', short: 'Promo banner', name: 'Promotional banner', desc: 'One or more offers that slide sideways', icon: Megaphone, category: 'Layout', multi: true,
    layouts: [['Image banner', 'banner'], ['Split card', 'split'], ['Text strip', 'strip']],
    fields: [],
    parts: [['auto', 'Slide automatically']],
    items: { label: 'Banners', fields: ['title', 'tag', 'desc', 'image', 'extra', 'link', 'available'], tagLabel: 'Eyebrow', tagHint: 'Short line above the headline, such as 20% off this week', extraLabel: 'Button text (empty = no button)',
      add: () => it('New offer', { tag: '', desc: '', image: un('1540555700478-4be289fbecef'), extra: 'Know more', link: 'request' }) },
    defaults: () => ({ show: { auto: true }, items: [
      it('Couples spa evening', { tag: '20% off this week', desc: 'Two 60-minute aromatherapy massages with herbal tea, in our valley-view spa.', image: un('1544161515-4ab6ce6db874'), extra: 'Book now', link: 'request' }),
      it('Saturday poolside buffet', { tag: '₹899 per person', desc: 'Live grill, Maharashtrian specials and desserts by the pool, 7 to 10:30 PM.', image: un('1414235077428-338989a2e8c0'), extra: 'See timings', link: 'page:dining' }),
      it('Stay 3 nights, pay for 2', { tag: 'Come back soon', desc: 'Book your next stay directly with us and the third night is on the house.', image: un('1566073771259-6a8506099945'), extra: 'Call us', link: 'call' }),
    ] }),
  },
  {
    type: 'gallery', short: 'Gallery', name: 'Image gallery', desc: 'Show off the property', icon: Images, category: 'Layout', multi: true,
    layouts: [['Grid', 'grid'], ['Carousel', 'carousel'], ['Feature + thumbs', 'thumbs']],
    fields: head,
    items: { label: 'Photos', fields: ['image', 'title'], add: () => it('New photo', { image: un('1501785888041-af3ef285b470') }) },
    defaults: () => ({ title: 'Around the retreat', items: [
      it('Infinity pool', { image: un('1520250497591-112f2f40a3f4') }), it('Garden suites', { image: un('1582719478250-c89cae4dc85b') }),
      it('Valley mornings', { image: un('1470770841072-f978cf4d019e') }), it('The deck', { image: un('1571896349842-33c89424de2d') }),
    ] }),
  },
  {
    type: 'services', short: 'Services', name: 'Service cards', desc: 'Any paid or free service', icon: Rows3, category: 'Layout', multi: true, kind: 'Service',
    layouts: [['Two-column grid', 'grid'], ['Scrolling cards', 'hscroll'], ['List with thumbnails', 'list']],
    fields: head,
    items: { label: 'Services', fields: ['title', 'desc', 'price', 'unit', 'image', 'link', 'available'], add: () => it('New service', { price: 0, unit: '', link: 'request', image: un('1495474472287-4d71bcdd2085') }) },
    btn: 'Request buttons',
    defaults: () => ({ title: 'Make it special', subtitle: 'Little extras for your stay', items: [
      it('Birthday décor', { desc: 'Balloons, flowers and a cake in your room', price: 2499, image: un('1530103862676-de8c9debad1d'), link: 'request' }),
      it('Early check-in', { desc: 'Room ready from 10 AM', price: 1200, image: un('1590490360182-c33d57733427'), link: 'request' }),
      it('Late checkout', { desc: 'Keep your room until 3 PM', price: 1500, image: un('1611892440504-42a792e24d32'), link: 'request' }),
      it('Laundry', { desc: 'Same-day wash and fold', price: 60, unit: 'per item', image: un('1545173168-9f1947eebb7f'), link: 'request' }),
    ] }),
  },
  {
    type: 'booking', short: 'Booking', name: 'Room & booking summary', desc: 'Guest, room and stay dates', icon: CalendarCheck, category: 'Hospitality', multi: false,
    layouts: [['Compact row', 'booking-row'], ['Detailed card', 'booking-card'], ['Dates + room', 'booking-split']],
    fields: [T('title', 'Section title')],
    defaults: () => ({ title: 'Your booking' }),
  },
  {
    type: 'directory', short: 'Directory', name: 'Property directory', desc: 'Wi-Fi, rules, policies, contacts', icon: BookOpen, category: 'Hospitality', multi: false,
    layouts: [['Icon grid', 'grid'], ['Accordion', 'accordion'], ['Information list', 'list']],
    fields: head,
    items: { label: 'Entries', fields: ['title', 'icon', 'desc'], add: () => it('New entry', { icon: 'info', desc: '' }) },
    defaults: () => ({ title: 'Good to know', items: [
      it('Wi-Fi', { icon: 'wifi', desc: 'Network: PalmRetreat_Guest\nPassword: misty-valley-24' }),
      it('Check-in & out', { icon: 'clock', desc: 'Check-in from 2 PM. Check-out by 11 AM. Ask us about early or late timings.' }),
      it('House rules', { icon: 'shield', desc: 'Quiet hours 10 PM to 7 AM. No smoking indoors. Pets welcome on request.' }),
      it('Parking', { icon: 'parking', desc: 'Free covered parking next to reception. Valet on request.' }),
      it('Emergency', { icon: 'phone', desc: 'Reception (24×7): +91 98200 11223\nNearest hospital: Sanjeevani Hospital, 4 km' }),
      it('Facilities', { icon: 'building', desc: 'Pool 7 AM–8 PM, gym 6 AM–10 PM, spa 10 AM–8 PM, restaurant 7 AM–11 PM.' }),
    ] }),
  },
  {
    type: 'facilities', short: 'Facilities', name: 'Facility directory', desc: 'Pool, gym, spa and more', icon: Building2, category: 'Hospitality', multi: false,
    layouts: [['Image grid', 'grid'], ['Scrolling cards', 'hscroll'], ['Detailed list', 'list']],
    fields: head,
    items: { label: 'Facilities', fields: ['title', 'desc', 'image', 'extra'], extraLabel: 'Timings', add: () => it('New facility', { desc: '', extra: '', image: un('1576013551627-0cc20b96c2a7') }) },
    defaults: () => ({ title: 'Facilities', subtitle: 'Open to all in-house guests', items: [
      it('Infinity pool', { desc: 'Heated pool overlooking the valley', extra: '7 AM – 8 PM', image: un('1520250497591-112f2f40a3f4') }),
      it('Fitness studio', { desc: 'Cardio, free weights and yoga mats', extra: '6 AM – 10 PM', image: un('1534438327276-14e5300c3a48') }),
      it('Sahyadri Spa', { desc: 'Ayurvedic and aromatherapy treatments', extra: '10 AM – 8 PM', image: un('1540555700478-4be289fbecef') }),
      it('Games room', { desc: 'Table tennis, carrom, board games', extra: '9 AM – 11 PM', image: un('1611195974226-a6a9be9dd763') }),
    ] }),
  },
  {
    type: 'buffet', short: 'Buffet', name: 'Buffet', desc: 'Buffet timings, menu and prices', icon: Soup, category: 'Food & Dining', multi: false, kind: 'Service',
    layouts: [['Session cards', 'cards'], ['Day schedule', 'list'], ['Feature banner', 'banner']],
    fields: head,
    defaults: () => ({ title: 'Buffet', subtitle: 'Breakfast and weekend dinners by the valley' }),
  },
  {
    type: 'menu', short: 'Food menu', name: 'Food menu & ordering', desc: 'Menu with cart for in-room dining or pickup', icon: UtensilsCrossed, category: 'Food & Dining', multi: false, kind: 'Service',
    layouts: [['Full menu', 'stack'], ['Featured dishes', 'hscroll'], ['Order banner', 'banner']],
    fields: head,
    btn: 'Add and order buttons',
    defaults: () => ({ title: 'Order food', subtitle: 'In-room dining till 11 PM' }),
  },
  {
    type: 'upgrade', short: 'Upgrade', name: 'Room upgrade', desc: 'Sell better rooms before arrival', icon: ArrowUpCircle, category: 'Rooms & Upgrades', multi: false, kind: 'Room upgrade',
    layouts: [['Premium cards', 'cards'], ['Side-by-side', 'compare'], ['Offer banner', 'strip']],
    fields: [...head, T('currentRoom', 'Guest’s current room category')],
    items: { label: 'Upgrade options', fields: ['title', 'desc', 'price', 'image', 'images', 'extra', 'available'], priceLabel: 'Extra per night (₹)', extraLabel: 'Highlights (comma separated)',
      add: () => it('New room', { price: 2000, image: un('1618773928121-c32242e63f39'), extra: '' }) },
    btn: 'Upgrade buttons',
    defaults: () => ({ title: 'Upgrade your stay', subtitle: 'Limited rooms available for your dates', currentRoom: 'Garden Room', confirm: 'host', items: [
      it('Valley View Suite', { desc: 'Private balcony facing the Sahyadris', price: 2500, image: un('1578683010236-d716f9a3f461'), images: [un('1590490360182-c33d57733427'), un('1584622650111-993a426fbf0a'), un('1600566753190-17f0baa2a6c3')], extra: '480 sq ft, Balcony, Bathtub, King bed' }),
      it('Pool Villa', { desc: 'Your own plunge pool and sundeck', price: 6500, image: un('1584132967334-10e028bd69f7'), images: [un('1571896349842-33c89424de2d'), un('1582719478250-c89cae4dc85b')], extra: '900 sq ft, Plunge pool, Outdoor shower, Butler' }),
    ] }),
  },
  {
    type: 'experiences', short: 'Experiences', name: 'Experiences', desc: 'Spa, yoga, treks, bonfires', icon: Mountain, category: 'Experiences', multi: false, kind: 'Experience',
    layouts: [['Image grid', 'grid'], ['Carousel', 'carousel'], ['Detailed list', 'list']],
    fields: head,
    items: { label: 'Experiences', fields: ['title', 'desc', 'price', 'unit', 'image', 'tag', 'available'], add: () => it('New experience', { price: 0, unit: 'per person', image: un('1501785888041-af3ef285b470') }) },
    btn: 'Book buttons',
    defaults: () => ({ title: 'Experiences', subtitle: 'Request in a tap, pay only once confirmed', items: [
      it('Sunrise yoga', { desc: 'Guided session on the valley deck, mats provided', price: 0, unit: 'complimentary', image: un('1506126613408-eca07ce68773'), tag: 'Daily 6:30 AM' }),
      it('Tiger Point trek', { desc: '3-hour guided trek with breakfast on the ridge', price: 1200, unit: 'per person', image: un('1551632811-561732d1e306'), tag: '3 hrs' }),
      it('Bonfire & BBQ', { desc: 'Live grill, music and stargazing by the lawn', price: 1800, unit: 'per couple', image: un('1475483768296-6163e08872a1'), tag: 'From 7 PM' }),
      it('Aromatherapy massage', { desc: '60 minutes of full-body relaxation', price: 2800, unit: 'per person', image: un('1544161515-4ab6ce6db874'), tag: '60 min' }),
    ] }),
  },
  {
    type: 'transfers', short: 'Transfers', name: 'Fixed transfers (A to B)', desc: 'Priced routes such as airport or station to your stay', icon: Route, category: 'Transportation', multi: false, kind: 'Transport',
    layouts: [['Route cards', 'cards'], ['Photo cards', 'split'], ['Compact list', 'list']],
    fields: head,
    items: { label: 'Routes', fields: ['title', 'from', 'to', 'desc', 'price', 'unit', 'icon', 'image', 'available'], add: () => it('New transfer', { from: 'Railway station', to: '{property}', icon: 'cab', price: 0, unit: 'one way', desc: 'Sedan · up to 4 guests' }) },
    btn: 'Book buttons',
    defaults: () => ({ title: 'Airport & station transfers', subtitle: 'Fixed prices, trusted local drivers', items: [
      it('Pune airport pickup', { from: 'Pune Airport (PNQ)', to: '{property}', desc: 'Sedan · up to 4 guests · 1.5 hrs', price: 3200, unit: 'one way', icon: 'plane', image: un('1436491865332-7a61a109cc05') }),
      it('Lonavala station pickup', { from: 'Lonavala Railway Station', to: '{property}', desc: 'Hatchback · up to 3 guests · 15 min', price: 450, unit: 'one way', icon: 'train', image: un('1474487548417-781cb71495f3') }),
      it('Mumbai airport pickup', { from: 'Mumbai Airport (BOM)', to: '{property}', desc: 'SUV · up to 6 guests · 2.5 hrs', price: 5500, unit: 'one way', icon: 'plane', image: un('1503376780353-7e6692767b70') }),
    ] }),
  },
  {
    type: 'trip', short: 'Own trip', name: 'Guest’s own trip', desc: 'Guest enters A to B, your stay filled in; you send the fare', icon: Navigation, category: 'Transportation', multi: false, kind: 'Transport',
    layouts: [['Search box', 'form'], ['Image banner', 'banner'], ['Compact row', 'strip']],
    fields: [T('title', 'Heading'), T('description', 'Short note', 'textarea'), T('image', 'Banner image', 'image')],
    btn: 'Request button',
    defaults: () => ({ title: 'Plan your own trip', description: 'Tell us where you want to go. We send the fare on WhatsApp.', image: un('1469854523086-cc02fe5d8800'), trip: { vehicles: ['Hatchback', 'Sedan', 'SUV'], fare: 800 } }),
  },
  {
    type: 'rentals', short: 'Rentals', name: 'Vehicle rentals', desc: 'Scooter, bike and car hire priced per day', icon: KeyRound, category: 'Transportation', multi: false, kind: 'Transport',
    layouts: [['Scrolling cards', 'hscroll'], ['Grid', 'grid'], ['Compact list', 'list']],
    fields: head,
    items: { label: 'Vehicles', fields: ['title', 'desc', 'price', 'unit', 'icon', 'image', 'extra', 'available'], extraLabel: 'What the guest needs', priceLabel: 'Price per day (₹)', add: () => it('New vehicle', { icon: 'scooter', price: 0, unit: 'per day', desc: '' }) },
    btn: 'Book buttons',
    defaults: () => ({ title: 'Rentals', subtitle: 'Explore Lonavala at your own pace', items: [
      it('Scooter', { desc: 'Activa 125 with two helmets', price: 600, unit: 'per day', icon: 'scooter', image: un('1558981806-ec527fa84c39'), extra: 'Two-wheeler driving licence' }),
      it('Motorbike', { desc: 'Royal Enfield Classic 350', price: 1400, unit: 'per day', icon: 'motorbike', image: un('1558981403-c5f9899a28bc'), extra: 'Two-wheeler driving licence' }),
      it('Self-drive car', { desc: 'Maruti Swift, manual, 5 seats', price: 2800, unit: 'per day', icon: 'car', image: un('1449965408869-eaa3f722e40d'), extra: 'Car driving licence and ₹5,000 deposit' }),
    ] }),
  },
  {
    type: 'assistance', short: 'Assistance', name: 'Guest assistance', desc: 'Housekeeping, towels, maintenance', icon: ConciergeBell, category: 'Guest Assistance', multi: false, kind: 'Assistance',
    layouts: [['Icon grid', 'grid'], ['Request cards', 'cards'], ['Compact list', 'list']],
    fields: head,
    items: { label: 'Requests', fields: ['title', 'desc', 'icon', 'available'], add: () => it('New request', { icon: 'concierge', desc: '' }) },
    btn: 'Request buttons',
    defaults: () => ({ title: 'Need anything?', subtitle: 'We usually respond within 10 minutes', items: [
      it('Housekeeping', { icon: 'sparkles', desc: 'Room cleaning at a time you choose' }),
      it('Extra towels', { icon: 'towel', desc: 'Bath and pool towels' }),
      it('Drinking water', { icon: 'water', desc: 'Two 1-litre glass bottles' }),
      it('Maintenance', { icon: 'wrench', desc: 'AC, lights, plumbing or TV' }),
      it('Luggage help', { icon: 'luggage', desc: 'Porter to or from your room' }),
      it('Call reception', { icon: 'concierge', desc: 'Talk to the front desk' }),
    ] }),
  },
  {
    type: 'partners', short: 'Partners', name: 'Local partners', desc: 'Partner restaurants, nearby attractions and guest offers', icon: Handshake, category: 'Local & partners', multi: true, kind: 'Partner',
    layouts: [['Photo cards', 'grid'], ['Category tabs', 'tabs'], ['Compact list', 'list']],
    fields: head,
    items: { label: 'Partners and places', fields: ['title', 'tag', 'desc', 'extra', 'offer', 'code', 'commission', 'price', 'unit', 'image', 'phone', 'url', 'link', 'available'], tagLabel: 'Category', tagHint: 'Restaurant, Attraction, Shopping, Wellness…', extraLabel: 'Distance or time from the stay', priceLabel: 'Price through you (₹, 0 = none)',
      add: () => it('New partner', { tag: 'Restaurant', extra: '', offer: '', code: '', link: 'none', image: un('1414235077428-338989a2e8c0') }) },
    btn: 'Reserve buttons',
    defaults: () => ({ title: 'Around Lonavala', subtitle: 'Places we love, with offers for our guests', items: [
      it('Sahyadri Kitchen', { tag: 'Restaurant', extra: '4 km · 10 min', desc: 'Maharashtrian thalis and wood-fired rotis on a valley-facing terrace. Open 12–11 PM.', offer: '10% off your food bill', code: 'PALM10', commission: 10, phone: '+91 98200 44556', url: 'https://example.com/sahyadri-kitchen', link: 'request', image: un('1517248135467-4c7edcad34c4') }),
      it('Valley Adventure Park', { tag: 'Attraction', extra: '9 km · 20 min', desc: 'Zip-lines, ATV rides and a rope course. Best before noon. Closed Mondays.', offer: '15% off day passes', code: 'PALMVAP', commission: 12, price: 1499, unit: 'per person', phone: '+91 98200 77889', url: 'https://example.com/valley-adventure', link: 'request', image: un('1530866495561-507c9faab2ed') }),
      it('Bhushi Dam', { tag: 'Attraction', extra: '6 km · 15 min', desc: 'Monsoon waterfall steps and a lake view. Free entry. Go early on weekends to avoid crowds.', link: 'none', image: un('1432405972618-c60b0225b8f9') }),
      it('Karla Caves', { tag: 'Attraction', extra: '11 km · 25 min', desc: 'Rock-cut Buddhist caves from the 2nd century BCE, with a 350-step climb. Entry ₹25.', link: 'none', image: un('1524492412937-b28074a5d7da') }),
      it('Hilltop Chikki House', { tag: 'Shopping', extra: '3 km · 8 min', desc: 'Lonavala’s famous peanut and sesame chikki and fudge, made fresh daily.', offer: 'Free 100 g fudge on bills over ₹500', code: 'Show this screen', commission: 5, phone: '+91 98200 33221', link: 'none', image: un('1481391319762-47dff72954d9') }),
      it('Monsoon Spa Studio', { tag: 'Wellness', extra: '2 km · 5 min', desc: 'Ayurvedic massages and steam. Our guests get priority slots.', offer: '₹500 off any 60-minute massage', code: 'PALMSPA', commission: 15, price: 2500, unit: 'per person', phone: '+91 98200 66554', link: 'request', image: un('1544161515-4ab6ce6db874') }),
    ] }),
  },
  {
    type: 'thanks', short: 'Thank you', name: 'Thank-you note', desc: 'A personal note after checkout', icon: Heart, category: 'After the stay', multi: false,
    layouts: [['Letter card', 'cards'], ['Photo + note', 'split'], ['Simple banner', 'strip']],
    fields: [T('title', 'Heading', 'text', 'Use {guest_name} to greet the guest by name'), T('description', 'Message', 'textarea'), T('subtitle', 'Signed by'), T('image', 'Photo', 'image'), T('cta', 'Button', 'cta')],
    btn: 'Button',
    defaults: () => ({ title: 'Thank you for staying with us, {guest_name}', description: 'It was a joy having you at {property}. We hope the misty mornings stay with you for a while. Safe travels home, and do come back when the hills call again.', subtitle: 'Anjali and the team at {property}', image: un('1445019980597-93fa8acb246c'), cta: 'Share your feedback', ctaAction: 'page:home' }),
  },
  {
    type: 'rebook', short: 'Rebook', name: 'Book again', desc: 'Invite guests back with a direct-booking offer', icon: CalendarHeart, category: 'After the stay', multi: false, kind: 'Stay',
    layouts: [['Offer card', 'cards'], ['Image banner', 'banner'], ['Compact row', 'strip']],
    fields: [T('title', 'Heading'), T('subtitle', 'Offer', 'text', 'Shown as a tag, e.g. 15% off when you book direct'), T('description', 'Short note', 'textarea'), T('image', 'Banner image', 'image')],
    btn: 'Request button',
    defaults: () => ({ title: 'Come back soon', subtitle: '15% off your next stay when you book direct', description: 'Pick your dates and we’ll hold the best direct rate for you. No OTA fees.', image: un('1566073771259-6a8506099945') }),
  },
  {
    type: 'explore', short: 'Explore stays', name: 'Our other stays', desc: 'Your sister properties for the next trip', icon: MapPinned, category: 'After the stay', multi: false, kind: 'Stay',
    layouts: [['Photo cards', 'grid'], ['Carousel', 'carousel'], ['Compact list', 'list']],
    fields: head,
    items: { label: 'Properties', fields: ['title', 'tag', 'desc', 'image', 'available'], tagLabel: 'Location', tagHint: 'Town and state, e.g. Alibaug, Maharashtra', add: () => it('New property', { tag: '', desc: '', image: un('1571896349842-33c89424de2d') }) },
    btn: 'Request buttons',
    defaults: () => ({ title: 'Explore our other stays', subtitle: 'Same warm welcome, new views', items: [
      it('Palm Bay Villa', { tag: 'Alibaug, Maharashtra', desc: 'A four-bedroom villa with a private pool, ten minutes from the beach.', image: un('1582719508461-905c673771fd') }),
      it('Palm Heights', { tag: 'Mahabaleshwar, Maharashtra', desc: 'Strawberry farms, valley sunsets and a fireplace in every room.', image: un('1470770841072-f978cf4d019e') }),
      it('Palm Retreat', { tag: 'Lonavala, Maharashtra', desc: 'Garden suites and an infinity pool above the Sahyadri valley.', image: un('1566073771259-6a8506099945') }),
    ] }),
  },
  {
    type: 'announcement', short: 'Announcement', name: 'Announcement bar', desc: 'Short notice for every guest', icon: BellRing, category: 'Engagement', multi: true,
    layouts: [['Full-width colour', 'banner'], ['Compact strip', 'strip'], ['With image', 'split']],
    fields: [T('title', 'Message'), T('description', 'Details', 'textarea'), T('image', 'Image', 'image'), T('cta', 'Link', 'cta')],
    btn: 'Link',
    defaults: () => ({ title: 'Pool closed for cleaning on Thursday, 10 AM–1 PM', description: 'The spa jacuzzi stays open for in-house guests.', image: un('1576013551627-0cc20b96c2a7'), cta: '', ctaAction: 'none' }),
  },
  {
    type: 'feedback', short: 'Feedback', name: 'Feedback', desc: 'Ratings and comments', icon: MessageSquareHeart, category: 'Engagement', multi: false,
    layouts: [['Star rating', 'stars'], ['Emoji rating', 'emoji'], ['Feedback form', 'form']],
    fields: [T('title', 'Section title'), T('question', 'Question'), T('cta', 'Button label')],
    defaults: () => ({ title: 'How is your stay?', question: 'Tell us how we’re doing. Every note reaches the manager.', cta: 'Send feedback' }),
  },
]

export const DEF = Object.fromEntries(DEFS.map(d => [d.type, d])) as Record<BlockType, Def>


/** What each component is for and what the guest goes through, shown when adding and editing. */
export const ABOUT: Record<BlockType, { info: string; flow: string[] }> = {
  hero: { info: 'The first thing guests see. Greets them by name and points to the most useful page.', flow: ['Guest opens the portal link after web check-in', 'Sees the welcome with their name', 'Taps the button to go to a page or contact you'] },
  thanks: { info: 'A warm, personal note from you once the guest has checked out, with an optional button such as leaving feedback. Best set to show After checkout.', flow: ['Guest opens the link after checking out', 'Reads your note', 'Taps the button you set, such as feedback'] },
  rebook: { info: 'Invite the guest back with a direct-booking offer. They pick dates and guests; it reaches you as a stay request and you reply with availability and rate. Nothing is booked automatically.', flow: ['Guest sees the offer after checkout', 'Picks dates, guests and a note', 'Raises a stay request', 'You confirm availability and the rate in Requests'] },
  explore: { info: 'Show your other properties so the guest’s next trip stays with your brand. The property they just stayed at is hidden from the list automatically.', flow: ['Guest browses your other stays', 'Picks one and chooses dates', 'Raises a stay request', 'You confirm in Requests'] },
  partners: { info: 'Restaurants, attractions and shops you partner with. Guests get the partner’s offer when they reserve through you, and each request carries a referral code so the partner knows you sent them and can pay your commission. Commission stays private to you.', flow: ['Guest browses places by category', 'Opens one: details, distance and the offer for booking through you', 'Reserves through you: day, time and guests', 'Gets a referral code to show at the partner', 'You confirm in Requests and settle your commission with the partner'] },
  quicknav: { info: 'Shortcut tiles to your pages and services, so guests find things in one tap.', flow: ['Guest taps a shortcut', 'The linked page or sheet opens'] },
  promo: { info: 'Highlight offers such as a spa discount or a weekend buffet. Add several banners: they slide sideways on their own and guests can swipe.', flow: ['Guest sees the offers slide by', 'Taps a banner’s button', 'Opens the page, booking sheet or contact you linked'] },
  gallery: { info: 'Photos of rooms, food and surroundings to build excitement before arrival.', flow: ['Guest swipes through photos'] },
  services: { info: 'Paid or free services with a Request button, like laundry, spa or decorations.', flow: ['Guest picks a service', 'Chooses day, time and quantity', 'Sends the request', 'You confirm in Requests', 'Guest sees it confirmed in My requests'] },
  booking: { info: 'The guest’s own stay: check-in and check-out dates, room and guests, filled in from web check-in.', flow: ['Guest checks their dates and room', 'Calls or messages you if something is wrong'] },
  directory: { info: 'Your house guide: Wi-Fi, check-out time, house rules, emergency numbers.', flow: ['Guest taps a topic', 'Reads the details in a sheet'] },
  facilities: { info: 'Pool, gym, spa and other facilities with timings.', flow: ['Guest taps a facility', 'Sees description and opening hours'] },
  buffet: { info: 'Buffet sessions with timings, place, what’s on and the price. Information only: guests walk in, nothing to book. Sessions are managed in Dining setup.', flow: ['Guest sees today’s buffets, timings and prices', 'Walks in at the time shown'] },
  menu: { info: 'Your à la carte menu with a cart. Guests order for room delivery or pickup. Dishes, add-ons and timings are managed in Dining setup.', flow: ['Guest browses categories and adds dishes', 'Picks add-ons where offered', 'Reviews the cart, chooses room delivery or pickup', 'Places the order, it lands in Requests', 'You confirm, guest tracks it in My requests'] },
  upgrade: { info: 'Offer better rooms for an extra price per night, best shown before arrival. Add several photos per room: guests swipe through them and tap for full screen.', flow: ['Guest compares room options', 'Raises an upgrade request', 'You confirm in Requests', 'Guest is notified'] },
  experiences: { info: 'Treks, spa sessions, bonfires and other bookable experiences.', flow: ['Guest picks an experience', 'Chooses day, time and number of guests', 'Books it, it lands in Requests', 'You confirm, guest sees it in My requests'] },
  transfers: { info: 'Routes you price yourself, usually nearby airports or stations to your stay. Guests can book either direction or both ways.', flow: ['Guest picks a route', 'Chooses direction, date, time and guests', 'Adds a flight or train number', 'Confirms at the fixed price, it lands in Requests', 'You confirm and share driver details'] },
  trip: { info: 'Guests type where they want to go. Your stay is filled in as the pickup, and they can swap it to be the drop. You reply with a fare.', flow: ['Guest enters the destination', 'Picks date, time, vehicle and guests', 'Sends a fare request', 'You send the fare from Requests', 'Guest accepts the fare in My requests'] },
  rentals: { info: 'Scooters, bikes and cars for hire, priced per day, with what the guest must bring.', flow: ['Guest picks a vehicle', 'Chooses start date, days and how many', 'Chooses delivery to the stay or pickup', 'Books it, it lands in Requests', 'You confirm, guest sees it in My requests'] },
  assistance: { info: 'Free requests such as housekeeping, towels or maintenance.', flow: ['Guest taps what they need', 'Picks when', 'Sends it, it lands in Requests', 'You mark it done'] },
  announcement: { info: 'A short notice for every guest, such as pool maintenance or a festival dinner.', flow: ['Guest reads the notice', 'Optionally taps the link'] },
  header: { info: 'The bar at the top of every page: your logo, your brand name or both, on the left or in the centre, with page links on desktop and quick Call and My requests buttons. WhatsApp floats at the bottom right of every page. Sticky keeps it on screen while guests scroll. Its style follows Header style in Design.', flow: ['Guest sees your logo on every page', 'Taps Call or WhatsApp to reach you', 'Opens My requests to track bookings'] },
  footer: { info: 'The bottom of every page: your brand, address and about line, quick links, Call, WhatsApp and Directions buttons, and your social profiles. “Powered by Mehmaaan” always shows.', flow: ['Guest scrolls to the end of a page', 'Calls, messages or gets directions', 'Or jumps to a page from the quick links'] },
  breadcrumb: { info: 'A small trail such as Home › Dining, so guests know where they are and can go back in one tap. Add it to inner pages; pick a middle page if this page sits under another.', flow: ['Guest sees where they are', 'Taps Home or the middle page to go back'] },
  feedback: { info: 'A quick rating and comment, best shown after check-out.', flow: ['Guest rates the stay', 'Adds a comment', 'Feedback lands in Requests'] },
}
