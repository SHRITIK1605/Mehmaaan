import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X, Upload, ImageIcon, Link2, Crop } from 'lucide-react'
import { ImageCropper, SLOTS, focalOf, imageInfo, type ImageSlot } from './ImageCropper'
import { ColorPicker } from './ColorPicker'
import { cx, readImage } from '../lib'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'quiet' | 'danger' | 'soft'; size?: 'sm' | 'md'; icon?: ReactNode }
export function Button({ variant = 'primary', size = 'md', icon, className, children, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-[10px] font-medium transition active:scale-[.97] disabled:active:scale-100 motion-reduce:active:scale-100 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        variant === 'primary' && 'bg-forest text-white hover:bg-forest-700 shadow-sm',
        variant === 'ghost' && 'bg-white text-ink border border-line hover:border-sage hover:bg-cream',
        variant === 'quiet' && 'text-mute hover:text-ink hover:bg-black/5',
        variant === 'soft' && 'bg-forest-50 text-forest hover:bg-forest-100',
        variant === 'danger' && 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
        className,
      )}
    >{icon}{children}</button>
  )
}

export function IconBtn({ label, children, className, active, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button aria-label={label} title={label} {...rest}
      className={cx('grid place-items-center size-8 rounded-lg text-mute hover:text-ink hover:bg-black/5 transition cursor-pointer disabled:opacity-40', active && 'bg-forest-50 text-forest', className)}>
      {children}
    </button>
  )
}

export function Toggle({ on, onChange, label, size = 'md' }: { on: boolean; onChange: (v: boolean) => void; label: string; size?: 'sm' | 'md' }) {
  const sm = size === 'sm'
  // Squash toggle: the knob stretches while pressed, then springs across.
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={e => { e.stopPropagation(); onChange(!on) }}
      className={cx('group relative shrink-0 rounded-full transition-colors duration-200 cursor-pointer', sm ? 'h-5 w-9' : 'h-6 w-11', on ? 'bg-forest' : 'bg-[#d9ddd6]')}>
      <span className={cx('tog-knob absolute top-0.5 left-0.5 rounded-full bg-white shadow',
        sm ? 'h-4 w-4 group-active:w-[21px]' : 'h-5 w-5 group-active:w-[26px]',
        on && (sm ? 'translate-x-4 group-active:translate-x-[11px]' : 'translate-x-5 group-active:translate-x-[14px]'))} />
    </button>
  )
}

/** Number odometer: each digit rolls into place on mount and whenever the value changes. */
export function Odometer({ value, className }: { value: string | number; className?: string }) {
  const text = String(value)
  const [shown, setShown] = useState(() => text.replace(/\d/g, '0'))
  useEffect(() => { const id = requestAnimationFrame(() => setShown(text)); return () => cancelAnimationFrame(id) }, [text])
  return (
    <span className={cx('odo inline-flex tabular-nums', className)} aria-label={text}>
      {[...shown].map((ch, i) => /\d/.test(ch)
        ? <span key={i + '/' + text.length} aria-hidden="true" className="odo-col"><span className="odo-reel" style={{ transform: `translateY(-${Number(ch) * 10}%)`, transitionDelay: `${i * 40}ms` }}>{'0123456789'.split('').map(d => <span key={d}>{d}</span>)}</span></span>
        : <span key={i + '/' + text.length} aria-hidden="true">{ch}</span>)}
    </span>
  )
}

/** Checkmark that draws itself inside a circle that pops in. */
export function CheckDraw({ size = 56, className, stroke = 'currentColor' }: { size?: number; className?: string; stroke?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" className={cx('check-draw', className)} aria-hidden="true">
      <circle className="cd-circle" cx="26" cy="26" r="24" fill="none" stroke={stroke} strokeWidth="2.5" />
      <path className="cd-path" d="M15 27 l7.5 7.5 L37 19" fill="none" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Field({ label, hint, children, error }: { label: string; hint?: string; children: ReactNode; error?: string }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{label}</span>
      {children}
      {error ? <span className="block text-xs text-red-700 mt-1">{error}</span> : hint && <span className="block text-xs text-mute mt-1">{hint}</span>}
    </label>
  )
}

export const inputCls = 'w-full h-9 rounded-[9px] border border-line bg-white px-3 text-sm text-ink placeholder:text-mute/70 focus:border-forest focus:ring-2 focus:ring-forest/15 outline-none transition'
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={cx(inputCls, props.className)} /> }
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea rows={3} {...props} className={cx(inputCls, 'h-auto py-2 resize-y leading-relaxed', props.className)} /> }
export function Select({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: [string, string][]; className?: string }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} className={cx(inputCls, 'pr-8 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236b7280%27 stroke-width=%272%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E")] bg-no-repeat bg-[right_10px_center] cursor-pointer', className)}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

