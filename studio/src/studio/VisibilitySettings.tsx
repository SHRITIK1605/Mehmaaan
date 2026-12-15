import { Eye, EyeOff, CalendarClock, Filter } from 'lucide-react'
import type { Block, Condition, Timing } from '../types'
import { CONDITION, TIMING, cx, ruleLabel, shows } from '../lib'
import { useStore } from '../store'
import { Select, Toggle } from '../ui'

export function VisibilitySettings({ block, onChange }: { block: Block; onChange: (fn: (b: Block) => void) => void }) {
  const { portal } = useStore()
  const v = block.vis
  const now = shows(block, portal)
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
        {v.hidden ? <EyeOff size={18} className="text-mute" /> : <Eye size={18} className="text-forest" />}
        <div className="flex-1"><b className="text-sm block">Show this component</b><span className="text-xs text-mute">{v.hidden ? 'Hidden from every guest' : 'Guests can see it when the rules below match'}</span></div>
        <Toggle on={!v.hidden} onChange={on => onChange(b => { b.vis.hidden = !on })} label="Show component" />
      </div>

      <fieldset disabled={v.hidden} className={cx(v.hidden && 'opacity-50')}>
        <legend className="text-[12.5px] font-medium text-ink/80 mb-2 flex items-center gap-1.5"><CalendarClock size={14} />When to show</legend>
        <div className="space-y-1">
          {(Object.keys(TIMING) as Timing[]).map(t => (
            <label key={t} className={cx('flex items-center gap-2.5 h-9 px-3 rounded-lg cursor-pointer text-sm', v.timing === t ? 'bg-forest-50 text-forest font-medium' : 'hover:bg-cream')}>
              <input type="radio" name={'tm' + block.id} checked={v.timing === t} onChange={() => onChange(b => { b.vis.timing = t })} className="accent-forest" />{TIMING[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset disabled={v.hidden} className={cx(v.hidden && 'opacity-50')}>
        <legend className="text-[12.5px] font-medium text-ink/80 mb-2 flex items-center gap-1.5"><Filter size={14} />Booking condition</legend>
        <Select value={v.condition} onChange={c => onChange(b => { b.vis.condition = c as Condition })} options={(Object.keys(CONDITION) as Condition[]).map(c => [c, CONDITION[c]])} />
      </fieldset>

      <div className={cx('rounded-xl px-3.5 py-3 text-[13px]', now ? 'bg-forest-50 text-forest' : 'bg-amber-50 text-amber-900')}>
        <b className="block">{ruleLabel(block) || 'Always visible'}</b>
        {now ? `Visible to ${portal.booking.guest} in the preview right now.` : `Hidden from ${portal.booking.guest} right now. Change “Viewing as” above the canvas to see it.`}
      </div>
    </div>
  )
}
