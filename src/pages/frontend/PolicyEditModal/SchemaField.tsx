import { inputCls } from '@/components'
import type { DimensionValue, FieldSchema } from '@/types'
import { useStore } from '@/store'
import { Lock } from 'lucide-react'

const identityBadge: Record<string, { label: string; cls: string }> = {
  systemDim: { label: '系统维度', cls: 'bg-brand-light text-brand' },
  systemControl: { label: '系统控制', cls: 'bg-purple-50 text-purple-600' },
  custom: { label: '自定义', cls: 'bg-gray-100 text-gray-500' },
}

// 把维度值树拍平为带层级深度的列表
function flattenTree(values: DimensionValue[], depth = 0): { valueId: string; label: string; depth: number }[] {
  const out: { valueId: string; label: string; depth: number }[] = []
  values.forEach((v) => {
    out.push({ valueId: v.valueId, label: v.label, depth })
    if (v.children?.length) out.push(...flattenTree(v.children, depth + 1))
  })
  return out
}

// 统一解析字段的可选项: 手动选项 > 系统维度(暴露值+是否按层级展示) > 兼容旧 mock 的静态 options
function resolveOptions(field: FieldSchema, dimensions: ReturnType<typeof useStore>['state']['dimensions']) {
  if (field.optionsSource === 'manual') {
    return (field.manualOptions || []).map((o) => ({ value: o.value, label: o.label }))
  }
  if (field.dimensionKey) {
    const dim = dimensions.find((d) => d.key === field.dimensionKey)
    if (dim) {
      const flat = flattenTree(dim.values)
      const exposed = field.exposedValueIds
      const visible = exposed ? flat.filter((v) => exposed.includes(v.valueId)) : flat
      return visible.map((v) => ({
        value: v.valueId,
        label: field.hierarchyDisplay && v.depth > 0 ? `${'  '.repeat(v.depth)}└ ${v.label}` : v.label,
      }))
    }
  }
  return field.options || []
}

// 通用渲染器: 前台对维度无知,只认 schema 三样(字段+控件+联动)
export function SchemaField({ field, value, onChange, hideBadge }: {
  field: FieldSchema; value: any; onChange: (v: any) => void; hideBadge?: boolean
}) {
  const { state } = useStore()
  const badge = identityBadge[field.identity]
  const colClass = { 12: 'col-span-12', 6: 'col-span-6', 4: 'col-span-4', 3: 'col-span-3' }[field.colSpan]
  const options = resolveOptions(field, state.dimensions)

  const renderControl = () => {
    switch (field.widget) {
      case 'select':
        return (
          <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">请选择</option>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )
      case 'multiSelect': {
        const arr: string[] = Array.isArray(value) ? value : []
        const groups = field.exclusiveGroups || []
        const impliedMap = field.impliedValueMap || {}
        // 已选项中,若某已选值的"自动勾选锁定"列表包含 v,则 v 被锁定,不可手动取消
        const lockedSet = new Set<string>()
        arr.forEach((s) => { (impliedMap[s] || []).forEach((v) => lockedSet.add(v)) })
        const groupOf = (v: string) => groups.filter((g) => g.includes(v))

        const toggle = (val: string) => {
          const on = arr.includes(val)
          if (on) {
            if (lockedSet.has(val)) return // 被联动锁定,需先取消触发项
            onChange(arr.filter((x) => x !== val))
            return
          }
          let next = [...arr, val]
          // 互斥分组(§6.6.1): 取消该选项所属"所有"互斥组内的其它已选项(一个选项可属多个组)
          const myGroups = groupOf(val)
          if (myGroups.length) {
            const exclude = new Set(myGroups.flat().filter((x) => x !== val))
            next = next.filter((x) => x === val || !exclude.has(x))
          }
          // 自动勾选锁定: 追加被联动的选项
          const implies = impliedMap[val] || []
          implies.forEach((imp) => { if (!next.includes(imp)) next.push(imp) })
          onChange(next)
        }

        return (
          <div className="flex flex-wrap gap-1.5">
            {options.map((o) => {
              const on = arr.includes(o.value)
              const locked = on && lockedSet.has(o.value)
              return (
                <button key={o.value} type="button" disabled={locked} onClick={() => toggle(o.value)}
                  className={`px-3 h-9 rounded-field text-sm border transition-colors flex items-center gap-1 ${
                    on ? 'bg-brand text-white border-brand' : 'bg-white border-line text-ink hover:border-brand'} ${
                    locked ? 'opacity-70 cursor-not-allowed' : ''}`}>
                  {o.label}{locked && <Lock size={11} />}
                </button>
              )
            })}
          </div>
        )
      }
      case 'tree': {
        const dim = field.dimensionKey ? state.dimensions.find((d) => d.key === field.dimensionKey) : undefined
        const exposed = field.exposedValueIds
        return (
          <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">请选择（树维度）</option>
            {dim?.values
              .filter((v) => !exposed || exposed.includes(v.valueId) || v.children?.some((c) => exposed.includes(c.valueId)))
              .flatMap((v) => [
                <option key={v.valueId} value={v.valueId}>{v.label}</option>,
                ...(v.children?.filter((c) => !exposed || exposed.includes(c.valueId))
                  .map((c) => <option key={c.valueId} value={c.valueId}>&nbsp;&nbsp;└ {c.label}</option>) || []),
              ])}
          </select>
        )
      }
      case 'switch':
        return (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onChange(value === 'true' ? 'false' : 'true')}
              className={`w-11 h-6 rounded-full transition-colors relative ${value === 'true' ? 'bg-brand' : 'bg-gray-300'}`}>
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${value === 'true' ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
            <span className="text-sm text-sub">{value === 'true' ? (field.trueLabel || '是') : (field.falseLabel || '否')}</span>
          </div>
        )
      case 'number':
        return (
          <div className="flex items-center gap-1.5">
            <input type="number" className={inputCls} value={value ?? ''} min={field.min} max={field.max}
              step={field.decimals ? 1 / Math.pow(10, field.decimals) : 1}
              onChange={(e) => onChange(e.target.value)} />
            {field.unit && <span className="text-sm text-sub shrink-0">{field.unit}</span>}
          </div>
        )
      case 'date':
        return <input type="date" className={inputCls} value={value ?? ''} min={field.minDate} max={field.maxDate} onChange={(e) => onChange(e.target.value)} />
      case 'month':
        return <input type="month" className={inputCls} value={value ?? ''} min={field.minDate} max={field.maxDate} onChange={(e) => onChange(e.target.value)} />
      default: {
        const inputMode = field.validationType === 'numeric' || field.validationType === 'percent' ? 'numeric' : undefined
        return (
          <div className="flex items-center gap-1.5">
            <input className={inputCls} value={value ?? ''} maxLength={field.maxLength} inputMode={inputMode}
              onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder || field.label} />
            {field.validationType === 'percent' && <span className="text-sm text-sub shrink-0">%</span>}
          </div>
        )
      }
    }
  }

  return (
    <div className={colClass}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <label className="text-[13px] text-sub">
          {field.label}{field.required && <span className="text-danger ml-0.5">*</span>}
        </label>
        {!hideBadge && <span className={`text-[10px] px-1.5 py-0.5 rounded ${badge.cls}`}>{badge.label}</span>}
      </div>
      {renderControl()}
    </div>
  )
}
