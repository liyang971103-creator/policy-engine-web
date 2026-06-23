import React from 'react'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

// ============ Card ============
export function Card({ title, extra, children, className }: {
  title?: React.ReactNode; extra?: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <div className={cx('bg-white rounded-card border border-line', className)}>
      {(title || extra) && (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line">
          <div className="font-semibold text-ink text-[15px]">{title}</div>
          <div>{extra}</div>
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  )
}

// ============ Button ============
export function Button({ variant = 'default', size = 'md', children, className, ...rest }: {
  variant?: 'primary' | 'default' | 'danger' | 'ghost' | 'dashed'; size?: 'sm' | 'md'
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-field font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed'
  const sizes = { sm: 'h-8 px-3 text-[13px]', md: 'h-9 px-4 text-sm' }
  const variants = {
    primary: 'bg-brand text-white hover:bg-brand-dark',
    default: 'bg-white text-ink border border-line hover:border-brand hover:text-brand',
    danger: 'bg-white text-danger border border-danger/40 hover:bg-danger/5',
    ghost: 'text-sub hover:text-brand hover:bg-brand-light',
    dashed: 'border border-dashed border-line text-sub hover:border-brand hover:text-brand w-full',
  }
  return <button className={cx(base, sizes[size], variants[variant], className)} {...rest}>{children}</button>
}

// ============ Tag / Chip ============
export function Tag({ color = 'gray', children }: { color?: 'gray' | 'blue' | 'green' | 'red' | 'orange'; children: React.ReactNode }) {
  const map = {
    gray: 'bg-gray-100 text-gray-600', blue: 'bg-brand-light text-brand',
    green: 'bg-green-50 text-success', red: 'bg-red-50 text-danger', orange: 'bg-orange-50 text-orange-600',
  }
  return <span className={cx('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', map[color])}>{children}</span>
}

// ============ Field (label 上, 控件下) ============
export function Field({ label, required, children, span = 6 }: {
  label: string; required?: boolean; children: React.ReactNode; span?: 12 | 6 | 4 | 3 | 2
}) {
  const colClass = { 12: 'col-span-12', 6: 'col-span-6', 4: 'col-span-4', 3: 'col-span-3', 2: 'col-span-2' }[span]
  return (
    <div className={colClass}>
      <label className="block mb-1.5 text-[13px] text-sub">
        {label}{required && <span className="text-danger ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

export const inputCls = 'w-full h-9 px-3 rounded-field border border-line text-sm outline-none focus:border-brand bg-white'

// ============ Stepper ============
export function Stepper({ steps, current, errors = [] }: { steps: string[]; current: number; errors?: number[] }) {
  return (
    <div className="flex items-center">
      {steps.map((s, i) => {
        const done = i < current, active = i === current, err = errors.includes(i)
        return (
          <React.Fragment key={s}>
            <div className="flex items-center gap-2">
              <div className={cx('w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold relative',
                active ? 'bg-brand text-white' : done ? 'bg-brand-light text-brand' : 'bg-gray-100 text-gray-400')}>
                {i + 1}
                {err && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-danger border-2 border-white" />}
              </div>
              <span className={cx('text-sm', active ? 'text-ink font-medium' : 'text-sub')}>{s}</span>
            </div>
            {i < steps.length - 1 && <div className="w-12 h-px bg-line mx-3" />}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ============ Tabs ============
export function Tabs({ tabs, active, onChange }: { tabs: { key: string; label: string }[]; active: string; onChange: (k: string) => void }) {
  return (
    <div className="flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <button key={t.key} onClick={() => onChange(t.key)}
          className={cx('px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            active === t.key ? 'border-brand text-brand' : 'border-transparent text-sub hover:text-ink')}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

// ============ ChipInput (粘贴批量录入 ID) ============
export function ChipInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = React.useState('')
  const commit = () => {
    const parts = text.split(/[\s,，\n]+/).map((s) => s.trim()).filter(Boolean)
    if (parts.length) onChange([...new Set([...value, ...parts])])
    setText('')
  }
  return (
    <div className="border border-line rounded-field p-2 min-h-[80px] bg-white focus-within:border-brand">
      <div className="flex flex-wrap gap-1.5 mb-1.5">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 bg-brand-light text-brand text-xs px-2 py-1 rounded">
            {v}<button onClick={() => onChange(value.filter((x) => x !== v))} className="hover:text-brand-dark">×</button>
          </span>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit() } }}
        placeholder={placeholder || '粘贴 ID,空格/逗号/换行分隔,回车确认'}
        className="w-full text-sm outline-none resize-none bg-transparent" rows={2} />
    </div>
  )
}

// ============ PageHeader ============
export function PageHeader({ title, desc, extra }: { title: string; desc?: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        <h1 className="text-xl font-semibold text-ink">{title}</h1>
        {desc && <p className="text-sm text-sub mt-1">{desc}</p>}
      </div>
      {extra}
    </div>
  )
}

// ============ Empty / Building placeholder ============
export function Building({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-32 text-sub">
      <div className="w-14 h-14 rounded-full bg-brand-light flex items-center justify-center text-brand text-2xl mb-3">🚧</div>
      <p className="text-base font-medium text-ink">{name}</p>
      <p className="text-sm mt-1">建设中</p>
    </div>
  )
}

// ============ Modal (通用弹窗) ============
export function Modal({ open, title, onClose, children, footer, width = 'max-w-md' }: {
  open: boolean; title: React.ReactNode; onClose: () => void
  children: React.ReactNode; footer?: React.ReactNode; width?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={onClose}>
      <div className={`bg-white rounded-card w-full ${width} max-h-[88vh] flex flex-col shadow-2xl`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line">
          <div className="font-semibold text-ink text-[15px]">{title}</div>
          <button onClick={onClose} className="text-gray-400 hover:text-ink text-xl leading-none">×</button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
        {footer && <div className="flex justify-end gap-2 px-5 py-3 border-t border-line">{footer}</div>}
      </div>
    </div>
  )
}

// ============ Toast (轻提示, 全局) ============
const ToastCtx = React.createContext<(msg: string) => void>(() => {})
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = React.useState('')
  const show = React.useCallback((m: string) => {
    setMsg(m); setTimeout(() => setMsg(''), 1800)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-ink text-white text-sm px-4 py-2.5 rounded-card shadow-lg z-[60]">{msg}</div>
      )}
    </ToastCtx.Provider>
  )
}
export const useToast = () => React.useContext(ToastCtx)
