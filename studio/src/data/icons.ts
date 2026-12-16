import { createElement } from 'react'
import {
  Wifi, Car, Utensils, BedDouble, Sparkles, Mountain, Bus, BellRing, Phone, MapPin, Clock, ShieldCheck, ParkingCircle,
  Dumbbell, Waves, Flower2, Gamepad2, Coffee, Droplets, Wrench, Luggage, ConciergeBell, Bath, Plane, Bike, CarFront,
  Flame, TreePine, Sun, Home, Info, Star, Gift, Megaphone, Images, LayoutGrid, Navigation, CalendarCheck, BookOpen,
  Building2, Soup, ArrowUpCircle, Compass, HeartHandshake, MessageSquareHeart, Baby, PawPrint, Music, Camera, Shirt, TrainFront, Motorbike, Scooter, Route,
  type LucideIcon,
} from 'lucide-react'

export const ICONS: Record<string, LucideIcon> = {
  wifi: Wifi, car: Car, utensils: Utensils, bed: BedDouble, sparkles: Sparkles, mountain: Mountain, bus: Bus,
  bell: BellRing, phone: Phone, pin: MapPin, clock: Clock, shield: ShieldCheck, parking: ParkingCircle, gym: Dumbbell,
  pool: Waves, spa: Flower2, games: Gamepad2, coffee: Coffee, water: Droplets, wrench: Wrench, luggage: Luggage,
  concierge: ConciergeBell, towel: Bath, plane: Plane, bike: Bike, cab: CarFront, fire: Flame, tree: TreePine, sun: Sun,
  home: Home, info: Info, star: Star, gift: Gift, megaphone: Megaphone, images: Images, grid: LayoutGrid, nav: Navigation,
  calendar: CalendarCheck, book: BookOpen, building: Building2, soup: Soup, upgrade: ArrowUpCircle, compass: Compass,
  help: HeartHandshake, feedback: MessageSquareHeart, baby: Baby, paw: PawPrint, music: Music, camera: Camera, laundry: Shirt,
  train: TrainFront, motorbike: Motorbike, scooter: Scooter, route: Route,
}
export const ICON_KEYS = Object.keys(ICONS)
type IcoProps = { size?: number | string; className?: string; strokeWidth?: number | string }
const cache = new Map<string, LucideIcon>()
/**
 * The icon for a key. Built-in keys give a Lucide icon; 'img:<url>' is an uploaded icon in its own colours,
 * 'mask:<url>' an uploaded icon tinted with the icon colour. Every icon carries the g-ico class so the
 * portal's icon colour applies to it.
 */
export const iconFor = (k?: string): LucideIcon => {
  const key = k || 'sparkles'
  let C = cache.get(key)
  if (C) return C
  if (key.startsWith('img:') || key.startsWith('mask:')) {
    const tint = key.startsWith('mask:'), src = key.slice(tint ? 5 : 4)
    C = (({ size = 24, className }: IcoProps) => createElement('span', {
      'aria-hidden': true, className: 'g-ico inline-block shrink-0 ' + (className || ''),
      style: tint
        ? { width: size, height: size, background: 'currentColor', WebkitMask: `url("${src}") center/contain no-repeat`, mask: `url("${src}") center/contain no-repeat` }
        : { width: size, height: size, backgroundImage: `url("${src}")`, backgroundSize: 'contain', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' },
    })) as unknown as LucideIcon
  } else {
    const Base = ICONS[key] || Sparkles
    C = (({ className, ...rest }: IcoProps) => createElement(Base, { ...rest, className: 'g-ico ' + (className || '') })) as unknown as LucideIcon
  }
  cache.set(key, C)
  return C
}
export const isCustomIcon = (k?: string) => !!k && (k.startsWith('img:') || k.startsWith('mask:'))

/** Read an uploaded icon: SVG kept as is, other images squared to 128px PNG. Rejects files over 500 KB. */
export function readIcon(file: File): Promise<string> {
  return new Promise((res, rej) => {
    if (file.size > 500 * 1024) return rej(new Error('Upload file should be less than 500 KB'))
    const r = new FileReader()
    r.onerror = () => rej(new Error('Could not read the file'))
    r.onload = () => {
      const url = r.result as string
      if (file.type === 'image/svg+xml') return res(url)
      const img = new Image()
      img.onerror = () => rej(new Error('That file is not an image'))
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 128
        const k = Math.min(128 / img.width, 128 / img.height), w = img.width * k, h = img.height * k
        c.getContext('2d')!.drawImage(img, (128 - w) / 2, (128 - h) / 2, w, h)
        res(c.toDataURL('image/png'))
      }
      img.src = url
    }
    r.readAsDataURL(file)
  })
}
