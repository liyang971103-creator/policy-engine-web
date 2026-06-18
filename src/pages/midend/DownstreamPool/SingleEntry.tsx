import React from 'react'
import { Card, Field, Button, Tag, ChipInput, inputCls, useToast } from '@/components'
import { useStore, genId } from '@/store'
import type { AdvScopeType, DownstreamRecord } from '@/types'
import { Info, Plus, X } from 'lucide-react'

const scopes: { key: AdvScopeType; label: string }[] = [
  { key: 'all', label: '全体' }, { key: 'include', label: '指定' },
  { key: 'exclude', label: '排除' }, { key: 'single', label: '单一' },
]

export default function SingleEntry({ onSaved }: { onSaved: () => void }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const items = state.chargeItems
  const [chargeId, setChargeId] = React.useState(items[0]?.id ?? '')
  const [media, setMedia] = React.useState('字节')
  const [custType, setCustType] = React.useState('核心代理')
  const [industry, setIndustry] = React.useState('TTS')
  const [scope, setScope] = React.useState<AdvScopeType>('all')
  const [advIds, setAdvIds] = React.useState<string[]>([])
  const [cycle, setCycle] = React.useState<'month' | 'quarter'>('month')
  const [value, setValue] = React.useState('')
  const [tiers, setTiers] = React.useState([{ from: '0', to: '', value: '' }])
  const [trEnabled, setTrEnabled] = React.useState(false)
  const [effFrom, setEffFrom] = React.useState('2026-01-01')
  const [effTo, setEffTo] = React.useState('2026-06-30')
  const charge = items.find((i) => i.id === chargeId)

  const reset = () => {
    setScope('all'); setAdvIds([]); setValue(''); setTiers([{ from: '0', to: '', value: '' }]); setTrEnabled(false)
  }

  const save = () => {
    if (!charge) { toast('请选择计费项'); return }
    if (!charge.isTiered && !value.trim()) { toast('请填写值'); return }
    const rec: DownstreamRecord = {
      id: genId('DR'),
      code: 'DR-' + Math.floor(2000 + Math.random() * 8000),
      chargeItemId: charge.id, chargeItemName: charge.name, media,
      advScopeType: scope, advIdList: scope === 'all' ? [] : advIds,
      dimSummary: { 客户类型: custType, 行业: industry },
      isTiered: charge.isTiered,
      value: charge.isTiered ? undefined : Number(value),
      consumeCycle: charge.isTiered ? cycle : undefined,
      tiers: charge.isTiered ? tiers.filter((t) => t.value).map((t) => ({ from: Number(t.from) || 0, to: t.to ? Number(t.to) : undefined, value: Number(t.value) })) : undefined,
      trEnabled, status: 'active', effectiveFrom: effFrom, effectiveTo: effTo,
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
          <Field label="计费项" required span={6}>
            <select className={inputCls} value={chargeId} onChange={(e) => setChargeId(e.target.value)}>
              {items.map((it) => <option key={it.id} value={it.id}>{it.name}（{it.code}）</option>)}
            </select>
          </Field>
          <Field label="媒体平台" span={6}>
            <select className={inputCls} value={media} onChange={(e) => setMedia(e.target.value)}><option>字节</option><option>Facebook</option><option>YouTube</option></select>
          </Field>
          <Field label="客户类型" span={6}>
            <select className={inputCls} value={custType} onChange={(e) => setCustType(e.target.value)}><option>核心代理</option><option>普通代理</option><option>品牌直客</option><option>效果直客</option></select>
          </Field>
          <Field label="产品行业" span={6}>
            <select className={inputCls} value={industry} onChange={(e) => setIndustry(e.target.value)}><option>TTS</option><option>Web-EC</option><option>IAA 游戏</option><option>短剧</option></select>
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
              <label className="text-sm text-sub">消耗周期（阶梯专属）</label>
              <select className="h-8 px-2 text-sm border border-line rounded" value={cycle} onChange={(e) => setCycle(e.target.value as any)}>
                <option value="month">按月</option><option value="quarter">按季</option>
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
          <span className="text-xs text-sub">公式 TR = 下游 + 内部补贴 − 上游</span>
        </label>
        <div className="grid grid-cols-12 gap-4">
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
