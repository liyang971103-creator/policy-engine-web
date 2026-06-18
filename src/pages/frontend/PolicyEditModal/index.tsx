import React from 'react'
import { Button, Tabs, Tag } from '@/components'
import { X, Sparkles, Info } from 'lucide-react'
import { api } from '@/services'
import { useStore } from '@/store'
import type { PolicySchema, PolicyTemplate } from '@/types'
import { SchemaField } from './SchemaField'
import { RebateCards, type RebateState } from './RebateCards'

// 逾期回款扣罚 — 固定5档写死,不可改
const OVERDUE = [
  ['3–15 天', '扣 1%'], ['16–30 天', '扣 2%'], ['31–45 天', '扣 3%'],
  ['46–60 天', '扣 4%'], ['60 天以上', '扣至 0'],
]

export default function PolicyEditModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useStore()
  const schemas = api.getVersionSchemas()
  const templates = api.getPolicyTemplates()
  const [versionId, setVersionId] = React.useState(schemas[0].versionId)
  const [tab, setTab] = React.useState('base')
  const [values, setValues] = React.useState<Record<string, any>>({})
  const [rebate, setRebate] = React.useState<RebateState>({})
  const [toast, setToast] = React.useState('')

  const schema: PolicySchema = api.getSchema(versionId)
  const rebateRef = React.useRef<HTMLDivElement>(null)

  // 联动: 计算应显示/必填字段
  const shownExtra = new Set<string>()
  const requiredExtra = new Set<string>()
  schema.linkages.forEach((rule) => {
    const v = values[rule.whenField]
    const match = rule.equals === true ? v === 'true' : rule.equals === false ? v === 'false' : v === rule.equals
    if (match) {
      rule.thenShow?.forEach((f) => shownExtra.add(f))
      rule.thenRequire?.forEach((f) => requiredExtra.add(f))
    }
  })

  const visibleFields = schema.fields.filter((f) => {
    // 字段若被某联动控制显隐,则默认隐藏直到触发
    const controlled = schema.linkages.some((r) => r.thenShow?.includes(f.key))
    return !controlled || shownExtra.has(f.key)
  })

  const applyTemplate = (t: PolicyTemplate) => {
    setVersionId(t.versionId)                 // 切到对应版本 schema
    setValues({ ...t.fieldValues })           // 填基础信息(被拖进来的维度取值)
    // 勾选计费项,返点数值一律留空
    const next: RebateState = {}
    t.chargeItemIds.forEach((id) => {
      const c = state.chargeItems.find((x) => x.id === id)!
      next[id] = c.isTiered ? { cycle: 'month', tiers: [{ from: '0', to: '', value: '' }] } : { value: '' }
    })
    setRebate(next)
    setTab('rebate')
    setToast(`已套用「${t.title}」：结构已填，返点数值留空待谈`)
    setTimeout(() => { rebateRef.current?.scrollIntoView({ behavior: 'smooth' }); setToast('') }, 1400)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
      <div className="bg-white rounded-card w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl">
        {/* header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-ink">政策编辑</h2>
            <select value={versionId} onChange={(e) => { setVersionId(e.target.value); setValues({}); setRebate({}) }}
              className="h-8 px-3 text-sm border border-line rounded-field">
              {schemas.map((s) => <option key={s.versionId} value={s.versionId}>{s.versionName} · {s.revision}</option>)}
            </select>
            <Tag color="blue">{schema.media}</Tag>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-ink"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* 快速套用高频政策 */}
          <div className="px-6 py-4 bg-canvas border-b border-line">
            <div className="flex items-center gap-1.5 mb-2.5 text-sm font-medium text-ink">
              <Sparkles size={15} className="text-brand" />快速套用高频政策
            </div>
            <div className="grid grid-cols-3 gap-3">
              {templates.map((t) => (
                <button key={t.id} onClick={() => applyTemplate(t)}
                  className="text-left p-3 bg-white rounded-card border border-line hover:border-brand transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-ink leading-tight">{t.title}</span>
                    <Tag color={t.freqSource === 'global' ? 'blue' : 'green'}>
                      {t.freqSource === 'global' ? `用过${t.freqCount}次` : '你最近用'}
                    </Tag>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {t.dimChips.map((c) => <span key={c} className="text-[11px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{c}</span>)}
                    {t.chargeChips.map((c) => <span key={c} className="text-[11px] bg-brand-light text-brand px-1.5 py-0.5 rounded">{c}</span>)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="px-6 pt-3">
            <Tabs tabs={[{ key: 'base', label: '基础信息' }, { key: 'rebate', label: '返点信息' }, { key: 'overdue', label: '逾期回款扣罚' }]}
              active={tab} onChange={setTab} />
          </div>

          <div className="p-6">
            {/* 基础信息区: 由版本 schema 渲染(不写死) */}
            {tab === 'base' && (
              <div>
                {schema.groups.map((g) => {
                  const gf = visibleFields.filter((f) => f.group === g)
                  if (!gf.length) return null
                  return (
                    <div key={g} className="mb-6">
                      <div className="text-[13px] font-medium text-sub mb-3 pb-1.5 border-b border-line">{g}</div>
                      <div className="grid grid-cols-12 gap-4">
                        {gf.map((f) => (
                          <SchemaField key={f.key} field={{ ...f, required: f.required || requiredExtra.has(f.key) }}
                            value={values[f.key]} onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
                        ))}
                      </div>
                    </div>
                  )
                })}
                <p className="text-xs text-sub flex items-center gap-1"><Info size={13} />字段集随版本 schema 变化；标签标注字段身份。</p>
              </div>
            )}

            {/* 返点信息区: 选用优先 + 卡片式 */}
            {tab === 'rebate' && (
              <div ref={rebateRef}>
                <RebateCards chargeItemIds={schema.chargeItemIds} state={rebate} setState={setRebate} />
              </div>
            )}

            {/* 逾期回款扣罚: 固定5档 */}
            {tab === 'overdue' && (
              <div>
                <p className="text-sm text-sub mb-3">系统固定规则，不可修改。</p>
                <table className="w-full text-sm border border-line rounded-card overflow-hidden">
                  <thead className="bg-canvas text-sub text-xs">
                    <tr><th className="text-left px-4 py-2.5 font-medium">逾期天数</th><th className="text-left px-4 py-2.5 font-medium">扣罚</th></tr>
                  </thead>
                  <tbody>
                    {OVERDUE.map(([d, p]) => (
                      <tr key={d} className="border-t border-line"><td className="px-4 py-2.5">{d}</td><td className="px-4 py-2.5 text-danger">{p}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-line">
          <span className="text-xs text-sub flex items-center gap-1"><Info size={13} />TR 提交审批后才计算，填写态不显示。</span>
          <div className="flex gap-2">
            <Button variant="default" onClick={onClose}>取消</Button>
            <Button variant="primary" onClick={onClose}>保存政策</Button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-ink text-white text-sm px-4 py-2.5 rounded-card shadow-lg z-50">{toast}</div>
      )}
    </div>
  )
}
