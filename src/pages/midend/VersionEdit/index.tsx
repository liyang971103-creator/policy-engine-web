import React from 'react'
import { PageHeader, Button, inputCls, Tag, useToast } from '@/components'
import { api } from '@/services'
import { useStore } from '@/store'
import type { ChargeItem, Dimension, DimensionValue, FieldSchema, LinkageRule, OptionsSource, PolicySchema, RevisionEntry, SelectionMode, TextValidation, WidgetType } from '@/types'
import {
  DndContext, DragOverlay, useDraggable, useDroppable, type DragEndEvent, type DragStartEvent, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Settings2, Layers, Sliders, FileCog, Trash2, ChevronDown, ChevronRight, Plus, X, Eye } from 'lucide-react'
import PolicyEditModal from '@/pages/frontend/PolicyEditModal'
import { useParams } from 'react-router-dom'
import { businessTypes, businessRequiresMedia, businessLabel } from '@/mock/businessTypes'

const identityMeta = {
  systemDim: { label: '系统维度', cls: 'bg-brand-light text-brand', icon: Layers },
  systemControl: { label: '系统控制字段', cls: 'bg-purple-50 text-purple-600', icon: Sliders },
  custom: { label: '自定义字段', cls: 'bg-gray-100 text-gray-500', icon: FileCog },
}
const spanLabel: Record<number, string> = { 12: '整行', 6: '半行', 4: '1/3', 3: '1/4' }
const spanByLabel: Record<string, 12 | 6 | 4 | 3> = { 整行: 12, 半行: 6, '1/3': 4, '1/4': 3 }
const colClsMap: Record<number, string> = { 12: 'col-span-12', 6: 'col-span-6', 4: 'col-span-4', 3: 'col-span-3' }
const widgetLabel: Record<WidgetType, string> = {
  select: '下拉选择(单选)', multiSelect: '下拉选择(多选)', tree: '树形选择', text: '文本框', number: '数字输入',
  date: '日期选择', month: '月份选择', switch: '开关',
}

// 控件类型库（不是具体字段，是控件）
const controlWidgets: { type: WidgetType; label: string }[] = [
  { type: 'select', label: '下拉选择' },
  { type: 'text', label: '文本框' },
  { type: 'number', label: '数字输入' },
  { type: 'switch', label: '开关' },
  { type: 'date', label: '日期选择' },
  { type: 'month', label: '月份选择' },
]

// 系统控制字段库（结构化，拖入画布后生成真实字段）
const controlFieldDefs: { key: string; label: string; widget: WidgetType; options?: { value: string; label: string }[] }[] = [
  { key: 'quoteMode', label: '报价模式', widget: 'select', options: [
    { value: 'fixed', label: '一口价' }, { value: 'consume', label: '按消耗' }, { value: 'consume_dsr', label: '按消耗 + DSR' },
  ] },
  { key: 'settleCycle', label: '结算周期', widget: 'select', options: [
    { value: 'monthly', label: '月结' }, { value: 'quarterly', label: '季结' },
  ] },
  { key: 'effectiveRange', label: '生效起止', widget: 'date' },
]

function flattenValueIds(values: DimensionValue[]): string[] {
  const out: string[] = []
  const walk = (vs: DimensionValue[]) => vs.forEach((v) => { out.push(v.valueId); if (v.children) walk(v.children) })
  walk(values)
  return out
}
function hasNestedChildren(values: DimensionValue[]): boolean {
  return values.some((v) => v.children && v.children.length > 0)
}
function flattenDimValues(values: DimensionValue[]): { valueId: string; label: string }[] {
  const out: { valueId: string; label: string }[] = []
  const walk = (vs: DimensionValue[]) => vs.forEach((v) => { out.push({ valueId: v.valueId, label: v.label }); if (v.children) walk(v.children) })
  walk(values)
  return out
}

// 解析某字段在前台的"可选值列表"(给联动 equals 下拉、自动勾选锁定复用)
// 各控件取值来源不同: 开关=真假值, 系统维度/树=暴露的枚举值, 手动下拉=手动选项, 系统控制=内置 options
function resolveFieldOptions(field: FieldSchema, dimensions: Dimension[]): { value: string; label: string }[] {
  if (field.widget === 'switch') {
    return [{ value: 'true', label: field.trueLabel || '是' }, { value: 'false', label: field.falseLabel || '否' }]
  }
  // 系统维度 / 树: 从关联维度取暴露的枚举值
  if (field.dimensionKey) {
    const dim = dimensions.find((d) => d.key === field.dimensionKey)
    if (dim) {
      const all = flattenDimValues(dim.values)
      const exposed = field.exposedValueIds
      const vis = exposed ? all.filter((v) => exposed.includes(v.valueId)) : all
      return vis.map((v) => ({ value: v.valueId, label: v.label }))
    }
  }
  // 自定义下拉 / 手动来源
  if (field.optionsSource === 'manual' && field.manualOptions) {
    return field.manualOptions.map((o) => ({ value: o.value, label: o.label }))
  }
  // 系统控制字段等内置 options
  return field.options || []
}

// 有效期上界自动浮动(§6.2): 同路由组(业务类型一级/二级+媒体)内,按开始时间排序,
// 本版本上界 = 同组中"开始时间晚于自己"的最近一个版本的开始时间;若无则无上界(常驻到底)。
// 注: 这里只做"计算展示",不会反向改写其它版本的数据 —— 真正联动改写另见任务4审计项#5。
function computeEffectiveTo(current: PolicySchema, all: PolicySchema[]): string {
  const siblings = all.filter((s) =>
    s.versionId !== current.versionId &&
    s.businessL1 === current.businessL1 && s.businessL2 === current.businessL2 && s.media === current.media &&
    !!s.effectiveFrom)
  if (!current.effectiveFrom) {
    const starts = siblings.map((s) => s.effectiveFrom).sort()
    return starts[0] || ''
  }
  const laterStarts = siblings.map((s) => s.effectiveFrom).filter((d) => d > current.effectiveFrom).sort()
  return laterStarts[0] || ''
}

function buildFieldFromLibrary(libId: string, group: string, dimensions: Dimension[], existingKeys: Set<string>): FieldSchema | null {
  const uniqueKey = (base: string) => {
    let k = base, i = 2
    while (existingKeys.has(k)) k = `${base}_${i++}`
    return k
  }
  if (libId.startsWith('lib-dim-')) {
    const dimKey = libId.slice('lib-dim-'.length)
    const dim = dimensions.find((d) => d.key === dimKey)
    if (!dim) return null
    const widget: WidgetType = dim.isBoolean ? 'switch' : hasNestedChildren(dim.values) ? 'tree' : 'select'
    return {
      key: uniqueKey(dim.key), label: dim.name, identity: 'systemDim', widget,
      colSpan: 6, group, dimensionKey: dim.key,
      optionsSource: 'dimension', selectionMode: 'single',
      exposedValueIds: flattenValueIds(dim.values), hierarchyDisplay: hasNestedChildren(dim.values),
    }
  }
  if (libId.startsWith('lib-ctrl-')) {
    const ctrlKey = libId.slice('lib-ctrl-'.length)
    const def = controlFieldDefs.find((c) => c.key === ctrlKey)
    if (!def) return null
    return { key: uniqueKey(def.key), label: def.label, identity: 'systemControl', widget: def.widget, colSpan: 6, group, options: def.options }
  }
  if (libId.startsWith('lib-widget-')) {
    const type = libId.slice('lib-widget-'.length) as WidgetType
    const w = controlWidgets.find((c) => c.type === type)
    return {
      key: uniqueKey(`custom_${type}`), label: w?.label || '自定义字段', identity: 'custom', widget: type, colSpan: 6, group,
      optionsSource: type === 'select' ? 'manual' as OptionsSource : undefined,
      selectionMode: type === 'select' ? 'single' as SelectionMode : undefined,
      manualOptions: type === 'select' ? [] : undefined,
      validationType: type === 'text' ? 'none' as TextValidation : undefined,
      decimals: type === 'number' ? 0 : undefined,
    }
  }
  return null
}

