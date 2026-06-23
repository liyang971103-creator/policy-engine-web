import React from 'react'
import { PageHeader, Card, Field, Button, Tag, inputCls, useToast } from '@/components'
import { useStore, genId } from '@/store'
import { valueTypeLabel } from '@/mock/chargeItems'
import type { ChargeItem, ChargingMethod, ConsumptionPeriod } from '@/types'
import { Plus, Trash2 } from 'lucide-react'

// TR 公式由值类型决定: 返点(正向 下游-上游) / 服务费率(反向 上游-下游)
const formulaByValueType: Record<ChargeItem['valueType'], string> = {
  rebate_pct: 'TR = 下游 + 内部补贴 − 上游',
  rebate_amt: 'TR = 下游 + 内部补贴 − 上游',
  service_rate: 'TR = 上游 − 下游（服务费反向）',
}
const maxTiersByType = (t?: ChargeItem['tierType']) => (t === 'range' ? 10 : 3)
const periodLabels: Record<ConsumptionPeriod, string> = {
  daily: '日度', monthly: '月度', quarterly: '季度', yearly: '年度', total: '历史总消耗',
}

const blank = (): ChargeItem => ({
  id: '', code: '', name: '', valueType: 'rebate_pct', isTiered: false, tierType: 'fixed',
  trFormula: 'TR = 下游 + 内部补贴 − 上游',
})

