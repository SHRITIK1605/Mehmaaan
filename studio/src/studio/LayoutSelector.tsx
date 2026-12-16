import type { ReactNode } from 'react'
import type { Thumb } from '../data/registry'
import { cx } from '../lib'

const R = ({ x, y, w, h, f = 1, r = 2 }: { x: number; y: number; w: number; h: number; f?: number; r?: number }) =>
  <rect x={x} y={y} width={w} height={h} rx={r} fill="currentColor" fillOpacity={f * 0.22} />
const L = (x: number, y: number, w: number, f = 1.6) => <rect x={x} y={y} width={w} height={3} rx={1.5} fill="currentColor" fillOpacity={f * 0.3} />

const grid = (cols: number, rows: number, y = 18, h = 18) => {
  const out: ReactNode[] = []; const w = (60 - (cols - 1) * 4) / cols
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(<R key={r + '-' + c} x={6 + c * (w + 4)} y={y + r * (h + 4)} w={w} h={h} />)
  return out
}

const SHAPES: Record<Thumb, ReactNode> = {
  'hero-full': <><R x={0} y={0} w={72} h={70} f={2} r={0} />{L(8, 46, 40, 3)}{L(8, 53, 28, 2)}<rect x={8} y={60} width={20} height={5} rx={2.5} fill="#fff" /></>,
  'hero-split': <><R x={6} y={10} w={26} h={52} f={2} />{L(36, 24, 28, 3)}{L(36, 31, 22)}{L(36, 37, 25)}<rect x={36} y={46} width={18} height={6} rx={3} fill="currentColor" fillOpacity={.7} /></>,
  'hero-compact': <><R x={6} y={8} w={60} h={22} f={2} /><circle cx={12} cy={40} r={5} fill="currentColor" fillOpacity={.35} />{L(21, 37, 30, 3)}{L(21, 43, 20)}{L(6, 52, 56)}{L(6, 58, 44)}</>,
  grid: <>{L(6, 8, 30, 3)}{grid(2, 3)}</>,
  hscroll: <>{L(6, 8, 30, 3)}<R x={6} y={18} w={26} h={40} /><R x={36} y={18} w={26} h={40} /><R x={66} y={18} w={26} h={40} f={.6} /></>,
  list: <>{L(6, 8, 30, 3)}{[0, 1, 2, 3].map(i => <g key={i}><R x={6} y={18 + i * 17} w={13} h={13} />{L(23, 21 + i * 17, 30)}{L(23, 27 + i * 17, 20, 1)}</g>)}</>,
  banner: <><R x={6} y={16} w={60} h={40} f={2} />{L(11, 38, 30, 3)}<rect x={11} y={45} width={16} height={5} rx={2.5} fill="#fff" /></>,
  split: <><R x={6} y={18} w={60} h={34} f={.6} /><R x={6} y={18} w={24} h={34} f={2} />{L(34, 27, 26, 3)}{L(34, 34, 20)}<rect x={34} y={41} width={14} height={5} rx={2.5} fill="currentColor" fillOpacity={.7} /></>,
  strip: <><rect x={6} y={28} width={60} height={18} rx={3} fill="currentColor" fillOpacity={.75} /><rect x={11} y={35} width={28} height={3} rx={1.5} fill="#fff" /><rect x={48} y={32} width={14} height={10} rx={3} fill="#fff" /></>,
  carousel: <>{L(6, 8, 30, 3)}<R x={6} y={18} w={48} h={40} f={2} /><R x={58} y={18} w={30} h={40} f={1} /><circle cx={30} cy={64} r={1.6} fill="currentColor" /><circle cx={35} cy={64} r={1.6} fill="currentColor" fillOpacity={.3} /></>,
  thumbs: <><R x={6} y={10} w={60} h={40} f={2} />{[0, 1, 2, 3].map(i => <R key={i} x={6 + i * 15.5} y={54} w={13} h={10} />)}</>,
  'booking-row': <><rect x={6} y={28} width={60} height={18} rx={4} fill="currentColor" fillOpacity={.12} /><R x={9} y={31} w={12} h={12} f={2} />{L(25, 33, 22, 2)}{L(25, 39, 16, 1)}<rect x={50} y={34} width={12} height={5} rx={2.5} fill="currentColor" fillOpacity={.5} /></>,
  'booking-card': <><rect x={6} y={10} width={60} height={56} rx={4} fill="currentColor" fillOpacity={.12} /><rect x={6} y={10} width={60} height={14} rx={4} fill="currentColor" fillOpacity={.7} />{grid(2, 3, 28, 8).map((x, i) => <g key={i} transform="translate(2 0) scale(.95)">{x}</g>)}</>,
  'booking-split': <><R x={6} y={22} w={34} h={30} /><R x={43} y={22} w={23} h={30} f={2} /><text x={13} y={41} fontSize={10} fill="currentColor" fillOpacity={.7} fontWeight={700}>12</text><text x={47} y={41} fontSize={10} fill="currentColor" fillOpacity={.9} fontWeight={700}>204</text></>,
  accordion: <>{L(6, 8, 30, 3)}{[0, 1, 2, 3].map(i => <g key={i}><rect x={6} y={17 + i * (i > 0 ? 11 : 0) + (i > 0 ? 18 : 0)} width={60} height={i === 0 ? 26 : 9} rx={2} fill="currentColor" fillOpacity={.13} />{L(9, 20 + i * (i > 0 ? 11 : 0) + (i > 0 ? 18 : 0), 26, 2)}</g>)}{L(9, 28, 48, 1)}{L(9, 34, 40, 1)}</>,
  compare: <>{L(6, 8, 30, 3)}<R x={6} y={18} w={28} h={44} /><rect x={38} y={18} width={28} height={44} rx={2} fill="none" stroke="currentColor" strokeOpacity={.7} strokeWidth={1.5} />{[0, 1, 2].map(i => <g key={i}>{L(10, 26 + i * 8, 18, 1)}{L(42, 26 + i * 8, 18, 2)}</g>)}</>,
  tabs: <><rect x={6} y={10} width={60} height={9} rx={4.5} fill="currentColor" fillOpacity={.12} /><rect x={7} y={11} width={29} height={7} rx={3.5} fill="#fff" />{[0, 1, 2].map(i => <g key={i}><R x={6} y={24 + i * 15} w={60} h={12} /></g>)}</>,
  cards: <><R x={6} y={8} w={60} h={27} f={2} /><R x={6} y={39} w={60} h={27} f={2} />{L(10, 28, 24, 3)}{L(10, 59, 24, 3)}</>,
  stack: <>{L(6, 8, 18, 2)}<R x={6} y={14} w={60} h={20} />{L(6, 40, 18, 2)}{[0, 1, 2].map(i => <g key={i}>{L(6, 47 + i * 7, 36, 1)}<R x={52} y={45 + i * 7} w={14} h={5} /></g>)}</>,
  stars: <><R x={6} y={14} w={60} h={46} f={.5} />{L(11, 20, 30, 3)}{[0, 1, 2, 3, 4].map(i => <path key={i} transform={`translate(${12 + i * 10} 31)`} d="M4 0l1.2 2.6 2.8.3-2.1 1.9.6 2.8L4 6.2 1.5 7.6l.6-2.8L0 2.9l2.8-.3z" fill="currentColor" fillOpacity={i < 4 ? .75 : .25} />)}<rect x={11} y={47} width={50} height={7} rx={3} fill="currentColor" fillOpacity={.7} /></>,
  emoji: <><R x={6} y={14} w={60} h={46} f={.5} />{L(11, 20, 30, 3)}{[0, 1, 2, 3, 4].map(i => <circle key={i} cx={14 + i * 11} cy={36} r={4.2} fill="none" stroke="currentColor" strokeOpacity={i === 3 ? .9 : .35} strokeWidth={1.3} />)}<rect x={11} y={47} width={50} height={7} rx={3} fill="currentColor" fillOpacity={.7} /></>,
  form: <><R x={6} y={10} w={60} h={56} f={.5} />{L(11, 15, 30, 3)}{[0, 1, 2, 3, 4].map(i => <R key={i} x={11 + i * 10.4} y={23} w={8.4} h={7} />)}<rect x={11} y={34} width={50} height={7} rx={2} fill="none" stroke="currentColor" strokeOpacity={.3} /><rect x={11} y={44} width={50} height={10} rx={2} fill="none" stroke="currentColor" strokeOpacity={.3} /><rect x={11} y={57} width={50} height={5} rx={2.5} fill="currentColor" fillOpacity={.7} /></>,
}