export default function VersionEdit() {
  const { state } = useStore()
  const toast = useToast()
  const dimensions = state.dimensions
  const chargeItems = state.chargeItems

  const { id } = useParams<{ id: string }>()
  const schemas = api.getVersionSchemas()
  const initialSchema = (id && schemas.find((s) => s.versionId === id)) || schemas[0]
  const [schema, setSchema] = React.useState<PolicySchema>(initialSchema)

  // 路由 id 变化(如从"新建版本"跳转而来)时,同步切换到对应 schema
  React.useEffect(() => {
    const found = id && schemas.find((s) => s.versionId === id)
    if (found && found.versionId !== schema.versionId) setSchema(found)
  }, [id])
  const [selField, setSelField] = React.useState<string | null>(null)
  const [selCharge, setSelCharge] = React.useState<string | null>(null)
  const [activeDrag, setActiveDrag] = React.useState<{ id: string; label: string } | null>(null)
  const [previewOpen, setPreviewOpen] = React.useState(false)
  const [tab, setTab] = React.useState<'design' | 'history'>('design')

  const selectedField = selField ? schema.fields.find((f) => f.key === selField) || null : null
  const selectedCharge = selCharge ? chargeItems.find((c) => c.id === selCharge) || null : null

  const updateField = (key: string, patch: Partial<FieldSchema>) => {
    setSchema((s) => ({ ...s, fields: s.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)) }))
  }
  const deleteField = (key: string) => {
    setSchema((s) => ({ ...s, fields: s.fields.filter((f) => f.key !== key) }))
    setSelField(null)
    toast('字段已删除')
  }
  const updateLinkages = (linkages: LinkageRule[]) => {
    setSchema((s) => ({ ...s, linkages }))
  }
  const removeChargeItem = (ciId: string) => {
    setSchema((s) => ({ ...s, chargeItemIds: s.chargeItemIds.filter((id) => id !== ciId) }))
    if (selCharge === ciId) setSelCharge(null)
  }
  const updateSplitKeys = (ciId: string, splitKeys: string[]) => {
    setSchema((s) => ({ ...s, chargeItemConfigs: { ...s.chargeItemConfigs, [ciId]: { ...s.chargeItemConfigs?.[ciId], splitKeys } } }))
  }
  // 选中字段 / 计费项 互斥(共用右侧属性面板)
  const selectField = (k: string) => { setSelField(k); setSelCharge(null) }
  const selectCharge = (id: string) => { setSelCharge(id); setSelField(null) }

  // —— 基础信息(§6.5.1): 版本名/编号/业务类型(两层树,§6.4)/媒体(按叶子节点决定是否必填,§6.1.1)/政策起止(§6.2) ——
  const updateBase = (patch: Partial<PolicySchema>) => setSchema((s) => ({ ...s, ...patch }))
  // 媒体多选(§6.1.1): 多个媒体同时路由到本版本; media 展示串由 mediaList 派生
  const toggleMedia = (label: string) => setSchema((s) => {
    const curr = s.mediaList && s.mediaList.length ? s.mediaList : (s.media ? s.media.split('、') : [])
    const next = curr.includes(label) ? curr.filter((m) => m !== label) : [...curr, label]
    return { ...s, mediaList: next, media: next.join('、') }
  })
  const l1Node = businessTypes.find((b) => b.code === schema.businessL1)
  const mediaRequired = businessRequiresMedia(schema.businessL1, schema.businessL2)
  const mediaDim = dimensions.find((d) => d.key === 'media')
  const mediaOptions = mediaDim ? flattenDimValues(mediaDim.values) : []
  const selectedMedia = schema.mediaList && schema.mediaList.length ? schema.mediaList : (schema.media ? schema.media.split('、') : [])
  const effectiveTo = computeEffectiveTo(schema, schemas)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const handleDragStart = (e: DragStartEvent) => {
    const id = String(e.active.id)
    const data = e.active.data.current as { label?: string } | undefined
    setActiveDrag({ id, label: data?.label || id })
  }

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveDrag(null)
    const { active, over } = e
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)

    // 从计费项池拖入"返点信息"区 → 加入本版本计费项
    if (activeId.startsWith('lib-charge-')) {
      const ciId = activeId.slice('lib-charge-'.length)
      if (overId === 'rebate-zone' || overId.startsWith('charge-')) {
        const ci = chargeItems.find((c) => c.id === ciId)
        setSchema((s) => {
          if (s.chargeItemIds.includes(ciId)) return s
          return {
            ...s,
            chargeItemIds: [...s.chargeItemIds, ciId],
            chargeItemConfigs: {
              ...s.chargeItemConfigs,
              [ciId]: s.chargeItemConfigs?.[ciId] || { splitKeys: ci?.defaultSplitKeys || [] },
            },
          }
        })
        selectCharge(ciId)
        toast(ci ? `已加入计费项「${ci.name}」，已带入默认拆分键` : '已加入计费项')
      }
      return
    }

    // 从字段库拖入画布 → 新增字段
    if (activeId.startsWith('lib-')) {
      let targetGroup: string | null = null
      let overFieldKey: string | null = null
      if (overId.startsWith('group-')) {
        targetGroup = overId.slice('group-'.length)
      } else {
        overFieldKey = overId
        const f = schema.fields.find((f) => f.key === overId)
        targetGroup = f ? f.group : null
      }
      if (!targetGroup) return
      const existingKeys = new Set(schema.fields.map((f) => f.key))
      const newField = buildFieldFromLibrary(activeId, targetGroup, dimensions, existingKeys)
      if (!newField) return
      setSchema((s) => {
        const fields = s.fields.slice()
        const insertIdx = overFieldKey ? fields.findIndex((f) => f.key === overFieldKey) : fields.length
        fields.splice(insertIdx === -1 ? fields.length : insertIdx, 0, newField)
        return { ...s, fields }
      })
      setSelField(newField.key)
      toast(`已添加字段「${newField.label}」`)
      return
    }

    // 画布内拖拽排序 / 跨分组移动
    if (activeId === overId) return
    setSchema((s) => {
      const fields = s.fields.slice()
      const fromIdx = fields.findIndex((f) => f.key === activeId)
      if (fromIdx === -1) return s
      const moved = { ...fields[fromIdx] }
      fields.splice(fromIdx, 1)
      let insertIdx: number
      if (overId.startsWith('group-')) {
        moved.group = overId.slice('group-'.length)
        insertIdx = fields.length
      } else {
        const overIdx = fields.findIndex((f) => f.key === overId)
        if (overIdx === -1) { fields.splice(fromIdx, 0, moved); return s }
        moved.group = fields[overIdx].group
        insertIdx = overIdx
      }
      fields.splice(insertIdx, 0, moved)
      return { ...s, fields }
    })
  }

  return (
    <>
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div>
        <PageHeader title={`编辑版本 · ${schema.versionName}`} desc={`${schema.business} · ${schema.media || '—'} · ${schema.effectiveFrom} ~ ${schema.effectiveTo}`}
          extra={<div className="flex gap-2">
            <Button variant="default" size="sm" onClick={() => setPreviewOpen(true)}><Eye size={14} />预览前台页面</Button>
            <Button variant="default" size="sm">取消</Button>
            <Button variant="primary" size="sm">保存</Button>
          </div>} />

        {/* tab 切换: 表单设计 / 修订历史(§6.7.6) */}
        <div className="flex gap-1 border-b border-line mb-4">
          <button onClick={() => setTab('design')}
            className={`px-4 py-2 text-sm -mb-px border-b-2 transition-colors ${tab === 'design' ? 'border-brand text-brand font-medium' : 'border-transparent text-sub hover:text-ink'}`}>
            表单设计
          </button>
          <button onClick={() => setTab('history')}
            className={`px-4 py-2 text-sm -mb-px border-b-2 transition-colors ${tab === 'history' ? 'border-brand text-brand font-medium' : 'border-transparent text-sub hover:text-ink'}`}>
            修订历史
          </button>
        </div>

        {tab === 'history' ? (
          <RevisionHistory schema={schema} />
        ) : (
        <>
        {/* 基础信息(§6.5.1): 新建版本时也走这里补填,不再靠 genId 随机名直接跳编辑页 */}
        <div className="bg-white rounded-card border border-line mb-4">
          <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink">基础信息</div>
          <div className="p-4 grid grid-cols-12 gap-4">
            <div className="col-span-3">
              <label className="text-xs text-sub block mb-1">版本名<span className="text-danger ml-0.5">*</span></label>
              <input className={inputCls} value={schema.versionName} onChange={(e) => updateBase({ versionName: e.target.value })} />
            </div>
            <div className="col-span-3">
              <label className="text-xs text-sub block mb-1">版本编号</label>
              <input className={inputCls} value={schema.code || ''} placeholder="如 v1.0-FB" onChange={(e) => updateBase({ code: e.target.value })} />
            </div>
            <div className="col-span-3">
              <label className="text-xs text-sub block mb-1">业务类型(一级)<span className="text-danger ml-0.5">*</span></label>
              <select className={inputCls} value={schema.businessL1 || ''}
                onChange={(e) => {
                  const l1 = e.target.value || undefined
                  updateBase({ businessL1: l1, businessL2: undefined, business: businessLabel(l1, undefined) })
                }}>
                <option value="">请选择</option>
                {businessTypes.map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}
              </select>
            </div>
            <div className="col-span-3">
              <label className="text-xs text-sub block mb-1">业务类型(二级)</label>
              {l1Node?.children?.length ? (
                <select className={inputCls} value={schema.businessL2 || ''}
                  onChange={(e) => {
                    const l2 = e.target.value || undefined
                    updateBase({ businessL2: l2, business: businessLabel(schema.businessL1, l2) })
                  }}>
                  <option value="">请选择</option>
                  {l1Node.children.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                </select>
              ) : (
                <div className="h-9 flex items-center text-xs text-gray-300 px-1">暂无二级(P0 预留)</div>
              )}
            </div>
            <div className="col-span-6">
              <label className="text-xs text-sub block mb-1">
                媒体平台{mediaRequired ? <span className="text-danger ml-0.5">*</span> : <span className="text-gray-300 ml-1">(该业务类型选填)</span>}
                <span className="text-gray-300 ml-1">· 可多选</span>
              </label>
              <div className="flex flex-wrap gap-1.5 min-h-9 p-1 border border-line rounded-field">
                {mediaOptions.map((o) => {
                  const on = selectedMedia.includes(o.label)
                  return (
                    <button key={o.valueId} type="button" onClick={() => toggleMedia(o.label)}
                      className={`px-3 py-1 rounded-field text-sm border transition-colors ${
                        on ? 'bg-brand text-white border-brand' : 'bg-white border-line text-ink hover:border-brand'}`}>
                      {o.label}
                    </button>
                  )
                })}
              </div>
              {selectedMedia.length > 1 && <p className="text-[11px] text-gray-400 mt-1">已选 {selectedMedia.length} 个媒体,均路由到本版本,维度与返点信息一致(§6.1.1)</p>}
            </div>
            <div className="col-span-3">
              <label className="text-xs text-sub block mb-1">政策开始时间</label>
              <div className="flex items-center gap-1.5">
                <input type="date" className={inputCls} value={schema.effectiveFrom || ''} onChange={(e) => updateBase({ effectiveFrom: e.target.value })} />
                {schema.effectiveFrom && (
                  <button onClick={() => updateBase({ effectiveFrom: '' })} className="text-xs text-gray-400 hover:text-danger shrink-0" title="清空 = 设为常驻版本">清空</button>
                )}
              </div>
              <p className="text-[11px] text-gray-400 mt-1">留空 = 常驻版本(无下界限制,§6.2)</p>
            </div>
            <div className="col-span-3">
              <label className="text-xs text-sub block mb-1">有效期上界(自动计算)</label>
              <div className="h-9 flex items-center px-3 bg-canvas rounded-field text-sm text-sub">{effectiveTo || '常驻,无上界'}</div>
              <p className="text-[11px] text-gray-400 mt-1">由同组(业务类型+媒体)下一版本开始时间自动浮动,无需手填(§6.2)</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-4">
          {/* 左: 可拖字段库 */}
          <div className="col-span-3 bg-white rounded-card border border-line">
            <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink">可拖字段库</div>
            <div className="p-3 space-y-4 max-h-[640px] overflow-y-auto">
              <FieldLibraryGroup title="系统维度" identity="systemDim"
                items={dimensions.filter((d) => !d.isChargeItem).map((d) => ({ id: `lib-dim-${d.key}`, label: d.name }))} />
              <FieldLibraryGroup title="系统控制字段" identity="systemControl"
                items={controlFieldDefs.map((c) => ({ id: `lib-ctrl-${c.key}`, label: c.label }))} />
              <FieldLibraryGroup title="自定义字段(控件类型)" identity="custom"
                items={controlWidgets.map((w) => ({ id: `lib-widget-${w.type}`, label: w.label }))} />
              {/* 计费项池: 拖入画布"返点信息"区(§6.5.4 返点信息来源 = 计费项池) */}
              <div>
                <div className="text-[11px] px-2 py-0.5 rounded inline-flex items-center gap-1 mb-2 bg-orange-50 text-orange-600">
                  <FileCog size={11} />计费项池
                </div>
                <div className="space-y-1.5">
                  {chargeItems.filter((c) => !schema.chargeItemIds.includes(c.id)).map((c) => (
                    <LibraryItem key={c.id} id={`lib-charge-${c.id}`} label={c.name} />
                  ))}
                  {chargeItems.every((c) => schema.chargeItemIds.includes(c.id)) && (
                    <div className="text-[11px] text-gray-300 px-2">全部计费项已加入</div>
                  )}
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
              {/* 分区一: 基础信息(表单设计区) */}
              {schema.groups.map((g) => (
                <CanvasGroup key={g} group={g} fields={schema.fields.filter((f) => f.group === g)}
                  selField={selField} onSelect={selectField} />
              ))}
              {/* 分区二: 返点信息(计费项池拖入, §6.5.4) */}
              <RebateZone chargeItemIds={schema.chargeItemIds} chargeItems={chargeItems}
                selCharge={selCharge} onSelect={selectCharge} onRemove={removeChargeItem} />
            </div>
          </div>

          {/* 右: 字段属性面板 */}
          <div className="col-span-3 bg-white rounded-card border border-line max-h-[640px] overflow-y-auto">
            <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink flex items-center justify-between sticky top-0 bg-white z-10">
              <span className="flex items-center gap-1.5"><Settings2 size={14} />{selectedCharge ? '计费项属性' : '字段属性'}</span>
              {selectedField && (
                <button onClick={() => deleteField(selectedField.key)} className="text-gray-400 hover:text-danger" title="删除字段">
                  <Trash2 size={14} />
                </button>
              )}
              {selectedCharge && (
                <button onClick={() => removeChargeItem(selectedCharge.id)} className="text-gray-400 hover:text-danger" title="移除计费项">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <div className="p-4">
              {selectedCharge ? (
                <ChargeItemPropsEditor charge={selectedCharge} dimensions={dimensions}
                  config={schema.chargeItemConfigs?.[selectedCharge.id]}
                  onSplitKeysChange={(keys) => updateSplitKeys(selectedCharge.id, keys)} />
              ) : selectedField ? (
                <FieldPropsEditor field={selectedField} schema={schema} dimensions={dimensions}
                  onChange={(patch) => updateField(selectedField.key, patch)}
                  onLinkagesChange={updateLinkages} />
              ) : (
                <p className="text-sm text-sub py-8 text-center">点击画布字段或计费项查看属性,或从左侧拖拽新增</p>
              )}
            </div>
          </div>
        </div>
        </>
        )}
      </div>

      <DragOverlay>
        {activeDrag ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm border border-brand bg-brand-light text-brand rounded shadow-lg">
            <GripVertical size={13} />{activeDrag.label}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
    <PolicyEditModal open={previewOpen} onClose={() => setPreviewOpen(false)} previewSchema={schema} />
    </>
  )
}

// ============ 修订历史(§6.7.6) ============
function RevisionHistory({ schema }: { schema: PolicySchema }) {
  const history = schema.revisionHistory || []
  const [snapshot, setSnapshot] = React.useState<RevisionEntry | null>(null)
  if (!history.length) {
    return <div className="bg-white rounded-card border border-line p-8 text-center text-sm text-sub">该版本暂无修订历史</div>
  }
  return (
    <div className="bg-white rounded-card border border-line">
      <div className="px-4 py-3 border-b border-line text-sm font-semibold text-ink">
        修订历史 · 当前修订 <Tag color="blue">{schema.revision}</Tag>
      </div>
      <div className="p-4">
        <div className="text-[11px] text-gray-400 mb-3">修订是版本内迭代,不改变版本身份(version_id),只追加历史。已落地单据绑定提单时的修订号,不受后续修订影响(§6.7)。</div>
        <ol className="relative border-l border-line ml-2">
          {history.slice().reverse().map((r) => (
            <li key={r.revision} className="mb-4 ml-4">
              <div className="absolute -left-1.5 w-3 h-3 rounded-full bg-brand border-2 border-white" />
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-sm font-medium text-ink">{r.revision}</span>
                <Tag color={r.status === 'published' ? 'green' : 'gray'}>{r.status === 'published' ? '已发布' : '草稿'}</Tag>
                <span className="text-xs text-sub">{r.date} · {r.author}</span>
                <button onClick={() => setSnapshot(r)} className="text-xs text-brand hover:underline ml-auto">查看快照</button>
              </div>
              <div className="text-xs text-sub">{r.summary}</div>
            </li>
          ))}
        </ol>
      </div>
      {snapshot && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6" onClick={() => setSnapshot(null)}>
          <div className="bg-white rounded-card w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-ink">{snapshot.revision} 快照</span>
              <button onClick={() => setSnapshot(null)} className="text-gray-400 hover:text-ink"><X size={18} /></button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-sub">修订号</span><span className="text-ink">{snapshot.revision}</span></div>
              <div className="flex justify-between"><span className="text-sub">状态</span><span className="text-ink">{snapshot.status === 'published' ? '已发布' : '草稿'}</span></div>
              <div className="flex justify-between"><span className="text-sub">修订时间</span><span className="text-ink">{snapshot.date}</span></div>
              <div className="flex justify-between"><span className="text-sub">修订人</span><span className="text-ink">{snapshot.author}</span></div>
              <div className="pt-2 border-t border-line"><span className="text-sub block mb-1">改动摘要</span><span className="text-ink">{snapshot.summary}</span></div>
            </div>
            <p className="text-[11px] text-gray-400 mt-3">P1 将支持快照间 diff 对比高亮差异(§6.7.6)。</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ============ 字段库分组(可拖) ============
function FieldLibraryGroup({ title, identity, items }: { title: string; identity: keyof typeof identityMeta; items: { id: string; label: string }[] }) {
  const M = identityMeta[identity]
  return (
    <div>
      <div className={`text-[11px] px-2 py-0.5 rounded inline-flex items-center gap-1 mb-2 ${M.cls}`}>
        <M.icon size={11} />{M.label}
      </div>
      <div className="space-y-1.5">
        {items.map((it) => <LibraryItem key={it.id} id={it.id} label={it.label} />)}
      </div>
    </div>
  )
}

function LibraryItem({ id, label }: { id: string; label: string }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data: { label } })
  return (
    <div ref={setNodeRef} {...listeners} {...attributes}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 text-sm border border-dashed rounded cursor-grab transition-colors ${
        isDragging ? 'opacity-40' : 'border-line text-sub hover:border-brand hover:text-brand'}`}>
      <GripVertical size={13} className="text-gray-300" />{label}
    </div>
  )
}

// ============ 返点信息区(可放, 计费项池拖入 §6.5.4) ============
function RebateZone({ chargeItemIds, chargeItems, selCharge, onSelect, onRemove }: {
  chargeItemIds: string[]; chargeItems: ChargeItem[]; selCharge: string | null
  onSelect: (id: string) => void; onRemove: (id: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'rebate-zone' })
  const items = chargeItemIds.map((id) => chargeItems.find((c) => c.id === id)).filter(Boolean) as ChargeItem[]
  return (
    <div className="mt-6">
      <div className="text-[13px] font-medium text-sub mb-2 pb-1 border-b border-line">返点信息（计费项）</div>
      <div ref={setNodeRef} className={`rounded p-2 min-h-[80px] transition-colors ${isOver ? 'bg-orange-50/60 ring-1 ring-orange-300' : 'bg-canvas/40'}`}>
        {items.length === 0 ? (
          <div className="text-xs text-gray-300 text-center py-6 border border-dashed border-line rounded">从左侧「计费项池」拖拽计费项到此</div>
        ) : (
          <div className="space-y-1.5">
            {items.map((ci) => (
              <button key={ci.id} onClick={() => onSelect(ci.id)}
                className={`w-full flex items-center justify-between border rounded px-3 py-2 text-left transition-colors ${
                  selCharge === ci.id ? 'border-brand bg-brand-light' : 'border-line bg-white hover:border-brand'}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm text-ink truncate">{ci.name}</span>
                  <span className="text-[11px] text-gray-400 font-mono">{ci.code}</span>
                  {ci.isTiered && <Tag color="orange">阶梯</Tag>}
                </div>
                <span onClick={(e) => { e.stopPropagation(); onRemove(ci.id) }} className="text-gray-400 hover:text-danger shrink-0" title="移除"><X size={14} /></span>
              </button>
            ))}
          </div>
        )}
      </div>
      {items.length > 0 && <p className="text-[11px] text-gray-400 mt-1.5">共 {items.length} 个计费项。点选可配拆分键;填写列由计费项 schema 驱动(值类型/阶梯形态),前台按此渲染返点表格(§6.5.4)。</p>}
    </div>
  )
}