export default function ChargeItemConfig() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const items = state.chargeItems
  const splittableDims = state.dimensions.filter((d) => !d.isChargeItem)
  const [activeId, setActiveId] = React.useState(items[0]?.id ?? '')
  const [isNew, setIsNew] = React.useState(false)
  const [draft, setDraft] = React.useState<ChargeItem>(blank())

  // 选中项变化时,把草稿同步成该项
  React.useEffect(() => {
    if (isNew) return
    const c = items.find((i) => i.id === activeId)
    if (c) setDraft({ ...c })
  }, [activeId, isNew, items])

  const startNew = () => {
    setIsNew(true)
    setDraft({ ...blank(), id: genId('ci'), code: 'CI-NEW', name: '新计费项' })
  }
  const set = (patch: Partial<ChargeItem>) => {
    setDraft((d) => {
      const next = { ...d, ...patch }
      // 值类型改变时自动填充 TR 公式
      if (patch.valueType && patch.valueType !== d.valueType) {
        next.trFormula = formulaByValueType[patch.valueType]
      }
      // 阶梯类型改变时同步最大档位数
      if (patch.tierType && patch.tierType !== d.tierType) {
        next.maxTiers = maxTiersByType(patch.tierType)
      }
      return next
    })
  }

  const save = () => {
    if (!draft.name.trim()) { toast('请填写计费项名称'); return }
    if (isNew) {
      dispatch({ t: 'charge/add', item: draft })
      setIsNew(false); setActiveId(draft.id); toast('已新建计费项')
    } else {
      dispatch({ t: 'charge/update', item: draft }); toast('已保存')
    }
  }
  const toggleDefaultSplitKey = (key: string) => {
    const curr = draft.defaultSplitKeys || []
    set({ defaultSplitKeys: curr.includes(key) ? curr.filter((k) => k !== key) : [...curr, key] })
  }
  const del = (id: string, name: string) => {
    if (window.confirm(`确认删除计费项「${name}」？`)) {
      dispatch({ t: 'charge/delete', id })
      const rest = items.filter((i) => i.id !== id)
      setIsNew(false); setActiveId(rest[0]?.id ?? '')
      toast('已删除')
    }
  }

  return (
    <div>
      <PageHeader title="计费项配置" desc="计费项 = 重维度；双入口（维度中心 / 独立菜单）"
        extra={<Button variant="primary" size="sm" onClick={startNew}><Plus size={14} />新建计费项</Button>} />
      <div className="grid grid-cols-12 gap-4">
        {/* 列表 */}
        <div className="col-span-4 bg-white rounded-card border border-line overflow-hidden max-h-[600px] overflow-y-auto h-fit">
          {isNew && (
            <div className="px-4 py-2.5 border-b border-line bg-brand-light">
              <div className="text-sm text-brand font-medium">{draft.name}（编辑中·未保存）</div>
            </div>
          )}
          {items.map((it) => (
            <div key={it.id} className={`group flex items-center ${activeId === it.id && !isNew ? 'bg-brand-light' : 'hover:bg-canvas'}`}>
              <button onClick={() => { setIsNew(false); setActiveId(it.id) }} className="flex-1 px-4 py-2.5 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-ink">{it.name}</span>
                  {it.isTiered && <Tag color="orange">阶梯</Tag>}
                </div>
                <div className="text-[11px] text-sub">{it.code} · {valueTypeLabel[it.valueType]}</div>
              </button>
              <button onClick={() => del(it.id, it.name)} className="px-2 text-gray-300 hover:text-danger opacity-0 group-hover:opacity-100" title="删除"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        {/* 编辑器 */}
        <div className="col-span-8 space-y-4">
          <Card title="基础信息">
            <div className="grid grid-cols-12 gap-4">
              <Field label="计费项名称" required span={6}>
                <input className={inputCls} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
              </Field>
              <Field label="编号" span={6}>
                <input className={inputCls} value={draft.code} onChange={(e) => set({ code: e.target.value })}
                  readOnly={!isNew} disabled={!isNew} />
                {!isNew && <p className="text-xs text-sub mt-1">编号创建后不可修改</p>}
              </Field>
              <Field label="值类型" required span={6}>
                <select className={inputCls} value={draft.valueType} onChange={(e) => set({ valueType: e.target.value as any })}>
                  <option value="rebate_pct">返点比例 %</option>
                  <option value="rebate_amt">返点金额 $</option>
                  <option value="service_rate">服务费率 %</option>
                </select>
              </Field>
            </div>
          </Card>

          <Card title="TR 计算层">
            <div className="grid grid-cols-12 gap-4">
              <Field label="TR 公式（由值类型决定）" span={12}>
                <input className={`${inputCls} bg-canvas text-sub`} value={draft.trFormula || '不参与 TR'} readOnly />
                <p className="text-xs text-sub mt-1.5">返点类正向（下游−上游），服务费率反向（上游−下游）。</p>
              </Field>
            </div>
          </Card>

          <Card title="默认拆分键">
            <div className="text-xs text-sub mb-3">在计费项池预设默认拆分维度；拖入版本的「返点信息」时会自动带入，版本内仍可覆盖。</div>
            <div className="grid grid-cols-2 gap-2">
              {splittableDims.map((d) => (
                <label key={d.key} className="flex items-center gap-2 px-3 py-2 rounded border border-line hover:bg-canvas cursor-pointer text-sm">
                  <input type="checkbox" checked={draft.defaultSplitKeys?.includes(d.key) || false} onChange={() => toggleDefaultSplitKey(d.key)} />
                  <span className="text-ink">{d.name}</span>
                  <span className="text-[11px] text-sub ml-auto">{d.key}</span>
                </label>
              ))}
            </div>
            {(!draft.defaultSplitKeys || draft.defaultSplitKeys.length === 0) && <p className="text-xs text-sub mt-2">未配置默认拆分键：应用到版本时默认不拆分，仍可在版本里手动选择。</p>}
          </Card>

          <Card title="阶梯配置">
            <div className="grid grid-cols-12 gap-4">
              <Field label="是否支持阶梯" span={6}>
                <button type="button" onClick={() => set({ isTiered: !draft.isTiered })}
                  className={`w-11 h-6 rounded-full transition-colors relative ${draft.isTiered ? 'bg-brand' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${draft.isTiered ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
              </Field>
              {draft.isTiered && (
                <>
                  <Field label="档位类型" span={6}>
                    <select className={inputCls} value={draft.tierType} onChange={(e) => set({ tierType: e.target.value as any })}>
                      <option value="fixed">固定档位</option><option value="range">自由区间</option>
                    </select>
                  </Field>
                  <Field label="最大档位数" span={6}>
                    <input className={`${inputCls} bg-canvas`} value={draft.maxTiers || maxTiersByType(draft.tierType)} readOnly />
                    <p className="text-xs text-sub mt-1">固定档位≤3，自由区间≤10</p>
                  </Field>
                  <Field label="计费方式（多选）" span={6}>
                    <div className="flex gap-3">
                      {(['cumulative', 'interval'] as ChargingMethod[]).map((m) => (
                        <label key={m} className="flex items-center gap-1.5 text-sm cursor-pointer">
                          <input type="checkbox" checked={draft.chargingMethods?.includes(m)}
                            onChange={(e) => {
                              const curr = draft.chargingMethods || []
                              set({ chargingMethods: e.target.checked ? [...curr, m] : curr.filter((x) => x !== m) })
                            }} />
                          {m === 'cumulative' ? '累计' : '区间'}
                        </label>
                      ))}
                    </div>
                  </Field>
                  <Field label="允许的消耗周期（多选）" span={6}>
                    <div className="flex flex-wrap gap-3">
                      {(['monthly', 'quarterly', 'yearly'] as ConsumptionPeriod[]).map((p) => (
                        <label key={p} className="flex items-center gap-1.5 text-sm cursor-pointer">
                          <input type="checkbox" checked={draft.allowedPeriods?.includes(p)}
                            onChange={(e) => {
                              const curr = draft.allowedPeriods || []
                              set({ allowedPeriods: e.target.checked ? [...curr, p] : curr.filter((x) => x !== p) })
                            }} />
                          {periodLabels[p]}
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-sub mt-1.5">消耗周期是阶梯的累计统计窗口，BD 填单时从中选。</p>
                  </Field>
                  {draft.tierType === 'fixed' && (
                    <Field label="档位名称列表" span={12}>
                      <div className="flex gap-2">
                        {(draft.tierNames || ['第一阶梯', '第二阶梯', '第三阶梯']).map((name, i) => (
                          <input key={i} className={inputCls} value={name}
                            onChange={(e) => {
                              const names = [...(draft.tierNames || ['第一阶梯', '第二阶梯', '第三阶梯'])]
                              names[i] = e.target.value
                              set({ tierNames: names })
                            }} />
                        ))}
                      </div>
                      <p className="text-xs text-sub mt-1.5">固定档位只有名称，无具体起止数值（BD 填单时选档位、填返点值）。</p>
                    </Field>
                  )}
                  {draft.tierType === 'range' && (
                    <Field label="默认起止模板（BD 填单时预填）" span={12}>
                      <div className="space-y-2">
                        {(draft.defaultTierTemplate || [{ start: 0, end: 1000 }, { start: 1000, end: null }]).map((t, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="text-xs text-sub w-16">第 {i + 1} 档</span>
                            <input type="number" className={inputCls} value={t.start}
                              onChange={(e) => {
                                const tpl = [...(draft.defaultTierTemplate || [])]
                                tpl[i].start = Number(e.target.value)
                                set({ defaultTierTemplate: tpl })
                              }} />
                            <span className="text-sub">～</span>
                            <input type="number" className={inputCls} value={t.end ?? ''} placeholder="留空表示无上限"
                              onChange={(e) => {
                                const tpl = [...(draft.defaultTierTemplate || [])]
                                tpl[i].end = e.target.value === '' ? null : Number(e.target.value)
                                set({ defaultTierTemplate: tpl })
                              }} />
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-sub mt-1.5">最后一档 end 留空表示无上限（存 null）。</p>
                    </Field>
                  )}
                </>
              )}
            </div>
            {draft.isTiered && <p className="text-xs text-sub mt-2">仅阶梯计费项有消耗周期（按月/按季统计累计消耗看落哪档）。</p>}
          </Card>

          <div className="flex justify-end gap-2">
            {isNew && <Button variant="default" onClick={() => { setIsNew(false); setActiveId(items[0]?.id ?? '') }}>取消</Button>}
            <Button variant="primary" onClick={save}>{isNew ? '创建' : '保存修改'}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
