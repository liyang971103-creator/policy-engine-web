import React from 'react'
import { Button, Card, Field, Stepper, inputCls, Tag } from '@/components'
import { Plus, X, Settings2 } from 'lucide-react'
import PolicyEditModal from '../PolicyEditModal'

const STEPS = ['客户信息', '产品报价配置', '合同信息']

interface QuoteRow {
  id: number; product: string; mode: string; currency: string;
  effectiveTime: string; settleCycle: string; payFee: string; tax: string;
}
let rowSeq = 1
const newRow = (): QuoteRow => ({
  id: rowSeq++, product: '', mode: 'consume', currency: 'USD',
  effectiveTime: '', settleCycle: 'monthly', payFee: '0', tax: '6',
})

export default function QuoteCreate() {
  const [step, setStep] = React.useState(0)
  const [rows, setRows] = React.useState<QuoteRow[]>([newRow()])
  const [policyOpen, setPolicyOpen] = React.useState(false)
  const [customer, setCustomer] = React.useState({ name: '', type: '', contact: '' })

  const setRow = (id: number, patch: Partial<QuoteRow>) =>
    setRows((rs) => rs.map((r) => r.id === id ? { ...r, ...patch } : r))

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
          <div className="mb-3 text-sm text-sub flex items-center gap-1.5">
            <Tag color="blue">容器层字段</Tag> 报价行字段 ≠ 政策字段；政策字段在「政策编辑」弹窗里配置。
          </div>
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
                  <Field label="产品" required span={4}>
                    <input className={inputCls} value={r.product} onChange={(e) => setRow(r.id, { product: e.target.value })} placeholder="如 字节海外广告" />
                  </Field>
                  <Field label="计费模式" span={4}>
                    <select className={inputCls} value={r.mode} onChange={(e) => setRow(r.id, { mode: e.target.value })}>
                      <option value="fixed">一口价</option><option value="consume">按消耗</option><option value="consume_dsr">按消耗+DSR</option>
                    </select>
                  </Field>
                  <Field label="结算货币" span={4}>
                    <select className={inputCls} value={r.currency} onChange={(e) => setRow(r.id, { currency: e.target.value })}>
                      <option>USD</option><option>CNY</option><option>SGD</option>
                    </select>
                  </Field>
                  <Field label="生效时间" span={4}>
                    <input type="date" className={inputCls} value={r.effectiveTime} onChange={(e) => setRow(r.id, { effectiveTime: e.target.value })} />
                  </Field>
                  <Field label="结算周期类型" span={4}>
                    <select className={inputCls} value={r.settleCycle} onChange={(e) => setRow(r.id, { settleCycle: e.target.value })}>
                      <option value="monthly">按月</option><option value="quarterly">按季</option>
                    </select>
                  </Field>
                  <Field label="付款手续费 %" span={2}>
                    <input className={inputCls} value={r.payFee} onChange={(e) => setRow(r.id, { payFee: e.target.value })} />
                  </Field>
                  <Field label="税费 %" span={2}>
                    <input className={inputCls} value={r.tax} onChange={(e) => setRow(r.id, { tax: e.target.value })} />
                  </Field>
                  <div className="col-span-12 pt-1">
                    <Button variant="default" size="sm" onClick={() => setPolicyOpen(true)}>
                      <Settings2 size={14} />配置政策（schema 驱动弹窗）
                    </Button>
                  </div>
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

      <PolicyEditModal open={policyOpen} onClose={() => setPolicyOpen(false)} />
    </div>
  )
}