// ============ 计费项属性编辑(版本上下文: 拆分键 + 填写列预览, §6.5.4) ============
function ChargeItemPropsEditor({ charge, dimensions, config, onSplitKeysChange }: {
  charge: ChargeItem; dimensions: Dimension[]; config?: { splitKeys: string[] }
  onSplitKeysChange: (keys: string[]) => void
}) {
  const [expanded, setExpanded] = React.useState({ basic: true, split: true, columns: true })
  const toggle = (k: keyof typeof expanded) => setExpanded((e) => ({ ...e, [k]: !e[k] }))
  const splitKeys = config?.splitKeys || []
  const defaultSplitKeys = charge.defaultSplitKeys || []
  const dimName = (key: string) => dimensions.find((d) => d.key === key)?.name || key
  const isSameAsDefault = splitKeys.length === defaultSplitKeys.length && defaultSplitKeys.every((k) => splitKeys.includes(k))
  const splittableDims = dimensions.filter((d) => !d.isChargeItem)
  const toggleSplitKey = (key: string) => {
    onSplitKeysChange(splitKeys.includes(key) ? splitKeys.filter((k) => k !== key) : [...splitKeys, key])
  }
  // 填写列由计费项 schema 派生(§6.5.4): 值类型决定值列,阶梯决定起止列,阶梯才有消耗周期
  const valueColLabel = charge.valueType === 'rebate_pct' ? '返点比例(%)' : charge.valueType === 'rebate_amt' ? '返点金额($)' : '服务费率(%)'
  const columns = ['计费项', ...(charge.isTiered ? ['消耗周期', '起($)', '止($)'] : []), valueColLabel, '备注']

  return (
    <div className="space-y-3 text-sm">
      <Section title="基础信息(只读)" expanded={expanded.basic} onToggle={() => toggle('basic')}>
        <ReadonlyRow label="计费项" value={charge.name} />
        <ReadonlyRow label="编号" value={charge.code} />
        <ReadonlyRow label="值类型" value={valueColLabel.replace(/\(.*\)/, '')} />
        <ReadonlyRow label="是否阶梯" value={charge.isTiered ? `是(${charge.tierType === 'range' ? '自由区间' : '固定档位'})` : '否'} />
      </Section>

      {/* 拆分键(§4.3 注: 计费项×版本上下文属性) */}
      <Section title="拆分键" expanded={expanded.split} onToggle={() => toggle('split')}>
        <div className="text-[11px] text-gray-400 mb-1.5">按勾选的系统维度拆 offer。拖入版本时会继承计费项池默认拆分键；这里保存的是本版本覆盖后的最终值。</div>
        <div className="rounded border border-dashed border-line bg-canvas px-2 py-1.5 mb-2 text-[11px] text-sub">
          <div>计费项池默认：{defaultSplitKeys.length ? defaultSplitKeys.map(dimName).join('、') : '未配置'}</div>
          <div>当前版本状态：{isSameAsDefault ? '沿用默认' : '已覆盖'}</div>
        </div>
        <div className="max-h-44 overflow-y-auto border border-line rounded p-2 space-y-1">
          {splittableDims.map((d) => (
            <label key={d.key} className="flex items-center gap-2 py-0.5 text-sm cursor-pointer">
              <input type="checkbox" checked={splitKeys.includes(d.key)} onChange={() => toggleSplitKey(d.key)} />
              {d.name}
            </label>
          ))}
        </div>
        {splitKeys.length === 0 && <div className="text-[11px] text-gray-400 mt-1">未配拆分键 → 该计费项不按维度拆分,整体一条 offer。</div>}
      </Section>

      {/* 填写列预览(只读, 由计费项 schema 派生) */}
      <Section title="填写列(由计费项 schema 派生,只读)" expanded={expanded.columns} onToggle={() => toggle('columns')}>
        <div className="text-[11px] text-gray-400 mb-1.5">列的显隐由计费项值类型/阶梯形态决定,前台用多行表格渲染。运营不改控件类型。</div>
        <div className="flex flex-wrap gap-1.5">
          {columns.map((c) => (
            <span key={c} className="text-[11px] bg-canvas text-ink px-2 py-0.5 rounded border border-line">{c}</span>
          ))}
        </div>
      </Section>
    </div>
  )
}

