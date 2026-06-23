import React from 'react'
import { Card, Field, Button, Tag, ChipInput, inputCls, useToast } from '@/components'
import { useStore, genId } from '@/store'
import type { AdvScopeType, ConsumptionPeriod, DownstreamRecord } from '@/types'
import { Info, Plus, X } from 'lucide-react'

const scopes: { key: AdvScopeType; label: string }[] = [
  { key: 'all', label: '全体' }, { key: 'include', label: '指定' },
  { key: 'exclude', label: '排除' }, { key: 'single', label: '单一' },
]

const periodLabel: Record<ConsumptionPeriod, string> = {
  daily: '按日', monthly: '按月', quarterly: '按季', yearly: '按年', total: '历史总消耗',
}

// 拍平层级维度枚举为 label 列表 (用于下拉选项)
function flattenLabels(values: { label: string; children?: any[] }[]): string[] {
  const out: string[] = []
  for (const v of values) {
    if (v.children?.length) out.push(...flattenLabels(v.children))
    else out.push(v.label)
  }
  return out
}

export default function SingleEntry({ onSaved }: { onSaved: () => void }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const items = state.chargeItems
  const dims = state.dimensions
  const businessTypeOpts = flattenLabels(dims.find((d) => d.key === 'businessType')?.values ?? [])
  const mediaOpts = flattenLabels(dims.find((d) => d.key === 'media')?.values ?? [])
  const custOpts = flattenLabels(dims.find((d) => d.key === 'customerType')?.values ?? [])
  const indOpts = flattenLabels(dims.find((d) => d.key === 'industry')?.values ?? [])
  const overseasOpts = flattenLabels(dims.find((d) => d.key === 'overseas')?.values ?? [])
  const rebateRegionOpts = flattenLabels(dims.find((d) => d.key === 'rebateRegion')?.values ?? [])
  const openRegionOpts = flattenLabels(dims.find((d) => d.key === 'openRegion')?.values ?? [])
  const adTypeOpts = flattenLabels(dims.find((d) => d.key === 'adType')?.values ?? [])

  const [businessType, setBusinessType] = React.useState<string[]>(businessTypeOpts[0] ? [businessTypeOpts[0]] : [])
  const toggleBusinessType = (o: string) => setBusinessType((p) => p.includes(o) ? p.filter((x) => x !== o) : [...p, o])
  const [chargeId, setChargeId] = React.useState(items[0]?.id ?? '')
  const [media, setMedia] = React.useState(mediaOpts[0] ?? '')
  const [custType, setCustType] = React.useState(custOpts[0] ?? '')
  const [industry, setIndustry] = React.useState(indOpts[0] ?? '')
  const [overseas, setOverseas] = React.useState(overseasOpts[0] ?? '')
  const [rebateRegion, setRebateRegion] = React.useState('')
  const [openRegion, setOpenRegion] = React.useState('')
  const [adType, setAdType] = React.useState('')
  const [scope, setScope] = React.useState<AdvScopeType>('all')
  const [advIds, setAdvIds] = React.useState<string[]>([])
  const [cycle, setCycle] = React.useState<ConsumptionPeriod>('monthly')
  const [value, setValue] = React.useState('')
  const [tiers, setTiers] = React.useState([{ from: '0', to: '', value: '' }])
  const [trEnabled, setTrEnabled] = React.useState(false)
  const [internalSubsidy, setInternalSubsidy] = React.useState('')
  const [effFrom, setEffFrom] = React.useState('2026-01-01')
  const [effTo, setEffTo] = React.useState('2026-06-30')
  const charge = items.find((i) => i.id === chargeId)
  const allowedPeriods = charge?.allowedPeriods ?? ['monthly', 'quarterly']

  React.useEffect(() => {
    if (charge?.isTiered && !allowedPeriods.includes(cycle)) setCycle(allowedPeriods[0])
  }, [chargeId])

  const reset = () => {
    setScope('all'); setAdvIds([]); setValue(''); setTiers([{ from: '0', to: '', value: '' }]); setTrEnabled(false); setInternalSubsidy('')
  }

  const save = () => {
    if (!charge) { toast('请选择计费项'); return }
    if (!charge.isTiered && !value.trim()) { toast('请填写值'); return }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const rec: DownstreamRecord = {
      id: genId('DR'),
      code: 'DR-' + Math.floor(2000 + Math.random() * 8000),
      businessType: businessType.length ? businessType : ['未分类'],
      chargeItemId: charge.id, chargeItemName: charge.name, media,
      advScopeType: scope, advIdList: scope === 'all' ? [] : advIds,
      dimSummary: {},
      isOverseas: overseas ? overseas === '是' : undefined,
      adType: adType || undefined,
      industry: industry || undefined,
      customerType: custType || undefined,
      rebateRegion: rebateRegion || undefined,
      openRegion: openRegion || undefined,
      isTiered: charge.isTiered,
      value: charge.isTiered ? undefined : Number(value),
      consumeCycle: charge.isTiered ? cycle : undefined,
      tiers: charge.isTiered ? tiers.filter((t) => t.value).map((t) => ({ from: Number(t.from) || 0, to: t.to ? Number(t.to) : undefined, value: Number(t.value) })) : undefined,
      trEnabled,
      internalSubsidy: trEnabled && internalSubsidy.trim() ? Number(internalSubsidy) : undefined,
      status: 'active', effectiveFrom: effFrom, effectiveTo: effTo, createdAt: now,
      changeHistory: [{ date: now, author: '当前用户', summary: '单条录入创建' }],
    }
    dispatch({ t: 'record/add', record: rec })
    toast('已保存，记录已进入列表')
    reset()
    onSaved()
  }

  return (
    <div className="space-y-4 max-w-4xl">
      {/* 计费项与维度区 */}
      <Card title="计费项与维度">
        <div className="grid grid-cols-12 gap-4">
          <Field label="业务类型（可多选）" required span={6}>
            <div className="flex flex-wrap gap-1.5">
              {businessTypeOpts.map((o) => (
                <button key={o} type="button" onClick={() => toggleBusinessType(o)}
                  className={`px-2.5 h-7 rounded-field text-xs border ${businessType.includes(o) ? 'bg-brand text-white border-brand' : 'bg-white border-line text-ink hover:border-brand'}`}>
                  {o}
                </button>
              ))}
            </div>
          </Field>
          <Field label="计费项" required span={6}>
            <select className={inputCls} value={chargeId} onChange={(e) => setChargeId(e.target.value)}>
              {items.map((it) => <option key={it.id} value={it.id}>{it.name}（{it.code}）</option>)}
            </select>
          </Field>
          <Field label="媒体平台" span={6}>
            <select className={inputCls} value={media} onChange={(e) => setMedia(e.target.value)}>
              {mediaOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="客户类型" span={6}>
            <select className={inputCls} value={custType} onChange={(e) => setCustType(e.target.value)}>
              {custOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="产品行业" span={6}>
            <select className={inputCls} value={industry} onChange={(e) => setIndustry(e.target.value)}>
              {indOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="是否海外户" span={6}>
            <select className={inputCls} value={overseas} onChange={(e) => setOverseas(e.target.value)}>
              {overseasOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="返点国家区域划分" span={6}>
            <select className={inputCls} value={rebateRegion} onChange={(e) => setRebateRegion(e.target.value)}>
              <option value="">不限制</option>
              {rebateRegionOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="开户地区" span={6}>
            <select className={inputCls} value={openRegion} onChange={(e) => setOpenRegion(e.target.value)}>
              <option value="">不限制</option>
              {openRegionOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="广告类型" span={6}>
            <select className={inputCls} value={adType} onChange={(e) => setAdType(e.target.value)}>
              <option value="">不限制</option>
              {adTypeOpts.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
        </div>
      </Card>

      {/* 广告主范围区 — 视觉隔离 */}
      <div className="border-2 border-dashed border-brand/40 rounded-card bg-brand-light/30 p-4">
        <div className="flex items-center gap-1.5 mb-3 text-sm font-medium text-brand">
          <Info size={14} />广告主范围 · 独立过滤层 · 不进偏序
        </div>
        <div className="flex gap-1.5 mb-3">
          {scopes.map((s) => (
            <button key={s.key} onClick={() => setScope(s.key)}
              className={`px-3 h-8 rounded-field text-sm border ${scope === s.key ? 'bg-brand text-white border-brand' : 'bg-white border-line text-ink hover:border-brand'}`}>
              {s.label}
            </button>
          ))}
        </div>
        {(scope === 'include' || scope === 'exclude' || scope === 'single') && (
          <ChipInput value={advIds} onChange={setAdvIds} placeholder="粘贴广告主 ID（空格/逗号/换行批量）" />
        )}
        {scope === 'all' && <p className="text-xs text-sub">对全体广告主生效。</p>}
      </div>

      {/* 值与阶梯区 */}
      <Card title="值与阶梯">
        {!charge?.isTiered ? (
          <Field label="值（非阶梯 · 单值 · 无消耗周期）" span={6}>
            <div className="flex items-center gap-2">
              <input className={inputCls + ' max-w-[200px]'} placeholder="单值" value={value} onChange={(e) => setValue(e.target.value)} />
              <span className="text-sm text-sub">{charge?.valueType === 'rebate_amt' ? '$' : '%'}</span>
            </div>
          </Field>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Tag color="orange">阶梯计费项</Tag>
              <label className="text-sm text-sub">消耗周期（阶梯专属，取自计费项允许周期）</label>
              <select className="h-8 px-2 text-sm border border-line rounded" value={cycle} onChange={(e) => setCycle(e.target.value as ConsumptionPeriod)}>
                {allowedPeriods.map((p) => <option key={p} value={p}>{periodLabel[p]}</option>)}
              </select>
            </div>
            <table className="w-full text-sm">
              <thead className="text-xs text-sub"><tr>
                <th className="text-left font-normal pb-1.5">起（≥）</th><th className="text-left font-normal pb-1.5">止（&lt;）</th>
                <th className="text-left font-normal pb-1.5">值</th><th></th>
              </tr></thead>
              <tbody>
                {tiers.map((t, i) => (
                  <tr key={i}>
                    {(['from', 'to', 'value'] as const).map((k) => (
                      <td key={k} className="pr-2 py-1"><input className={inputCls + ' h-8'} value={t[k]}
                        onChange={(e) => setTiers(tiers.map((x, idx) => idx === i ? { ...x, [k]: e.target.value } : x))} /></td>
                    ))}
                    <td><button onClick={() => setTiers(tiers.filter((_, idx) => idx !== i))} className="text-gray-400 hover:text-danger"><X size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Button variant="dashed" size="sm" className="mt-2" onClick={() => setTiers([...tiers, { from: '', to: '', value: '' }])}>
              <Plus size={14} />添加档位
            </Button>
          </div>
        )}
      </Card>

      {/* TR + 生效期 */}
      <Card title="TR 与生效期">
        <label className="flex items-center gap-2 mb-3 cursor-pointer">
          <input type="checkbox" checked={trEnabled} onChange={(e) => setTrEnabled(e.target.checked)} />
          <span className="text-sm text-ink">参与 TR 计算</span>
          <span className="text-xs text-sub">公式 TR = 下游值 + 公司补贴比例(内部) − 上游值</span>
        </label>
        <div className="grid grid-cols-12 gap-4">
          {trEnabled && (
            <Field label="公司补贴比例-内部" span={6}>
              <input className={inputCls} placeholder="TR 加项，可留空" value={internalSubsidy} onChange={(e) => setInternalSubsidy(e.target.value)} />
            </Field>
          )}
          <Field label="生效起" span={6}><input type="date" className={inputCls} value={effFrom} onChange={(e) => setEffFrom(e.target.value)} /></Field>
          <Field label="生效止" span={6}><input type="date" className={inputCls} value={effTo} onChange={(e) => setEffTo(e.target.value)} /></Field>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="default" onClick={reset}>重置</Button>
        <Button variant="primary" onClick={save}>保存记录</Button>
      </div>
    </div>
  )
}
