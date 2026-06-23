import React from 'react'
import { Button, Card, Field, Stepper, inputCls, Tag } from '@/components'
import { Plus, X, ArrowLeftRight } from 'lucide-react'
import { useStore } from '@/store'
import { valueTypeLabel } from '@/mock/chargeItems'
import PolicyEditModal from '../PolicyEditModal'
import type { FieldSchema, PolicySchema } from '@/types'
import type { RebateState } from '../PolicyEditModal/RebateCards'

const STEPS = ['客户信息', '产品报价配置', '合同信息']

const periodLabel: Record<string, string> = { month: '按月', quarter: '按季' }

interface QuoteRow {
  id: number
  media: string
  policyFrom: string
  policyTo: string
  versionId?: string
  schema?: PolicySchema       // 保存政策时落定的 schema(用于行内只读摘要渲染)
  values: Record<string, any>
  rebate: RebateState
  configured: boolean
}
let rowSeq = 1
const newRow = (): QuoteRow => ({
  id: rowSeq++, media: '', policyFrom: '', policyTo: '',
  values: {}, rebate: {}, configured: false,
})

// 拍平维度树为 id->label 映射,用于把 schema 字段存的 valueId 还原为可读文案
function flattenLabelMap(values: { valueId: string; label: string; children?: any[] }[], map: Record<string, string> = {}) {
  for (const v of values) {
    map[v.valueId] = v.label
    if (v.children?.length) flattenLabelMap(v.children, map)
  }
  return map
}