// ============ 画布分组(可放) ============
function CanvasGroup({ group, fields, selField, onSelect }: {
  group: string; fields: FieldSchema[]; selField: string | null; onSelect: (k: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `group-${group}` })
  return (
    <div className="mb-4">
      <div className="text-[13px] font-medium text-sub mb-2 pb-1 border-b border-line">{group}</div>
      <div ref={setNodeRef} className={`grid grid-cols-12 gap-2 min-h-[44px] rounded p-1 transition-colors ${isOver ? 'bg-brand-light/60 ring-1 ring-brand/40' : ''}`}>
        <SortableContext items={fields.map((f) => f.key)} strategy={verticalListSortingStrategy}>
          {fields.map((f) => (
            <CanvasField key={f.key} field={f} selected={selField === f.key} onSelect={() => onSelect(f.key)} />
          ))}
        </SortableContext>
        {fields.length === 0 && <div className="col-span-12 text-xs text-gray-300 text-center py-3 border border-dashed border-line rounded">拖拽字段到此分组</div>}
      </div>
    </div>
  )
}

function CanvasField({ field, selected, onSelect }: { field: FieldSchema; selected: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: field.key })
  const M = identityMeta[field.identity]
  const colCls = colClsMap[field.colSpan]
  const style: React.CSSProperties = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }
  return (
    <div ref={setNodeRef} style={style}
      className={`${colCls} text-left p-2.5 rounded border transition-colors ${selected ? 'border-brand bg-brand-light' : 'border-line hover:border-brand'}`}>
      <div className="flex items-center justify-between gap-1">
        <button onClick={onSelect} className="flex-1 text-left flex items-center justify-between min-w-0">
          <span className="text-sm text-ink truncate">{field.label}{field.required && <span className="text-danger">*</span>}</span>
          <span className="text-[10px] text-gray-400 shrink-0 ml-1">{spanLabel[field.colSpan]}</span>
        </button>
        <span {...listeners} {...attributes} className="cursor-grab text-gray-300 hover:text-brand shrink-0"><GripVertical size={14} /></span>
      </div>
      <span className={`text-[10px] px-1 py-0.5 rounded mt-1 inline-block ${M.cls}`}>{M.label}</span>
    </div>
  )
}