export function LayoutThumb({ kind }: { kind: Thumb }) {
  return <svg viewBox="0 0 72 72" className="w-full h-full" aria-hidden="true"><g>{SHAPES[kind]}</g></svg>
}

export function LayoutSelector({ value, options, onChange, preview }: { value: number; options: [string, Thumb][]; onChange: (i: 0 | 1 | 2) => void; preview?: (i: 0 | 1 | 2) => ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Layout">
      {options.map(([name, kind], i) => (
        <button key={name} role="radio" aria-checked={value === i} onClick={() => onChange(i as 0 | 1 | 2)}
          className={cx('group rounded-xl border p-1.5 text-left transition cursor-pointer', value === i ? 'border-forest bg-forest-50 ring-1 ring-forest' : 'border-line bg-white hover:border-sage')}>
          <div className={cx('aspect-square rounded-lg overflow-hidden bg-cream', value === i ? 'text-forest' : 'text-ink/70')}>{preview ? preview(i as 0 | 1 | 2) : <LayoutThumb kind={kind} />}</div>
          <span className={cx('block text-[11.5px] font-medium mt-1.5 px-0.5 leading-tight', value === i ? 'text-forest' : 'text-ink/75')}><span className="text-mute mr-0.5">{'ABC'[i]}.</span> {name}</span>
        </button>
      ))}
    </div>
  )
}
