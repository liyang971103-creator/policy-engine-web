import React from 'react'
import { PageHeader, Card, Tag, Button } from '@/components'
import { api } from '@/services'
import type { FieldSchema, PolicySchema } from '@/types'
import { GripVertical, Settings2, Layers, Sliders, FileCog } from 'lucide-react'

const identityMeta = {
  systemDim: { label: '系统维度', cls: 'bg-brand-light text-brand', icon: Layers },
  systemControl: { label: '系统控制字段', cls: 'bg-purple-50 text-purple-600', icon: Sliders },
  custom: { label: '自定义字段', cls: 'bg-gray-100 text-gray-500', icon: FileCog },
}
const spanLabel: Record<number, string> = { 12: '整行', 6: '半行', 4: '1/3', 3: '1/4' }

const fieldLibrary: { identity: keyof typeof identityMeta; items: string[] }[] = [
  { identity: 'systemDim', items: ['媒体平台', '是否海外户', '客户类型', '产品行业', '广告类型', '返点国家', '账号类型'] },
  { identity: 'systemControl', items: ['报价模式', '结算周期', '生效起止'] },
  { identity: 'custom', items: ['活动名称', '归属 BD', '备注', '自定义文本', '自定义数值'] },
]

export default function VersionManagement() {
  const schemas = api.getVersionSchemas()
  const [activeId, setActiveId] = React.useState(schemas[0].versionId)
  const [selField, setSelField] = React.useState<string | null>(null)
  const schema = api.getSchema(activeId)

  return (
    <div>
      <PageHeader title="版本管理 · 表单设计器" desc="设计器产出一份 schema JSON —— 正是前台政策弹窗渲染的输入" />

      {/* 版本列表 */}
      <Card title="版本列表" className="mb-4">
        <div className="grid grid-cols-3 gap-3">
          {schemas.map((s) => (
            <button key={s.versionId} onClick={() => { setActiveId(s.versionId); setSelField(null) }}
              className={`text-left p-3 rounded-card border transition-colors ${activeId === s.versionId ? 'border-brand bg-brand-light' : 'border-line hover:border-brand'}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-ink">{s.versionName}</span>
                <Tag color="blue">{s.revision}</Tag>
              </div>
              <div className="text-xs text-sub">{s.business} · {s.media}</div>
              <div className="text-xs text-sub mt-1">{s.effectiveFrom} ~ {s.effectiveTo} · {s.fields.length} 字段</div>
            </button>
          ))}
        </div>
      </Card>

      {/* 设计器三栏 */}
      <div className="grid grid-cols-12 gap-4">
        {/* 左: 可拖字段库 */}
        <div className="col-span-3 bg-white rounded-card border border-line">
          <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink">可拖字段库</div>
          <div className="p-3 space-y-4 max-h-[480px] overflow-y-auto">
            {fieldLibrary.map((grp) => {
              const M = identityMeta[grp.identity]
              return (
                <div key={grp.identity}>
                  <div className={`text-[11px] px-2 py-0.5 rounded inline-flex items-center gap-1 mb-2 ${M.cls}`}>
                    <M.icon size={11} />{M.label}
                  </div>
                  <div className="space-y-1.5">
                    {grp.items.map((it) => (
                      <div key={it} className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm border border-dashed border-line rounded text-sub hover:border-brand hover:text-brand cursor-grab">
                        <GripVertical size={13} className="text-gray-300" />{it}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 中: 画布 */}
        <div className="col-span-6 bg-white rounded-card border border-line">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">画布 · {schema.versionName}</span>
            <SchemaJsonButton schema={schema} />
          </div>
          <div className="p-4">
            {schema.groups.map((g) => (
              <div key={g} className="mb-4">
                <div className="text-[13px] font-medium text-sub mb-2 pb-1 border-b border-line">{g}</div>
                <div className="grid grid-cols-12 gap-2">
                  {schema.fields.filter((f) => f.group === g).map((f) => {
                    const M = identityMeta[f.identity]
                    const colCls = { 12: 'col-span-12', 6: 'col-span-6', 4: 'col-span-4', 3: 'col-span-3' }[f.colSpan]
                    return (
                      <button key={f.key} onClick={() => setSelField(f.key)}
                        className={`${colCls} text-left p-2.5 rounded border ${selField === f.key ? 'border-brand bg-brand-light' : 'border-line hover:border-brand'}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-ink">{f.label}{f.required && <span className="text-danger">*</span>}</span>
                          <span className="text-[10px] text-gray-400">{spanLabel[f.colSpan]}</span>
                        </div>
                        <span className={`text-[10px] px-1 py-0.5 rounded mt-1 inline-block ${M.cls}`}>{M.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 右: 字段属性面板 */}
        <div className="col-span-3 bg-white rounded-card border border-line">
          <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink flex items-center gap-1.5">
            <Settings2 size={14} />字段属性
          </div>
          <div className="p-4">
            {selField ? <FieldProps field={schema.fields.find((f) => f.key === selField)!} schema={schema} /> : (
              <p className="text-sm text-sub py-8 text-center">点击画布字段查看属性</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function FieldProps({ field, schema }: { field: FieldSchema; schema: PolicySchema }) {
  const widgetLabels: Record<string, string> = {
    select: '单选下拉', multiSelect: '多选', tree: '树选择', text: '文本',
    number: '数值', date: '日期', switch: '开关',
  }
  const linkage = schema.linkages.find((l) => l.thenShow?.includes(field.key) || l.whenField === field.key)
  return (
    <div className="space-y-3 text-sm">
      <Row label="字段标识" value={field.label} />
      <Row label="字段身份" value={identityMeta[field.identity].label} />
      <Row label="控件类型" value={widgetLabels[field.widget]} />
      <Row label="列宽" value={spanLabel[field.colSpan]} />
      <Row label="必填" value={field.required ? '是' : '否'} />
      <Row label="所属分组" value={field.group} />
      {field.dimensionKey && <Row label="关联维度" value={field.dimensionKey} />}
      {linkage && (
        <div className="pt-2 border-t border-line">
          <div className="text-xs text-sub mb-1">联动规则</div>
          <div className="text-xs bg-canvas rounded p-2 text-ink">{linkage.note}</div>
        </div>
      )}
    </div>
  )
}
const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between"><span className="text-sub text-xs">{label}</span><span className="text-ink">{value}</span></div>
)

function SchemaJsonButton({ schema }: { schema: PolicySchema }) {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>查看 schema JSON</Button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-card w-full max-w-2xl max-h-[80vh] overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold">schema JSON（前台弹窗渲染输入）</span>
              <button onClick={() => setOpen(false)} className="text-gray-400">×</button>
            </div>
            <pre className="text-xs bg-canvas rounded p-3 overflow-x-auto">{JSON.stringify(schema, null, 2)}</pre>
          </div>
        </div>
      )}
    </>
  )
}