export function Segmented<T extends string>({ value, onChange, options, full }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][]; full?: boolean }) {
  return (
    <div className={cx('inline-flex rounded-[10px] bg-[#EEEDE6] p-0.5 gap-0.5', full && 'flex w-full')}>
      {options.map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)} aria-pressed={value === v}
          className={cx('h-8 px-3 rounded-[8px] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer', full && 'flex-1', value === v ? 'bg-white text-ink shadow-sm' : 'text-mute hover:text-ink')}>{l}</button>
      ))}
    </div>
  )
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1b2a22]/40 backdrop-blur-[2px] p-4 anim-fade" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('w-full bg-white rounded-2xl shadow-2xl max-h-[90vh] flex flex-col anim-pop', wide ? 'max-w-2xl' : 'max-w-md')}>
        <header className="flex items-center gap-3 px-6 pt-5 pb-3"><h2 className="text-lg font-semibold text-ink flex-1">{title}</h2><IconBtn label="Close" onClick={onClose}><X size={18} /></IconBtn></header>
        <div className="px-6 pb-5 overflow-y-auto">{children}</div>
        {footer && <footer className="px-6 py-4 border-t border-line flex justify-end gap-2">{footer}</footer>}
      </div>
    </div>
  )
}

/** Small anchored menu; closes on outside click. */
export function Menu({ trigger, children, align = 'left', width = 240 }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; width?: number }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [open])
  return (
    <div className="relative" ref={ref}>
      {trigger(open, () => setOpen(o => !o))}
      {open && (
        <div style={{ width }} className={cx('absolute z-40 mt-1.5 rounded-xl bg-white border border-line shadow-xl p-1.5 anim-pop', align === 'right' ? 'right-0' : 'left-0')}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}
export function MenuItem({ icon, children, onClick, danger, active }: { icon?: ReactNode; children: ReactNode; onClick: () => void; danger?: boolean; active?: boolean }) {
  return (
    <button onClick={onClick} className={cx('w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-sm text-left cursor-pointer', danger ? 'text-red-700 hover:bg-red-50' : 'text-ink hover:bg-cream', active && 'bg-forest-50 text-forest font-medium')}>
      {icon}<span className="flex-1 truncate">{children}</span>
    </button>
  )
}

export function ImageField({ value, onChange, label = 'Image', slot, phone, onPhone, logo }: { value?: string; onChange: (v: string) => void; label?: string; slot?: ImageSlot; phone?: string; onPhone?: (v: string) => void; logo?: boolean }) {
  const [url, setUrl] = useState(false)
  const [busy, setBusy] = useState(false)
  const [raw, setRaw] = useState<string | null>(null)
  /** Hero: desktop crop first, then a phone crop from the same photo. */
  const [step, setStep] = useState<'desktop' | 'phone'>('desktop')
  const [fresh, setFresh] = useState(false)
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const dual = !!slot && !!SLOTS[slot].phoneWidth && !!onPhone
  const pick = async (f: File) => {
    setErr('')
    if (!/^image\//.test(f.type) && !/\.hei[cf]$/i.test(f.name)) return setErr('Choose a JPG, PNG, WebP or HEIC image')
    if (f.size > 10 * 1024 * 1024) return setErr('Upload file should be less than 10 MB')
    setBusy(true)
    try {
      if (logo) { onChange(await readImage(f, 800, 'image/png')); return } // keeps transparency and the logo's own shape
      // Keep enough pixels to crop from (large desktop slots save up to 2400px wide).
      const big = await readImage(f, slot ? 3600 : 1000, slot ? 'image/webp' : 'image/jpeg')
      if (slot) { setStep('desktop'); setFresh(true); setRaw(big) } else onChange(big)
    } catch { setErr('This image could not be read. Try a JPG or PNG.') } finally { setBusy(false) }
  }
  const canAdjust = !!slot && !!value?.startsWith('data:')
  const thumb = (v: string | undefined, cls: string) => v
    ? <img key={v} src={v} alt="" className={cls} style={focalOf(v) ? { objectPosition: focalOf(v)!.join('% ') + '%' } : undefined} onError={e => (e.currentTarget.style.opacity = '0')} />
    : <ImageIcon size={18} className="text-mute" />
  return (
    <div>
      <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{label}{slot && <span className="font-normal text-mute"> · {dual ? '16:9 + phone 4:5' : SLOTS[slot].ratio}</span>}</span>
      <div className="space-y-2">
        {logo
          ? <div className="h-16 min-w-16 w-fit max-w-full px-2 rounded-[10px] border border-line overflow-hidden shrink-0 grid place-items-center bg-[repeating-conic-gradient(#f1f0ea_0_25%,#fff_0_50%)] bg-[length:12px_12px]">{thumb(value, 'h-12 w-auto max-w-full object-contain')}</div>
          : <div className="flex gap-1.5">
              <div className="size-16 rounded-[10px] bg-cream border border-line overflow-hidden grid place-items-center" title="Desktop">{thumb(value, 'size-full object-cover')}</div>
              {dual && value && <div className="w-[52px] h-16 rounded-[10px] relative bg-cream border border-line overflow-hidden grid place-items-center" title="Phone">{thumb(phone || value, 'size-full object-cover')}</div>}
            </div>}
        <div className="min-w-0 space-y-1.5">
          <div className="flex gap-1 flex-wrap">
            <Button size="sm" variant="ghost" type="button" icon={<Upload size={14} />} onClick={() => file.current?.click()}>{busy ? 'Reading…' : 'Upload'}</Button>
            {canAdjust && <Button size="sm" variant="quiet" type="button" icon={<Crop size={14} />} onClick={() => { setStep('desktop'); setRaw(value!) }}>{dual ? 'Desktop' : 'Adjust'}</Button>}
            {dual && value && <Button size="sm" variant="quiet" type="button" icon={<Crop size={14} />} onClick={() => { setStep('phone'); setRaw(value!) }}>Phone</Button>}
            {!logo && <Button size="sm" variant="quiet" type="button" icon={<Link2 size={14} />} onClick={() => setUrl(u => !u)}>URL</Button>}
            {value && <Button size="sm" variant="quiet" type="button" onClick={() => { onChange(''); onPhone?.(''); setNote('') }}>Remove</Button>}
          </div>
          {url && <Input placeholder="https://images.unsplash.com/…" defaultValue={value?.startsWith('data:') ? '' : value} onBlur={e => { if (e.target.value) { onChange(e.target.value); onPhone?.('') } }} />}
          {err ? <p className="text-xs text-red-700">{err}</p> : logo ? <p className="text-[11.5px] text-mute">{value ? imageInfo(value) + ' · ' : ''}Square or wide logos both fit. PNG or SVG with a clear background looks best.</p>
            : (note || imageInfo(value)) && <p className="text-[11.5px] text-mute">{note || imageInfo(value)}</p>}
        </div>
      </div>
      <input ref={file} type="file" accept={logo ? 'image/png,image/svg+xml,image/webp,image/jpeg' : 'image/*,.heic,.heif'} hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pick(f) }} />
      {raw && slot && <Modal wide title={dual ? (step === 'desktop' ? 'Step 1 of 2 · Frame for desktop' : 'Frame for phones') : `Crop ${SLOTS[slot].label.toLowerCase()}`} onClose={() => { setRaw(null); setFresh(false) }}>
        <ImageCropper key={step} src={raw} slot={slot} step={dual ? step : undefined} onCancel={() => setRaw(null)}
          onDone={(u, n) => {
            if (dual && step === 'phone') { onPhone!(u); setNote(n); setRaw(null); return }
            onChange(u); setNote(n)
            if (dual && fresh) { setFresh(false); setStep('phone'); return } // new upload: go on to the phone crop from the original photo
            setRaw(null)
          }} />
      </Modal>}
    </div>
  )
}

export function ColorField({ label, value, onChange, allowDefault }: { label: string; value: string; onChange: (v: string) => void; swatches?: string[]; allowDefault?: boolean }) {
  const [open, setOpen] = useState(false)
  const sw = useRef<HTMLButtonElement>(null)
  // One field: colour box on the left, its code on the right. Palette, portal colours and saved colours open from the box.
  return (
    <div>
      <span className="block text-[12.5px] font-medium text-ink/80 mb-1.5">{label}</span>
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 h-10 flex items-center gap-2 pl-1 pr-2.5 rounded-[10px] border border-line bg-white focus-within:border-forest">
          <button ref={sw} type="button" onClick={() => setOpen(o => !o)} aria-label={'Pick ' + label.toLowerCase()} aria-expanded={open} className="size-8 rounded-[7px] border border-black/10 cursor-pointer shrink-0" style={{ background: value || 'repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0/10px 10px' }} />
          <input value={value} placeholder={allowDefault ? 'Default' : '#000000'} onChange={e => onChange(e.target.value)} aria-label={label + ' code'} className="flex-1 min-w-0 bg-transparent outline-none font-mono text-[13px] uppercase" />
        </div>
        {allowDefault && value && <button type="button" onClick={() => onChange('')} className="text-xs text-mute hover:text-ink underline cursor-pointer shrink-0">Reset</button>}
      </div>
      {open && <ColorPicker value={value} onChange={onChange} onClose={() => setOpen(false)} anchor={sw} />}
    </div>
  )
}

let toastFn: (m: string) => void = () => {}
export const toast = (m: string) => toastFn(m)
export function Toaster() {
  const [list, setList] = useState<{ id: number; m: string }[]>([])
  useEffect(() => { toastFn = m => { const id = Date.now() + Math.random(); setList(l => [...l.slice(-2), { id, m }]); setTimeout(() => setList(l => l.filter(t => t.id !== id)), 2800) } }, [])
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 items-center pointer-events-none" aria-live="polite">
      {list.map(t => <div key={t.id} className="anim-pop bg-[#18251f] text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">{t.m}</div>)}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="text-center py-10 px-6">
      <div className="size-12 rounded-2xl bg-forest-50 text-forest grid place-items-center mx-auto mb-3">{icon}</div>
      <h3 className="font-semibold text-ink">{title}</h3>
      <p className="text-sm text-mute mt-1 max-w-xs mx-auto">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
