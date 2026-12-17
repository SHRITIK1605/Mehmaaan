export type BlockType =
  | 'hero' | 'quicknav' | 'promo' | 'gallery' | 'services'
  | 'booking' | 'directory' | 'facilities'
  | 'buffet' | 'menu' | 'upgrade' | 'experiences' | 'transfers' | 'trip' | 'rentals' | 'assistance' | 'partners'
  | 'announcement' | 'feedback'
  | 'header' | 'footer' | 'breadcrumb'
  | 'thanks' | 'rebook' | 'explore'

export type Timing = 'always' | 'before_arrival' | 'during_stay' | 'after_checkout'
export type Stage = Exclude<Timing, 'always'>
export type Condition = 'none' | 'breakfast_included' | 'breakfast_not_included' | 'upgrade_available' | 'service_enabled' | 'checked_in'

/** One entry in a list-based component (services, experiences, nav shortcuts...). */
export interface Item {
  id: string
  title: string
  desc?: string
  price?: number
  unit?: string
  image?: string
  icon?: string
  /** 'page:<id>' opens a page, 'request' opens a booking sheet, '' does nothing */
  link?: string
  tag?: string
  available?: boolean
  extra?: string
  /** Transport routes: start and end point. {property} stands for the stay. */
  from?: string
  to?: string
  /** Partners: guest offer, its code, the partner's phone and website. */
  offer?: string
  code?: string
  phone?: string
  url?: string
  /** More photos (room upgrade gallery). The first photo is still `image`. */
  images?: string[]
  /** Partners: commission the partner pays you on referred bookings (%), never shown to guests. */
  commission?: number
}

export interface Content {
  title?: string
  subtitle?: string
  description?: string
  image?: string
  /** Hero: separate 4:5 crop for phones. */
  imageMobile?: string
  showLogo?: boolean
  cta?: string
  /** 'page:<id>' | 'request' | 'call' | 'whatsapp' | 'none' */
  ctaAction?: string
  align?: 'left' | 'center'
  columns?: 2 | 3
  items?: Item[]
  confirm?: 'instant' | 'host'
  currentRoom?: string
  question?: string
  /** Guest's own trip: vehicles offered and a guide fare. */
  trip?: TripSettings
  /** Action buttons: on, shown but disabled (with a note), or hidden. */
  btn?: 'on' | 'off' | 'hidden'
  btnNote?: string
  /** Header / footer parts the host can switch on or off (call, whatsapp, requests, links, directions, credit). */
  show?: Record<string, boolean>
  /** Breadcrumb: optional page between Home and this page. */
  parent?: string
  /** Header: show the logo, the name, or both. */
  brandMode?: 'logo' | 'name' | 'both'
  /** Header: false = scrolls away with the page. Unset = sticky (always visible). */
  sticky?: boolean
  /** Footer: social profile links by network (instagram, facebook, youtube, x, google). */
  social?: Record<string, string>
  /** Text on this component's action buttons (Book, Upgrade, Request…). Empty = the default. */
  btnText?: string
}

/** Guest-entered A to B trip (quote on request). */
export interface TripSettings { vehicles: string[]; fare: number }

export interface Visibility { hidden: boolean; timing: Timing; condition: Condition }

export interface Block {
  id: string
  type: BlockType
  layout: 0 | 1 | 2
  /** Desktop layout when phone and desktop layouts are not synced (unset = same as layout). */
  layoutDesktop?: 0 | 1 | 2
  content: Content
  design: { bg: string; text: string; icon?: string; head?: string; sub?: string }
  vis: Visibility
}

export interface Page {
  id: string
  name: string
  icon: string
  inNav: boolean
  /** Switched off: guests can't open it and links to it are hidden. Pages are never deleted. */
  disabled?: boolean
  blocks: Block[]
}

export interface Theme {
  /** A key of PRESETS, or 'custom' once the host changes anything. */
  preset: string
  logo: string
  brand: string
  secondary: string
  bg: string
  font: 'classic' | 'modern' | 'warm' | 'clean'
  button: 'rounded' | 'pill' | 'square'
  radius: number
  header: 'solid' | 'transparent' | 'minimal'
  /** Desktop header style when layouts are not synced. */
  headerDesktop?: 'solid' | 'transparent' | 'minimal'
  /** Colour for component icons; empty follows the brand colour. */
  iconColor?: string
}

