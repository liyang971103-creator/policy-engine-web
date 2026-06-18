import React from 'react'
import { PageHeader, Card, Button, inputCls, Tag } from '@/components'
import { api } from '@/services'
import { useStore } from '@/store'
import type { FieldSchema, PolicySchema } from '@/types'
import { GripVertical, Settings2, Layers, Sliders, FileCog, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'

const identityMeta = {
  systemDim: { label: '系统维度', cls: 'bg-brand-light text-brand', icon: Layers },
  systemControl: { label: '系统控制字段', cls: 'bg-purple-50 text-purple-600', icon: Sliders },
  custom: { label: '自定义字段', cls: 'bg-gray-100 text-gray-500', icon: FileCog },
}
const spanLabel: Record<number, string> = { 12: '整行', 6: '半行', 4: '1/3', 3: '1/4' }

// 控件类型库（不是具体字段，是控件）
const controlWidgets = [
  { type: 'select', label: '下拉选择' },
  { type: 'text', label: '文本框' },
  { type: 'number', label: '数字输入' },
  { type: 'switch', label: '开关' },
  { type: 'date', label: '日期选择' },
  { type: 'month', label: '月份选择' },
]

export default function VersionEdit() {
  const { state } = useStore()
  const dimensions = state.dimensions
  const chargeItems = state.chargeItems

  // Mock: 从路由参数获取 versionId，这里先用第一个
  const schemas = api.getVersionSchemas()
  const [schema, setSchema] = React.useState<PolicySchema>(schemas[0])
  const [selField, setSelField] = React.useState<string | null>(null)
  const [editingField, setEditingField] = React.useState<Partial<FieldSchema> | null>(null)

  const selectedField = selField ? schema.fields.find((f) => f.key === selField) : null

  return (
    <div>
      <PageHeader title={`编辑版本 · ${schema.versionName}`} desc={`${schema.business} · ${schema.media || '—'} · ${schema.effectiveFrom} ~ ${schema.effectiveTo}`}
        extra={<div className="flex gap-2">
          <Button variant="default" size="sm">取消</Button>
          <Button variant="primary" size="sm">保存</Button>
        </div>} />

      <div className="grid grid-cols-12 gap-4">
        {/* 左: 可拖字段库 */}
        <div className="col-span-3 bg-white rounded-card border border-line">
          <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink">可拖字段库</div>
          <div className="p-3 space-y-4 max-h-[600px] overflow-y-auto">
            {/* 系统维度 */}
            <FieldLibraryGroup title="系统维度" identity="systemDim" items={dimensions.filter((d) => !d.isChargeItem).map((d) => d.name)} />

            {/* 系统控制字段 */}
            <FieldLibraryGroup title="系统控制字段" identity="systemControl" items={['报价模式', '结算周期', '生效起止']} />

            {/* 自定义字段（控件类型） */}
            <div>
              <div className={`text-[11px] px-2 py-0.5 rounded inline-flex items-center gap-1 mb-2 ${identityMeta.custom.cls}`}>
                <FileCog size={11} />{identityMeta.custom.label}
              </div>
              <div className="space-y-1.5">
                {controlWidgets.map((w) => (
                  <div key={w.type} className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm border border-dashed border-line rounded text-sub hover:border-brand hover:text-brand cursor-grab">
                    <GripVertical size={13} className="text-gray-300" />{w.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 中: 画布 */}
        <div className="col-span-6 bg-white rounded-card border border-line">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">画布 · {schema.versionName}</span>
            <Tag color="blue">{schema.revision}</Tag>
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
                        className={`${colCls} text-left p-2.5 rounded border transition-colors ${selField === f.key ? 'border-brand bg-brand-light' : 'border-line hover:border-brand'}`}>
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
        <div className="col-span-3 bg-white rounded-card border border-line max-h-[600px] overflow-y-auto">
          <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink flex items-center gap-1.5 sticky top-0 bg-white">
            <Settings2 size={14} />字段属性
          </div>
          <div className="p-4">
            {selectedField ? <FieldPropsEditor field={selectedField} schema={schema} dimensions={dimensions} /> : (
              <p className="text-sm text-sub py-8 text-center">点击画布字段查看属性</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function FieldLibraryGroup({ title, identity, items }: { title: string; identity: keyof typeof identityMeta; items: string[] }) {
  const M = identityMeta[identity]
  return (
    <div>
      <div className={`text-[11px] px-2 py-0.5 rounded inline-flex items-center gap-1 mb-2 ${M.cls}`}>
        <M.icon size={11} />{M.label}
      </div>
      <div className="space-y-1.5">
        {items.map((it) => (
          <div key={it} className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm border border-dashed border-line rounded text-sub hover:border-brand hover:text-brand cursor-grab">
            <GripVertical size={13} className="text-gray-300" />{it}
          </div>
        ))}
      </div>
    </div>
  )
}

function FieldPropsEditor({ field, schema, dimensions }: { field: FieldSchema; schema: PolicySchema; dimensions: any[] }) {
  const [expanded, setExpanded] = React.useState({ basic: true, widget: true, options: true, linkage: true })
  const dimension = field.dimensionKey ? dimensions.find((d) => d.key === field.dimensionKey) : null
  const linkage = schema.linkages.find((l) => l.thenShow?.includes(field.key) || l.whenField === field.key)

  return (
    <div className="space-y-3 text-sm">
      {/* 基础属性 */}
      <Section title="基础属性" expanded={expanded.basic} onToggle={() => setExpanded((e) => ({ ...e, basic: !e.basic }))}>
        <EditRow label="字段标签" value={field.label} type="text" />
        <EditRow label="字段身份" value={identityMeta[field.identity].label} readonly />
        <EditRow label="列宽" value={spanLabel[field.colSpan]} type="select" options={['整行', '半行', '1/3', '1/4']} />
        <EditRow label="是否必填" value={field.required ? '是' : '否'} type="switch" />
        <EditRow label="所属分组" value={field.group} type="text" />
      </Section>

      {/* 控件配置 */}
      <Section title="控件配置" expanded={expanded.widget} onToggle={() => setExpanded((e) => ({ ...e, widget: !e.widget }))}>
        <EditRow label="控件类型" value={field.widget} readonly={field.identity === 'systemDim'} type="select"
          options={['select', 'multiSelect', 'tree', 'text', 'number', 'date', 'switch']} />
        {field.widget === 'select' || field.widget === 'multiSelect' ? (
          <>
            <EditRow label="选择模式" value={field.widget === 'multiSelect' ? '多选' : '单选'} type="select" options={['单选', '多选', '多选互斥']} />
          </>
        ) : null}
      </Section>

      {/* 选项配置（系统维度） */}
      {field.identity === 'systemDim' && dimension && (
        <Section title="暴露的枚举值" expanded={expanded.options} onToggle={() => setExpanded((e) => ({ ...e, options: !e.options }))}>
          <div className="text-xs text-sub mb-2">从维度「{dimension.name}」选择本版本暴露哪些枚举值</div>
          {dimension.values.slice(0, 3).map((v: any) => (
            <label key={v.valueId} className="flex items-center gap-2 py-1 text-sm cursor-pointer">
              <input type="checkbox" defaultChecked />
              {v.label}
            </label>
          ))}
          <div className="text-xs text-sub mt-2">… 共 {dimension.values.length} 个枚举值</div>
        </Section>
      )}

      {/* 联动规则 */}
      {linkage && (
        <Section title="联动规则" expanded={expanded.linkage} onToggle={() => setExpanded((e) => ({ ...e, linkage: !e.linkage }))}>
          <div className="text-xs bg-canvas rounded p-2 text-ink">{linkage.note}</div>
        </Section>
      )}
    </div>
  )
}

function Section({ title, expanded, onToggle, children }: { title: string; expanded: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="border-b border-line pb-3">
      <button onClick={onToggle} className="flex items-center justify-between w-full text-xs font-medium text-sub mb-2">
        <span>{title}</span>
        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {expanded && <div className="space-y-2">{children}</div>}
    </div>
  )
}

function EditRow({ label, value, type = 'readonly', readonly = false, options }: {
  label: string; value: string; type?: 'text' | 'select' | 'switch' | 'readonly'; readonly?: boolean; options?: string[]
}) {
  if (type === 'readonly' || readonly) {
    return (
      <div className="flex items-center justify-between text-xs">
        <span className="text-sub">{label}</span>
        <span className="text-ink">{value}</span>
      </div>
    )
  }
  if (type === 'switch') {
    return (
      <div className="flex items-center justify-between text-xs">
        <span className="text-sub">{label}</span>
        <button className="w-9 h-5 rounded-full bg-brand relative">
          <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-white rounded-full" />
        </button>
      </div>
    )
  }
  if (type === 'select' && options) {
    return (
      <div className="flex flex-col gap-1">
        <span className="text-xs text-sub">{label}</span>
        <select className={inputCls + ' text-xs'} value={value}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-sub">{label}</span>
      <input className={inputCls + ' text-xs'} value={value} />
    </div>
  )
}