export default function QuoteCreate() {
  const { state } = useStore()
  const [step, setStep] = React.useState(0)
  const [rows, setRows] = React.useState<QuoteRow[]>([newRow()])
  const [policyRowId, setPolicyRowId] = React.useState<number | null>(null)
  const [customer, setCustomer] = React.useState({ name: '', type: '', contact: '' })

  const setRow = (id: number, patch: Partial<QuoteRow>) =>
    setRows((rs) => rs.map((r) => r.id === id ? { ...r, ...patch } : r))

  const policyRow = rows.find((r) => r.id === policyRowId) ?? null

  // 把字段值(可能是维度 valueId / switch 的 true/false / 普通文本)还原为展示文案
  const fieldDisplay = (field: FieldSchema, value: any): string => {
    if (value === undefined || value === null || value === '') return '—'
    if (field.widget === 'switch') return value === 'true' ? (field.trueLabel || '是') : (field.falseLabel || '否')
    if (field.widget === 'multiSelect') {
      const arr: string[] = Array.isArray(value) ? value : []
      if (field.dimensionKey) {
        const dim = state.dimensions.find((d) => d.key === field.dimensionKey)
        const map = dim ? flattenLabelMap(dim.values) : {}
        return arr.map((v) => map[v] ?? v).join('、') || '—'
      }
      return arr.join('、') || '—'
    }
    if ((field.widget === 'select' || field.widget === 'tree') && field.dimensionKey) {
      const dim = state.dimensions.find((d) => d.key === field.dimensionKey)
      const map = dim ? flattenLabelMap(dim.values) : {}
      return map[value] ?? value
    }
    if (field.widget === 'select' && field.optionsSource === 'manual') {
      const opt = field.manualOptions?.find((o) => o.value === value)
      return opt?.label ?? value
    }
    return String(value) + (field.unit ? field.unit : field.validationType === 'percent' ? '%' : '')
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-ink">新建报价单</h1>
        <Stepper steps={STEPS} current={step} />
      </div>

      {/* 第1步 */}
      {step === 0 && (
        <Card title="客户信息">
          <div className="grid grid-cols-12 gap-4">
            <Field label="客户名称" required span={6}>
              <input className={inputCls} value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="输入客户名称" />
            </Field>
            <Field label="客户类型" span={6}>
              <select className={inputCls} value={customer.type} onChange={(e) => setCustomer({ ...customer, type: e.target.value })}>
                <option value="">请选择</option><option>直客</option><option>代理商</option>
              </select>
            </Field>
            <Field label="联系人" span={6}>
              <input className={inputCls} value={customer.contact} onChange={(e) => setCustomer({ ...customer, contact: e.target.value })} />
            </Field>
            <Field label="结算货币" span={6}>
              <select className={inputCls}><option>USD</option><option>CNY</option><option>SGD</option></select>
            </Field>
          </div>
        </Card>
      )}

      {/* 第2步: 核心 — 卡片化报价行 */}
      {step === 1 && (
        <div>
          <div className="space-y-3">
            {rows.map((r, idx) => (
              <div key={r.id} className="bg-white rounded-card border border-line p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-ink">报价行 {idx + 1}</span>
                  {rows.length > 1 && (
                    <button onClick={() => setRows(rows.filter((x) => x.id !== r.id))} className="text-gray-400 hover:text-danger"><X size={16} /></button>
                  )}
                </div>
                <div className="grid grid-cols-12 gap-4">
                  <Field label="媒体平台" required span={6}>
                    <input className={inputCls} value={r.media} onChange={(e) => setRow(r.id, { media: e.target.value })} placeholder="如 Bytedance" />
                  </Field>
                  <Field label="政策开始时间 ~ 失效时间" required span={6}>
                    <div className="flex items-center gap-2">
                      <input type="date" className={inputCls} value={r.policyFrom} onChange={(e) => setRow(r.id, { policyFrom: e.target.value })} />
                      <span className="text-sub">~</span>
                      <input type="date" className={inputCls} value={r.policyTo} onChange={(e) => setRow(r.id, { policyTo: e.target.value })} />
                    </div>
                  </Field>
                </div>

                {/* 行内只读摘要: 政策输入保存后渲染基础信息/返点信息 */}
                {r.configured && r.schema && (
                  <div className="mt-4 space-y-4">
                    <div>
                      <div className="text-xs font-semibold text-sub mb-2">基础信息</div>
                      <div className="grid grid-cols-3 gap-y-2 gap-x-4 text-sm">
                        {r.schema.fields
                          .filter((f) => !r.schema!.linkages.some((rule) => rule.thenShow?.includes(f.key)) || r.values[f.key] !== undefined)
                          .map((f) => (
                            <div key={f.key}><span className="text-sub">{f.label}：</span><span className="text-ink">{fieldDisplay(f, r.values[f.key])}</span></div>
                          ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-sub mb-2">返点信息</div>
                      <div className="grid grid-cols-3 gap-y-3 gap-x-4 text-sm">
                        {Object.keys(r.rebate).map((id) => {
                          const c = state.chargeItems.find((x) => x.id === id)
                          if (!c) return null
                          const s = r.rebate[id]
                          if (!c.isTiered) {
                            return <div key={id}><span className="text-sub">{c.name}（{valueTypeLabel[c.valueType]}）：</span><span className="text-ink">{s.value || '—'}</span></div>
                          }
                          return (
                            <div key={id} className="col-span-1">
                              <div className="text-sub mb-1">{c.name}：{periodLabel[s.cycle ?? 'month']}/累计计费</div>
                              {(s.tiers || []).map((t, i) => (
                                <div key={i} className="text-ink text-xs">{t.from}-{t.to || '∞'}　{t.value || '—'}</div>
                              ))}
                            </div>
                          )
                        })}
                        {Object.keys(r.rebate).length === 0 && <div className="text-sub">未配置返点项</div>}
                      </div>
                    </div>
                  </div>
                )}

                <div className="col-span-12 pt-3">
                  <Button variant="default" size="sm" onClick={() => setPolicyRowId(r.id)}>
                    <ArrowLeftRight size={14} />政策输入
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <Button variant="dashed" className="mt-3" onClick={() => setRows([...rows, newRow()])}>
            <Plus size={16} />添加报价行
          </Button>
        </div>
      )}

      {/* 第3步 */}
      {step === 2 && (
        <Card title="合同信息">
          <div className="grid grid-cols-12 gap-4">
            <Field label="合同主体" required span={6}><input className={inputCls} placeholder="签约主体" /></Field>
            <Field label="合同周期" span={6}><input type="date" className={inputCls} /></Field>
            <Field label="备注" span={12}><textarea className={inputCls + ' h-20 py-2'} /></Field>
          </div>
        </Card>
      )}

      {/* 底部操作条 */}
      <div className="flex items-center justify-between mt-6">
        <Button variant="ghost">保存草稿</Button>
        <div className="flex gap-2">
          {step > 0 && <Button variant="default" onClick={() => setStep(step - 1)}>上一步</Button>}
          {step < STEPS.length - 1
            ? <Button variant="primary" onClick={() => setStep(step + 1)}>下一步</Button>
            : <Button variant="primary">提交审批</Button>}
        </div>
      </div>

      {policyRow && (
        <PolicyEditModal
          open
          onClose={() => setPolicyRowId(null)}
          initialVersionId={policyRow.versionId}
          initialValues={policyRow.values}
          initialRebate={policyRow.rebate}
          onSave={({ versionId, schema, values, rebate }) => {
            setRow(policyRow.id, { versionId, schema, values, rebate, configured: true })
          }}
        />
      )}
    </div>
  )
}