// ============ 字段属性编辑 ============
function FieldPropsEditor({ field, schema, dimensions, onChange, onLinkagesChange }: {
  field: FieldSchema; schema: PolicySchema; dimensions: Dimension[]; onChange: (patch: Partial<FieldSchema>) => void
  onLinkagesChange: (linkages: LinkageRule[]) => void
}) {
  const [expanded, setExpanded] = React.useState({ basic: true, widget: true, options: true, linkage: true })
  const toggle = (k: keyof typeof expanded) => setExpanded((e) => ({ ...e, [k]: !e[k] }))
  const dimension = field.dimensionKey ? dimensions.find((d) => d.key === field.dimensionKey) : null
  const incomingLinkages = schema.linkages.filter((l) => l.thenShow?.includes(field.key) || l.thenRequire?.includes(field.key))
  const widgetEditable = field.identity === 'custom'

  // 系统控制字段(§6.0/§11): 引擎内置、硬编码驱动表单结构,运营能用不能改 → 全只读
  if (field.identity === 'systemControl') {
    return (
      <div className="space-y-3 text-sm">
        <div className="text-[11px] bg-purple-50 text-purple-600 rounded p-2">系统控制字段为引擎内置能力,选项与行为硬编码驱动,运营不可编辑。</div>
        <Section title="基础属性" expanded={expanded.basic} onToggle={() => toggle('basic')}>
          <ReadonlyRow label="字段标签" value={field.label} />
          <ReadonlyRow label="字段身份" value={identityMeta[field.identity].label} />
          <ReadonlyRow label="控件类型" value={widgetLabel[field.widget] || field.widget} />
          <ReadonlyRow label="列宽" value={spanLabel[field.colSpan]} />
          <ReadonlyRow label="是否必填" value={field.required ? '是' : '否'} />
        </Section>
        {field.options && field.options.length > 0 && (
          <Section title="内置选项" expanded={expanded.options} onToggle={() => toggle('options')}>
            {field.options.map((o) => <ReadonlyRow key={o.value} label={o.value} value={o.label} />)}
          </Section>
        )}
        {/* 系统控制字段可作为联动触发源(§6.5.2 显示联动三类字段都可触发),故保留联动配置 */}
        <LinkageRuleEditor field={field} schema={schema} dimensions={dimensions} expanded={expanded.linkage} onToggle={() => toggle('linkage')}
          incomingLinkages={incomingLinkages} onLinkagesChange={onLinkagesChange} />
      </div>
    )
  }

  return (
    <div className="space-y-3 text-sm">
      {/* 基础属性 */}
      <Section title="基础属性" expanded={expanded.basic} onToggle={() => toggle('basic')}>
        <TextRow label="字段标签" value={field.label} onChange={(v) => onChange({ label: v })} />
        <ReadonlyRow label="字段身份" value={identityMeta[field.identity].label} />
        <SelectRow label="列宽" value={spanLabel[field.colSpan]} options={Object.keys(spanByLabel)}
          onChange={(v) => onChange({ colSpan: spanByLabel[v] })} />
        <SwitchRow label="是否必填" checked={!!field.required} onChange={(v) => onChange({ required: v })} />
      </Section>

      {/* 控件配置 */}
      <Section title="控件配置" expanded={expanded.widget} onToggle={() => toggle('widget')}>
        {widgetEditable ? (
          <SelectRow label="控件类型" value={field.widget} options={controlWidgets.map((w) => w.type)}
            renderOption={(t) => controlWidgets.find((w) => w.type === t)?.label || t}
            onChange={(v) => onChange({ widget: v as WidgetType })} />
        ) : (
          <ReadonlyRow label="控件类型" value={widgetLabel[field.widget] || field.widget} />
        )}
      </Section>

      {/* 下拉选择 / 多选专属配置 */}
      {(field.widget === 'select' || field.widget === 'multiSelect') && (
        <SelectWidgetConfig field={field} dimension={dimension} dimensions={dimensions} onChange={onChange} />
      )}

      {/* 文本框配置 */}
      {field.widget === 'text' && <TextWidgetConfig field={field} onChange={onChange} />}

      {/* 数字输入配置 */}
      {field.widget === 'number' && <NumberWidgetConfig field={field} onChange={onChange} />}

      {/* 开关配置 */}
      {field.widget === 'switch' && <SwitchWidgetConfig field={field} onChange={onChange} />}

      {/* 日期 / 月份配置 */}
      {(field.widget === 'date' || field.widget === 'month') && <DateWidgetConfig field={field} onChange={onChange} />}

      {/* 联动规则 */}
      <LinkageRuleEditor field={field} schema={schema} dimensions={dimensions} expanded={expanded.linkage} onToggle={() => toggle('linkage')}
        incomingLinkages={incomingLinkages} onLinkagesChange={onLinkagesChange} />
    </div>
  )
}

