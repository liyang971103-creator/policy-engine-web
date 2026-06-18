import React from 'react'
import { Button, Tag, inputCls } from '@/components'
import { Search, X, Plus } from 'lucide-react'
import { useStore } from '@/store'
import { valueTypeLabel } from '@/mock/chargeItems'
import type { ChargeItem } from '@/types'

type Tier = { from: string; to: string; value: string }
export interface RebateState {
  [chargeItemId: string]: { value?: string; cycle?: 'month' | 'quarter'; tiers?: Tier[] }
}

// 选用优先 + 卡片式. 非阶梯卡=单值; 阶梯卡=档位区; 消耗周期只在阶梯卡卡片头. TR 列不显示(提交后才算)
export function RebateCards({ chargeItemIds, state, setState }: {
  chargeItemIds: string[]; state: RebateState; setState: React.Dispatch<React.SetStateAction<RebateState>>
}) {
  const { state: store } = useStore()
  const [q, setQ] = React.useState('')
  const allCharges = store.chargeItems
  const items = allCharges.filter((c) => chargeItemIds.includes(c.id))
  const filtered = items.filter((c) => c.name.includes(q) || c.code.includes(q))
  const selectedIds = Object.keys(state)
  const selectedCount = selectedIds.length
  const filledCount = selectedIds.filter((id) => {
    const s = state[id]
    return s.value || (s.tiers && s.tiers.some((t) => t.value))
  }).length

  const toggle = (c: ChargeItem) => {
    setState((prev) => {
      const next = { ...prev }
      if (next[c.id]) delete next[c.id]
      else next[c.id] = c.isTiered ? { cycle: 'month', tiers: [{ from: '0', to: '', value: '' }] } : { value: '' }
      return next
    })
  }

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* 左侧计费项清单 */}
      <div className="col-span-4 border border-line rounded-card bg-white overflow-hidden">
        <div className="p-3 border-b border-line">
          <div className="relative">
            <Search size={15} className="absolute left-2.5 top-2.5 text-gray-400" />
            <input className={inputCls + ' pl-8'} placeholder="搜索计费项" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {filtered.map((c) => {
            const on = !!state[c.id]
            return (
              <button key={c.id} onClick={() => toggle(c)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-left border-b border-line/60 hover:bg-canvas ${on ? 'bg-brand-light' : ''}`}>
                <div>
                  <div className="text-sm text-ink flex items-center gap-1.5">
                    {c.name}{c.isTiered && <Tag color="orange">阶梯</Tag>}
                  </div>
                  <div className="text-[11px] text-sub">{c.code} · {valueTypeLabel[c.valueType]}</div>
                </div>
                <div className={`w-4 h-4 rounded border flex items-center justify-center ${on ? 'bg-brand border-brand text-white' : 'border-line'}`}>
                  {on && '✓'}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* 右侧卡片区 */}
      <div className="col-span-8">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm text-sub">已填 <b className="text-ink">{filledCount}</b> / 已选 <b className="text-ink">{selectedCount}</b></div>
        </div>
        {selectedCount === 0 && (
          <div className="border border-dashed border-line rounded-card py-16 text-center text-sub text-sm">
            从左侧勾选计费项 → 此处生成卡片
          </div>
        )}
        <div className="space-y-3">
          {selectedIds.map((id) => {
            const c = allCharges.find((x) => x.id === id)!
            const s = state[id]
            const setS = (patch: any) => setState((p) => ({ ...p, [id]: { ...p[id], ...patch } }))
            return (
              <div key={id} className="border border-line rounded-card bg-white">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-line">
                  <div className="flex items-center gap-2 text-sm font-medium text-ink">
                    {c.name}<span className="text-[11px] text-sub font-normal">{valueTypeLabel[c.valueType]}</span>
                    {/* 消耗周期只在阶梯卡的卡片头出现 */}
                    {c.isTiered && (
                      <select className="ml-2 h-7 px-2 text-xs border border-line rounded" value={s.cycle}
                        onChange={(e) => setS({ cycle: e.target.value })}>
                        <option value="month">消耗周期：按月</option>
                        <option value="quarter">消耗周期：按季</option>
                      </select>
                    )}
                  </div>
                  <button onClick={() => toggle(c)} className="text-gray-400 hover:text-danger"><X size={16} /></button>
                </div>
                <div className="p-4">
                  {!c.isTiered ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-sub w-12">值</span>
                      <input className={inputCls + ' max-w-[200px]'} placeholder="留空待谈" value={s.value ?? ''}
                        onChange={(e) => setS({ value: e.target.value })} />
                      <span className="text-sm text-sub">{c.valueType === 'rebate_amt' ? '$' : '%'}</span>
                    </div>
                  ) : (
                    <TierTable tierType={c.tierType!} tiers={s.tiers || []} onChange={(tiers) => setS({ tiers })} />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function TierTable({ tierType, tiers, onChange }: { tierType: 'fixed' | 'range'; tiers: Tier[]; onChange: (t: Tier[]) => void }) {
  const set = (i: number, patch: Partial<Tier>) => onChange(tiers.map((t, idx) => idx === i ? { ...t, ...patch } : t))
  return (
    <div>
      <div className="text-xs text-sub mb-2">{tierType === 'fixed' ? '固定档位' : '自由区间'}（按累计消耗落档）</div>
      <table className="w-full text-sm">
        <thead><tr className="text-xs text-sub">
          <th className="text-left font-normal pb-1.5">起（≥）</th><th className="text-left font-normal pb-1.5">止（&lt;）</th>
          <th className="text-left font-normal pb-1.5">值</th><th></th>
        </tr></thead>
        <tbody>
          {tiers.map((t, i) => (
            <tr key={i}>
              <td className="pr-2 py-1"><input className={inputCls + ' h-8'} value={t.from} onChange={(e) => set(i, { from: e.target.value })} /></td>
              <td className="pr-2 py-1"><input className={inputCls + ' h-8'} placeholder="∞" value={t.to} onChange={(e) => set(i, { to: e.target.value })} /></td>
              <td className="pr-2 py-1"><input className={inputCls + ' h-8'} placeholder="留空待谈" value={t.value} onChange={(e) => set(i, { value: e.target.value })} /></td>
              <td><button onClick={() => onChange(tiers.filter((_, idx) => idx !== i))} className="text-gray-400 hover:text-danger"><X size={14} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button variant="dashed" size="sm" className="mt-2" onClick={() => onChange([...tiers, { from: '', to: '', value: '' }])}>
        <Plus size={14} />添加档位
      </Button>
    </div>
  )
}