export type Meal = 'Breakfast' | 'Lunch' | 'Dinner' | 'Hi-tea'
export type Plan = 'Room only' | 'Bed & breakfast' | 'Half board' | 'Full board'

export interface BuffetSession {
  id: string
  name: string
  meal: Meal
  days: string[]
  start: string
  end: string
  location: string
  description: string
  images: string[]
  mode: 'included' | 'paid'
  priceAdult: number
  priceChild: number
  plans: Plan[]
  reservation: boolean
  capacity: number
  contact: string
  /** Switched off for now (Availability page): shown as not available, no requests. */
  paused?: boolean
  /** Dishes that ran out, shown to guests: "Finished: …". */
  finished?: string
}

export interface AddOn { id: string; name: string; price: number }
export interface FoodItem {
  id: string
  name: string
  desc: string
  price: number
  image: string
  veg: boolean
  available: boolean
  prep: number
  maxQty: number
  addOns: AddOn[]
}
export interface MenuCategory { id: string; name: string; items: FoodItem[] }

export interface Dining {
  buffet: { enabled: boolean; sessions: BuffetSession[] }
  ordering: {
    enabled: boolean
    name: string
    description: string
    open: string
    close: string
    inRoom: boolean
    pickup: boolean
    minOrder: number
    instructions: string
    categories: MenuCategory[]
  }
}

export interface SampleBooking {
  guest: string
  fullName: string
  room: string
  roomType: string
  checkIn: string
  checkOut: string
  guests: number
  code: string
  stage: Stage
  breakfast: boolean
  upgrade: boolean
  checkedIn: boolean
}

export interface Portal {
  id: string
  name: string
  location: string
  phone: string
  template: string
  theme: Theme
  pages: Page[]
  dining: Dining
  booking: SampleBooking
  published: { at: number; version: number } | null
  changedSincePublish: boolean
  /** Icons the host uploaded: 'img:' or 'mask:' keys. */
  customIcons?: string[]
  /** Shown on every page. Header layout follows theme.header. */
  header: Block
  footer: Block
  /** false = phone and desktop can use different layouts. Unset = synced. */
  layoutSync?: boolean
  /** One-time data updates already applied to this save. */
  migrated?: string[]
  /** The portal's own name, around the brand (e.g. "Palm Stays · Resort"). name/location/phone above are the property being previewed. */
  label?: string
}

export interface GuestRequest {
  id: string
  portalId: string
  at: number
  guest: string
  room: string
  kind: 'Experience' | 'Transport' | 'Room upgrade' | 'Assistance' | 'Food order' | 'Buffet' | 'Service' | 'Feedback' | 'Partner' | 'Stay'
  title: string
  detail: string
  amount: number
  /** New → (Quoted →) Confirmed → Completed. Declined and Cancelled also close it. */
  status: 'New' | 'Quoted' | 'Confirmed' | 'Completed' | 'Declined' | 'Cancelled'
  /** Message from the host shown to the guest (confirmation details or decline reason). */
  note?: string
  /** Settled: paid online by the guest, or marked paid by the host. */
  paid?: boolean
  /** How it is paid: 'UPI', 'Card', 'Cash', or 'checkout' (added to the room bill). */
  method?: string
  /** Timeline: [time, what happened]. */
  log?: [number, string][]
  /** Property the guest is staying at. */
  property?: string
  /** Price is sent by the host later (guest's own trip). */
  quote?: boolean
  /** Partners: referral code the guest shows at the partner, so the partner knows who sent them. */
  ref?: string
  /** Partners: commission % agreed with the partner, for settling up. */
  commission?: number
  /** Own trip: pickup and drop, for a map link. */
  route?: [string, string]
}

export interface AppState {
  portals: Portal[]
  currentId: string
  requests: GuestRequest[]
  /** The host's brand: portals are named after it, not after a property. */
  brand?: string
  /** Every property uses one portal (template). Name, location and phone change per property. */
  properties?: Property[]
}

export interface Property { id: string; name: string; location: string; phone: string; portalId: string }