// ---- 联动规则配置块 ----
function LinkageRuleEditor({ field, schema, dimensions, expanded, onToggle, incomingLinkages, onLinkagesChange }: {
  field: FieldSchema; schema: PolicySchema; dimensions: Dimension[]; expanded: boolean; onToggle: () => void
  incomingLinkages: LinkageRule[]; onLinkagesChange: (linkages: LinkageRule[]) => void
}) {
  const otherFields = schema.fields.filter((f) => f.key !== field.key)
  const ownLinkages = schema.linkages.filter((l) => l.whenField === field.key)
  // 本字段(触发字段)的可选值, 给 equals 下拉用
  const triggerOptions = resolveFieldOptions(field, dimensions)

  const addRule = () => {
    onLinkagesChange([...schema.linkages, { whenField: field.key, equals: '', thenShow: [], thenRequire: [], note: '' }])
  }
  const updateRule = (idx: number, patch: Partial<LinkageRule>) => {
    const targetRule = ownLinkages[idx]
    onLinkagesChange(schema.linkages.map((l) => (l === targetRule ? { ...l, ...patch } : l)))
  }
  const removeRule = (idx: number) => {
    const targetRule = ownLinkages[idx]
    onLinkagesChange(schema.linkages.filter((l) => l !== targetRule))
  }
  const toggleListField = (idx: number, listKey: 'thenShow' | 'thenRequire', key: string) => {
    const rule = ownLinkages[idx]
    const list = rule[listKey] || []
    const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key]
    updateRule(idx, { [listKey]: next } as Partial<LinkageRule>)
  }

  return (
    <Section title="联动规则" expanded={expanded} onToggle={onToggle}>
      {incomingLinkages.length > 0 && (
        <div className="space-y-1 mb-2">
          <div className="text-xs text-sub">受其他字段联动控制:</div>
          {incomingLinkages.map((l, i) => (
            <div key={i} className="text-xs bg-canvas rounded p-2 text-ink">
              当「{schema.fields.find((f) => f.key === l.whenField)?.label || l.whenField}」= {String(l.equals)} 时
              {l.thenShow?.includes(field.key) && ' · 显示本字段'}
              {l.thenRequire?.includes(field.key) && ' · 必填本字段'}
              {l.note && <span className="text-sub">（{l.note}）</span>}
            </div>
          ))}
        </div>
      )}

      <div className="text-xs text-sub mb-1">以本字段为触发条件的规则:</div>
      <div className="space-y-3">
        {ownLinkages.map((rule, idx) => (
          <div key={idx} className="border border-line rounded p-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink">规则 {idx + 1}</span>
              <button onClick={() => removeRule(idx)} className="text-gray-400 hover:text-danger"><X size={13} /></button>
            </div>
            {triggerOptions.length > 0 ? (
              <div className="flex flex-col gap-1">
                <span className="text-xs text-sub">当本字段值等于</span>
                <select className={inputCls + ' text-xs'} value={String(rule.equals)}
                  onChange={(e) => updateRule(idx, { equals: e.target.value })}>
                  <option value="">请选择触发值</option>
                  {triggerOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            ) : (
              <TextRow label="当本字段值等于" value={String(rule.equals)} placeholder="如 true / fixed"
                onChange={(v) => updateRule(idx, { equals: v })} />
            )}
            <div className="flex flex-col gap-1">
              <span className="text-xs text-sub">则显示字段</span>
              <div className="max-h-28 overflow-y-auto border border-line rounded p-1.5 space-y-0.5">
                {otherFields.map((f) => (
                  <label key={f.key} className="flex items-center gap-1.5 text-xs py-0.5 cursor-pointer">
                    <input type="checkbox" checked={(rule.thenShow || []).includes(f.key)} onChange={() => toggleListField(idx, 'thenShow', f.key)} />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-sub">则必填字段</span>
              <div className="max-h-28 overflow-y-auto border border-line rounded p-1.5 space-y-0.5">
                {otherFields.map((f) => (
                  <label key={f.key} className="flex items-center gap-1.5 text-xs py-0.5 cursor-pointer">
                    <input type="checkbox" checked={(rule.thenRequire || []).includes(f.key)} onChange={() => toggleListField(idx, 'thenRequire', f.key)} />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
            <TextRow label="备注" value={rule.note || ''} placeholder="说明此规则用途" onChange={(v) => updateRule(idx, { note: v })} />
          </div>
        ))}
        <button onClick={addRule} className="flex items-center gap-1 text-xs text-brand hover:underline"><Plus size={12} />新增联动规则</button>
      </div>
    </Section>
  )
}

// ---- 下拉选择 / 多选 配置块 ----
function SelectWidgetConfig({ field, dimension, dimensions, onChange }: {
  field: FieldSchema; dimension?: Dimension | null; dimensions: Dimension[]; onChange: (patch: Partial<FieldSchema>) => void
}) {
  const [expanded, setExpanded] = React.useState(true)
  const [optExpanded, setOptExpanded] = React.useState(true)
  const isSystemDim = field.identity === 'systemDim'
  const selectionMode = field.selectionMode || (field.widget === 'multiSelect' ? 'multi' : 'single')
  // 自定义字段选了"系统维度枚举树"来源时, 也要从某个维度取值
  const usesDimension = isSystemDim || field.optionsSource === 'dimension'
  const selectableDims = dimensions.filter((d) => !d.isChargeItem && !d.isBoolean)

  const setSelectionMode = (mode: SelectionMode) => {
    onChange({ selectionMode: mode, widget: mode === 'single' ? 'select' : 'multiSelect' })
  }

  const allValueIds = dimension ? flattenValueIds(dimension.values) : []
  const exposed = field.exposedValueIds || allValueIds
  const toggleExposed = (id: string) => {
    const set = new Set(exposed)
    set.has(id) ? set.delete(id) : set.add(id)
    onChange({ exposedValueIds: Array.from(set) })
  }
  const toggleAllExposed = () => onChange({ exposedValueIds: exposed.length === allValueIds.length ? [] : allValueIds })

  const manualOptions = field.manualOptions || []
  const addManualOption = () => onChange({ manualOptions: [...manualOptions, { value: '', label: '新选项' }] })
  const updateManualOption = (idx: number, patch: Partial<{ value: string; label: string }>) => {
    const next = manualOptions.slice(); next[idx] = { ...next[idx], ...patch }; onChange({ manualOptions: next })
  }
  const removeManualOption = (idx: number) => onChange({ manualOptions: manualOptions.filter((_, i) => i !== idx) })

  // 当前字段的可选项列表(用于配置互斥分组 / 自动勾选锁定关系)
  const optionList: { value: string; label: string }[] = usesDimension && dimension
    ? flattenDimValues(dimension.values).filter((v) => exposed.includes(v.valueId)).map((v) => ({ value: v.valueId, label: v.label }))
    : !usesDimension && field.optionsSource !== 'dimension'
      ? manualOptions.map((o) => ({ value: o.value, label: o.label }))
      : (field.options || [])

  // 互斥分组(§6.6.1): 选项按组划分,组内只能选一个,不同组可叠加
  const exclusiveGroups = field.exclusiveGroups || []
  const groupedValues = new Set(exclusiveGroups.flat())
  const ungroupedOptions = optionList.filter((o) => !groupedValues.has(o.value))
  const addGroup = () => onChange({ exclusiveGroups: [...exclusiveGroups, []] })
  const removeGroup = (idx: number) => onChange({ exclusiveGroups: exclusiveGroups.filter((_, i) => i !== idx) })
  const addToGroup = (idx: number, value: string) => {
    if (!value) return
    const next = exclusiveGroups.map((g, i) => (i === idx ? [...g, value] : g))
    onChange({ exclusiveGroups: next })
  }
  const removeFromGroup = (idx: number, value: string) => {
    const next = exclusiveGroups.map((g, i) => (i === idx ? g.filter((v) => v !== value) : g))
    onChange({ exclusiveGroups: next })
  }

  const impliedValueMap = field.impliedValueMap || {}
  const toggleImpliedPair = (trigger: string, target: string) => {
    const list = impliedValueMap[trigger] || []
    const next = list.includes(target) ? list.filter((x) => x !== target) : [...list, target]
    onChange({ impliedValueMap: { ...impliedValueMap, [trigger]: next } })
  }
  // 规则式: 列出所有已添加的触发项(含联动列表为空的待配置规则)
  const impliedTriggers = Object.keys(impliedValueMap)
  const addImpliedRule = (trigger: string) => {
    if (!trigger || impliedValueMap[trigger]) return
    onChange({ impliedValueMap: { ...impliedValueMap, [trigger]: [] } })
  }
  const removeImpliedRule = (trigger: string) => {
    const next = { ...impliedValueMap }; delete next[trigger]
    onChange({ impliedValueMap: next })
  }
  const [pendingTrigger, setPendingTrigger] = React.useState('')

  const showExclusiveGroupConfig = field.widget === 'multiSelect' && selectionMode === 'multiExclusive' && optionList.length >= 2
  const showValueRelationConfig = field.widget === 'multiSelect' && (selectionMode === 'multi' || selectionMode === 'multiExclusive') && optionList.length >= 2

  return (
    <Section title="下拉选择配置" expanded={expanded} onToggle={() => setExpanded((e) => !e)}>
      {!isSystemDim && (
        <SelectRow label="选项来源" value={field.optionsSource === 'manual' ? '手动输入' : '系统维度枚举树'}
          options={['系统维度枚举树', '手动输入']}
          onChange={(v) => onChange({ optionsSource: v === '手动输入' ? 'manual' : 'dimension' })} />
      )}
      {/* 自定义字段选了"系统维度枚举树"来源 → 必须先选具体维度(§6.6.1) */}
      {!isSystemDim && field.optionsSource === 'dimension' && (
        <SelectRow label="关联维度" value={dimension?.name || ''}
          options={selectableDims.map((d) => d.name)}
          onChange={(name) => {
            const d = selectableDims.find((x) => x.name === name)
            if (d) onChange({ dimensionKey: d.key, exposedValueIds: flattenValueIds(d.values), hierarchyDisplay: hasNestedChildren(d.values) })
          }} />
      )}
      <SelectRow label="选择模式" value={selectionMode === 'multi' ? '多选' : selectionMode === 'multiExclusive' ? '多选互斥' : '单选'}
        options={['单选', '多选', '多选互斥']}
        onChange={(v) => setSelectionMode(v === '多选' ? 'multi' : v === '多选互斥' ? 'multiExclusive' : 'single')} />
      {selectionMode === 'multiExclusive' && (
        <div className="text-xs bg-canvas rounded p-2 text-sub">
          互斥分组模式：选项按下方"互斥分组"划分,组内只能选一个,不同组的选项可以同时选中。未分组的选项不参与互斥,行为等同多选。
        </div>
      )}

      {/* 互斥分组(§6.6.1): 选项按组划分,组内单选、组间可叠加 */}
      {showExclusiveGroupConfig && (
        <div className="border-t border-line pt-2 mt-1">
          <div className="text-xs font-medium text-sub mb-1">互斥分组</div>
          <div className="text-[11px] text-gray-400 mb-1.5">同一组内的选项互斥(选其一会自动取消组内其它已选),不同组之间可以叠加选中。同一个选项可同时加入多个组(如 A 与 B 互斥、A 又与 C 互斥,但 B、C 不互斥)。</div>
          <div className="space-y-2">
            {exclusiveGroups.map((group, gi) => {
              const groupOptions = optionList.filter((o) => group.includes(o.value))
              // 只排除"当前组"已有的,其它组已含的仍可加 → 同一选项可属于多个互斥组
              const addableOptions = optionList.filter((o) => !group.includes(o.value))
              return (
                <div key={gi} className="border border-line rounded p-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink">分组 {gi + 1}</span>
                    <button onClick={() => removeGroup(gi)} className="text-gray-400 hover:text-danger"><Trash2 size={12} /></button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {groupOptions.length === 0 && <span className="text-[11px] text-gray-300">空分组,从下方添加选项</span>}
                    {groupOptions.map((o) => (
                      <span key={o.value} className="flex items-center gap-1 text-[11px] bg-brand-light text-brand px-1.5 py-0.5 rounded">
                        {o.label}
                        <button onClick={() => removeFromGroup(gi, o.value)} className="hover:text-danger"><X size={10} /></button>
                      </span>
                    ))}
                  </div>
                  {addableOptions.length > 0 && (
                    <select className={inputCls + ' text-xs h-7'} value="" onChange={(e) => addToGroup(gi, e.target.value)}>
                      <option value="">+ 添加选项到此组</option>
                      {addableOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  )}
                </div>
              )
            })}
            <button onClick={addGroup} className="flex items-center gap-1 text-xs text-brand hover:underline"><Plus size={12} />新建分组</button>
          </div>
          {ungroupedOptions.length > 0 && (
            <div className="text-[11px] text-gray-400 mt-1.5">未分组(不参与互斥): {ungroupedOptions.map((o) => o.label).join('、')}</div>
          )}
        </div>
      )}

      {/* 同字段内自动勾选锁定(规则式): 选中触发项时自动勾选并锁定联动项 */}
      {showValueRelationConfig && (
        <div className="border-t border-line pt-2 mt-1">
          <div className="text-xs font-medium text-sub mb-1">自动勾选锁定关系</div>
          <div className="text-[11px] text-gray-400 mb-1.5">选中"触发项"时会自动勾选下列"联动项",联动项在触发项取消前不可手动取消。按需添加规则即可,无需为每个选项都配置。</div>
          <div className="space-y-2">
            {impliedTriggers.map((trigger) => {
              const triggerOpt = optionList.find((o) => o.value === trigger)
              const targets = optionList.filter((o) => o.value !== trigger)
              return (
                <div key={trigger} className="border border-line rounded p-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-ink">选中「{triggerOpt?.label || trigger}」时,自动勾选并锁定:</span>
                    <button onClick={() => removeImpliedRule(trigger)} className="text-gray-400 hover:text-danger"><Trash2 size={12} /></button>
                  </div>
                  <div className="flex flex-wrap gap-1 pl-1">
                    {targets.map((target) => (
                      <label key={target.value} className="flex items-center gap-1 text-[11px] bg-canvas px-1.5 py-0.5 rounded cursor-pointer">
                        <input type="checkbox" checked={(impliedValueMap[trigger] || []).includes(target.value)}
                          onChange={() => toggleImpliedPair(trigger, target.value)} />
                        {target.label}
                      </label>
                    ))}
                  </div>
                </div>
              )
            })}
            {/* 新增规则: 选触发项 */}
            <select className={inputCls + ' text-xs h-7'} value={pendingTrigger}
              onChange={(e) => { addImpliedRule(e.target.value); setPendingTrigger('') }}>
              <option value="">+ 新增规则(选触发项)</option>
              {optionList.filter((o) => !impliedValueMap[o.value]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* 暴露的枚举值: 系统维度 / 自定义字段引用维度 都走这里 */}
      {usesDimension && dimension && (
        <div className="border-t border-line pt-2 mt-1">
          <button onClick={() => setOptExpanded((e) => !e)} className="flex items-center justify-between w-full text-xs font-medium text-sub mb-2">
            <span>暴露的枚举值(共 {allValueIds.length} 个,已选 {exposed.length})</span>
            {optExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {optExpanded && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <button onClick={toggleAllExposed} className="text-brand hover:underline">{exposed.length === allValueIds.length ? '取消全选' : '全选'}</button>
                {hasNestedChildren(dimension.values) && (
                  <SwitchRow label="按层级展示" checked={!!field.hierarchyDisplay} onChange={(v) => onChange({ hierarchyDisplay: v })} compact />
                )}
              </div>
              <div className="max-h-44 overflow-y-auto border border-line rounded p-2 space-y-1">
                <ValueTreeCheckbox values={dimension.values} exposed={exposed} onToggle={toggleExposed} depth={0} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 自定义字段: 手动选项列表 */}
      {!isSystemDim && field.optionsSource !== 'dimension' && (
        <div className="border-t border-line pt-2 mt-1 space-y-1.5">
          <div className="text-xs font-medium text-sub">手动选项列表</div>
          {manualOptions.map((o, i) => {
            const valueEmpty = !o.value.trim()
            return (
              <div key={i} className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <input className={inputCls + ` text-xs h-7 flex-1 ${valueEmpty ? 'border-danger' : ''}`} value={o.value}
                    placeholder="选项值(必填)" onChange={(e) => updateManualOption(i, { value: e.target.value })} />
                  <input className={inputCls + ' text-xs h-7 flex-1'} value={o.label} placeholder="选项标签"
                    onChange={(e) => updateManualOption(i, { label: e.target.value })} />
                  <button onClick={() => removeManualOption(i)} className="text-gray-400 hover:text-danger shrink-0"><X size={14} /></button>
                </div>
                {valueEmpty && <div className="text-[11px] text-danger">选项值不能为空</div>}
              </div>
            )
          })}
          <button onClick={addManualOption} className="flex items-center gap-1 text-xs text-brand hover:underline"><Plus size={12} />新增选项</button>
        </div>
      )}
    </Section>
  )
}

function ValueTreeCheckbox({ values, exposed, onToggle, depth }: {
  values: DimensionValue[]; exposed: string[]; onToggle: (id: string) => void; depth: number
}) {
  return (
    <>
      {values.map((v) => (
        <div key={v.valueId}>
          <label className="flex items-center gap-2 py-0.5 text-sm cursor-pointer" style={{ paddingLeft: depth * 14 }}>
            <input type="checkbox" checked={exposed.includes(v.valueId)} onChange={() => onToggle(v.valueId)} />
            {v.label}
          </label>
          {v.children && v.children.length > 0 && <ValueTreeCheckbox values={v.children} exposed={exposed} onToggle={onToggle} depth={depth + 1} />}
        </div>
      ))}
    </>
  )
}

// ---- 文本框配置块 ----
function TextWidgetConfig({ field, onChange }: { field: FieldSchema; onChange: (patch: Partial<FieldSchema>) => void }) {
  const [expanded, setExpanded] = React.useState(true)
  const validationLabel: Record<TextValidation, string> = { none: '无', required: '必填', numeric: '纯数字', percent: '百分比' }
  const validation = field.validationType || 'none'
  return (
    <Section title="文本框配置" expanded={expanded} onToggle={() => setExpanded((e) => !e)}>
      <NumberInputRow label="最大字数" value={field.maxLength} onChange={(v) => onChange({ maxLength: v })} />
      <TextRow label="占位符" value={field.placeholder || ''} onChange={(v) => onChange({ placeholder: v })} />
      <SelectRow label="校验类型" value={validationLabel[validation]} options={Object.values(validationLabel)}
        onChange={(v) => {
          const key = (Object.keys(validationLabel) as TextValidation[]).find((k) => validationLabel[k] === v) || 'none'
          onChange({ validationType: key })
        }} />
    </Section>
  )
}

// ---- 数字输入配置块 ----
function NumberWidgetConfig({ field, onChange }: { field: FieldSchema; onChange: (patch: Partial<FieldSchema>) => void }) {
  const [expanded, setExpanded] = React.useState(true)
  return (
    <Section title="数字输入配置" expanded={expanded} onToggle={() => setExpanded((e) => !e)}>
      <NumberInputRow label="最小值" value={field.min} onChange={(v) => onChange({ min: v })} />
      <NumberInputRow label="最大值" value={field.max} onChange={(v) => onChange({ max: v })} />
      <NumberInputRow label="小数位数" value={field.decimals} onChange={(v) => onChange({ decimals: v })} />
      <TextRow label="单位" value={field.unit || ''} placeholder="如 %、元、个" onChange={(v) => onChange({ unit: v })} />
    </Section>
  )
}

// ---- 开关配置块 ----
function SwitchWidgetConfig({ field, onChange }: { field: FieldSchema; onChange: (patch: Partial<FieldSchema>) => void }) {
  const [expanded, setExpanded] = React.useState(true)
  return (
    <Section title="开关配置" expanded={expanded} onToggle={() => setExpanded((e) => !e)}>
      <TextRow label="真值标签" value={field.trueLabel || '是'} onChange={(v) => onChange({ trueLabel: v })} />
      <TextRow label="假值标签" value={field.falseLabel || '否'} onChange={(v) => onChange({ falseLabel: v })} />
      <SwitchRow label="默认状态" checked={!!field.defaultBool} onChange={(v) => onChange({ defaultBool: v })} />
    </Section>
  )
}

// ---- 日期 / 月份配置块 ----
function DateWidgetConfig({ field, onChange }: { field: FieldSchema; onChange: (patch: Partial<FieldSchema>) => void }) {
  const [expanded, setExpanded] = React.useState(true)
  const isMonth = field.widget === 'month'
  return (
    <Section title={isMonth ? '月份选择配置' : '日期选择配置'} expanded={expanded} onToggle={() => setExpanded((e) => !e)}>
      <DateInputRow label="可选范围下限" value={field.minDate || ''} isMonth={isMonth} onChange={(v) => onChange({ minDate: v })} />
      <DateInputRow label="可选范围上限" value={field.maxDate || ''} isMonth={isMonth} onChange={(v) => onChange({ maxDate: v })} />
      <DateInputRow label="默认值" value={field.defaultDate || ''} isMonth={isMonth} onChange={(v) => onChange({ defaultDate: v })} />
      <SwitchRow label="是否必填" checked={!!field.required} onChange={(v) => onChange({ required: v })} />
    </Section>
  )
}

// ============ 通用展开区块 ============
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

// ============ 受控输入行组件 ============
function ReadonlyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-sub">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  )
}
function TextRow({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-sub">{label}</span>
      <input className={inputCls + ' text-xs h-8'} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
function NumberInputRow({ label, value, onChange }: { label: string; value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-sub">{label}</span>
      <input type="number" className={inputCls + ' text-xs h-8'} value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
    </div>
  )
}
function DateInputRow({ label, value, isMonth, onChange }: { label: string; value: string; isMonth?: boolean; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-sub">{label}</span>
      <input type={isMonth ? 'month' : 'date'} className={inputCls + ' text-xs h-8'} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
function SwitchRow({ label, checked, onChange, compact }: { label: string; checked: boolean; onChange: (v: boolean) => void; compact?: boolean }) {
  return (
    <div className={`flex items-center justify-between text-xs ${compact ? '' : ''}`}>
      <span className="text-sub">{label}</span>
      <button onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full relative transition-colors ${checked ? 'bg-brand' : 'bg-gray-200'}`}>
        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${checked ? 'right-0.5' : 'left-0.5'}`} />
      </button>
    </div>
  )
}
function SelectRow({ label, value, options, onChange, renderOption }: {
  label: string; value: string; options: string[]; onChange: (v: string) => void; renderOption?: (v: string) => string
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-sub">{label}</span>
      <select className={inputCls + ' text-xs h-8'} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{renderOption ? renderOption(o) : o}</option>)}
      </select>
    </div>
  )
}
