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
export const iconFor = (k?: string): LucideIcon => (k && ICONS[k]) || Sparkles
