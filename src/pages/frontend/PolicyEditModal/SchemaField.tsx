import { inputCls } from '@/components'
import type { FieldSchema } from '@/types'
import { useStore } from '@/store'

const identityBadge: Record<string, { label: string; cls: string }> = {
  systemDim: { label: '系统维度', cls: 'bg-brand-light text-brand' },
  systemControl: { label: '系统控制', cls: 'bg-purple-50 text-purple-600' },
  custom: { label: '自定义', cls: 'bg-gray-100 text-gray-500' },
}

// 通用渲染器: 前台对维度无知,只认 schema 三样(字段+控件+联动)
export function SchemaField({ field, value, onChange }: {
  field: FieldSchema; value: any; onChange: (v: any) => void
}) {
  const { state } = useStore()
  const badge = identityBadge[field.identity]
  const colClass = { 12: 'col-span-12', 6: 'col-span-6', 4: 'col-span-4', 3: 'col-span-3' }[field.colSpan]

  const renderControl = () => {
    switch (field.widget) {
      case 'select':
        return (
          <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">请选择</option>
            {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )
      case 'multiSelect': {
        const arr: string[] = Array.isArray(value) ? value : []
        return (
          <div className="flex flex-wrap gap-1.5">
            {field.options?.map((o) => {
              const on = arr.includes(o.value)
              return (
                <button key={o.value} type="button"
                  onClick={() => onChange(on ? arr.filter((x) => x !== o.value) : [...arr, o.value])}
                  className={`px-3 h-9 rounded-field text-sm border transition-colors ${
                    on ? 'bg-brand text-white border-brand' : 'bg-white border-line text-ink hover:border-brand'}`}>
                  {o.label}
                </button>
              )
            })}
          </div>
        )
      }
      case 'tree': {
        const dim = field.dimensionKey ? state.dimensions.find((d) => d.key === field.dimensionKey) : undefined
        return (
          <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">请选择（树维度）</option>
            {dim?.values.flatMap((v) =>
              [<option key={v.valueId} value={v.valueId}>{v.label}</option>,
               ...(v.children?.map((c) => <option key={c.valueId} value={c.valueId}>&nbsp;&nbsp;└ {c.label}</option>) || [])]
            )}
          </select>
        )
      }
      case 'switch':
        return (
          <button type="button" onClick={() => onChange(value === 'true' ? 'false' : 'true')}
            className={`w-11 h-6 rounded-full transition-colors relative ${value === 'true' ? 'bg-brand' : 'bg-gray-300'}`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${value === 'true' ? 'left-[22px]' : 'left-0.5'}`} />
          </button>
        )
      case 'number':
        return <input type="number" className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      case 'date':
        return <input type="date" className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      default:
        return <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={field.label} />
    }
  }

  return (
    <div className={colClass}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <label className="text-[13px] text-sub">
          {field.label}{field.required && <span className="text-danger ml-0.5">*</span>}
        </label>
        <span className={`text-[10px] px-1.5 py-0.5 rounded ${badge.cls}`}>{badge.label}</span>
      </div>
      {renderControl()}
    </div>
  )
}
