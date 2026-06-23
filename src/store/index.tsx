import React from 'react'
import { dimensions as seedDims } from '@/mock/dimensions'
import { chargeItems as seedCharges } from '@/mock/chargeItems'
import { downstreamRecords as seedRecords } from '@/mock/downstreamRecords'
import type { Dimension, DimensionValue, ChargeItem, DownstreamRecord } from '@/types'

// ============ 内存数据 store (刷新清空,够演示) ============
interface StoreState {
  dimensions: Dimension[]
  chargeItems: ChargeItem[]
  records: DownstreamRecord[]
}
type Action =
  // 维度枚举值 增删改 (支持层级路径)
  | { t: 'dim/addValue'; dimKey: string; parentId?: string; value: DimensionValue }
  | { t: 'dim/updateValue'; dimKey: string; valueId: string; label: string }
  | { t: 'dim/deleteValue'; dimKey: string; valueId: string }
  // 计费项 增删改
  | { t: 'charge/add'; item: ChargeItem }
  | { t: 'charge/update'; item: ChargeItem }
  | { t: 'charge/delete'; id: string }
  // 下游记录 增删改/失效
  | { t: 'record/add'; record: DownstreamRecord }
  | { t: 'record/update'; record: DownstreamRecord }
  | { t: 'record/delete'; id: string }
  | { t: 'record/expire'; id: string }
  | { t: 'record/importBatch'; records: DownstreamRecord[] }

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

function mapTree(vs: DimensionValue[], fn: (v: DimensionValue) => DimensionValue | null): DimensionValue[] {
  const out: DimensionValue[] = []
  for (const v of vs) {
    const mapped = fn(v)
    if (mapped === null) continue
    if (mapped.children) mapped.children = mapTree(mapped.children, fn)
    out.push(mapped)
  }
  return out
}
function addUnderParent(vs: DimensionValue[], parentId: string | undefined, node: DimensionValue): DimensionValue[] {
  if (!parentId) return [...vs, node]
  return vs.map((v) => {
    if (v.valueId === parentId) return { ...v, children: [...(v.children || []), node] }
    if (v.children) return { ...v, children: addUnderParent(v.children, parentId, node) }
    return v
  })
}

function reducer(state: StoreState, a: Action): StoreState {
  switch (a.t) {
    case 'dim/addValue':
      return { ...state, dimensions: state.dimensions.map((d) =>
        d.key === a.dimKey ? { ...d, updatedAt: nowStamp(), values: addUnderParent(d.values, a.parentId, a.value) } : d) }
    case 'dim/updateValue':
      return { ...state, dimensions: state.dimensions.map((d) =>
        d.key === a.dimKey ? { ...d, updatedAt: nowStamp(), values: mapTree(d.values, (v) => v.valueId === a.valueId ? { ...v, label: a.label } : v) } : d) }
    case 'dim/deleteValue':
      return { ...state, dimensions: state.dimensions.map((d) =>
        d.key === a.dimKey ? { ...d, updatedAt: nowStamp(), values: mapTree(d.values, (v) => v.valueId === a.valueId ? null : v) } : d) }
    case 'charge/add':
      return { ...state, chargeItems: [a.item, ...state.chargeItems] }
    case 'charge/update':
      return { ...state, chargeItems: state.chargeItems.map((c) => c.id === a.item.id ? a.item : c) }
    case 'charge/delete':
      return { ...state, chargeItems: state.chargeItems.filter((c) => c.id !== a.id) }
    case 'record/add':
      return { ...state, records: [a.record, ...state.records] }
    case 'record/update':
      return { ...state, records: state.records.map((r) => r.id === a.record.id ? a.record : r) }
    case 'record/delete':
      return { ...state, records: state.records.filter((r) => r.id !== a.id) }
    case 'record/expire':
      return { ...state, records: state.records.map((r) => r.id === a.id ? { ...r, status: 'expired' } : r) }
    case 'record/importBatch':
      return { ...state, records: [...a.records, ...state.records] }
    default:
      return state
  }
}

const StoreCtx = React.createContext<{ state: StoreState; dispatch: React.Dispatch<Action> } | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = React.useReducer(reducer, undefined, () => ({
    dimensions: clone(seedDims),
    chargeItems: clone(seedCharges),
    records: clone(seedRecords),
  }))
  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = React.useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

// id 生成器
let seq = 1000
export const genId = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${seq++}`

// 时间戳 YYYY-MM-DD HH:mm
const nowStamp = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
