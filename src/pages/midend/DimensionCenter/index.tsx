import React from 'react'
import { PageHeader, Button, Tag, Modal, inputCls, useToast } from '@/components'
import { useStore, genId } from '@/store'
import type { DimensionValue } from '@/types'
import { ChevronRight, ChevronDown, Plus, GripVertical, Pencil, Trash2 } from 'lucide-react'

export default function DimensionCenter() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const dims = state.dimensions
  const [active, setActive] = React.useState(dims[0].key)
  const [showLevel, setShowLevel] = React.useState(true)
  const dim = dims.find((d) => d.key === active)!

  // 弹窗状态: 新增/编辑
  const [modal, setModal] = React.useState<{ mode: 'add' | 'edit'; parentId?: string; valueId: string; label: string } | null>(null)

  const openAdd = (parentId?: string) => setModal({ mode: 'add', parentId, valueId: genId(dim.key), label: '' })
  const openEdit = (v: DimensionValue) => setModal({ mode: 'edit', valueId: v.valueId, label: v.label })

  const submit = () => {
    if (!modal || !modal.label.trim()) { toast('请输入枚举值名称'); return }
    if (modal.mode === 'add') {
      const valueId = modal.valueId.trim()
      if (!valueId) { toast('请输入 value_id'); return }
      const exists = flatten(dim.values).some((v) => v.valueId === valueId)
      if (exists) { toast(`value_id「${valueId}」已存在`); return }
      dispatch({ t: 'dim/addValue', dimKey: dim.key, parentId: modal.parentId, value: { valueId, label: modal.label.trim() } })
      toast('已新增枚举值')
    } else {
      dispatch({ t: 'dim/updateValue', dimKey: dim.key, valueId: modal.valueId, label: modal.label.trim() })
      toast('已保存')
    }
    setModal(null)
  }

  const del = (v: DimensionValue) => {
    if (window.confirm(`确认删除「${v.label}」${v.children?.length ? '及其全部子节点' : ''}？`)) {
      dispatch({ t: 'dim/deleteValue', dimKey: dim.key, valueId: v.valueId })
      toast('已删除')
    }
  }

  return (
    <div>
      <PageHeader title="维度配置中心" desc="8 个系统维度的原子库；轻维度用列表，层级维度用树编辑器" />
      <div className="flex flex-col gap-4">
        {/* 顶部维度类型选择 */}
        <div className="bg-white rounded-card border border-line p-3">
          <div className="text-xs text-sub mb-2.5 px-1">选择维度类型</div>
          <div className="flex flex-wrap gap-2">
            {dims.map((d) => {
              const count = d.isChargeItem ? null : flatten(d.values).length
              return (
                <button key={d.key} onClick={() => setActive(d.key)}
                  className={`flex flex-col gap-1.5 px-4 py-2.5 rounded-lg text-sm border text-left transition-colors min-w-[150px] ${
                    active === d.key ? 'bg-brand-light text-brand border-brand/40' : 'border-line text-ink hover:bg-canvas'}`}>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{d.name}</span>
                    {d.isChargeItem ? <Tag color="orange">重维度</Tag> : d.isBoolean ? <Tag color="gray">布尔</Tag> : d.isHierarchical ? <Tag color="blue">树</Tag> : null}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-sub">
                    <span>{count === null ? '计费项' : `${count} 个枚举`}</span>
                    {d.updatedAt && <span className="text-gray-400">{d.updatedAt}</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 底部枚举值配置区 */}
        <div className="bg-white rounded-card border border-line">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-line">
            <div className="font-semibold text-ink">{dim.name} · 枚举值管理</div>
            <div className="flex items-center gap-3">
              {dim.isHierarchical && (
                <label className="flex items-center gap-1.5 text-xs text-sub cursor-pointer">
                  <input type="checkbox" checked={showLevel} onChange={(e) => setShowLevel(e.target.checked)} />层级展示
                </label>
              )}
              {!dim.isChargeItem && !dim.isBoolean && (
                <Button variant="primary" size="sm" onClick={() => openAdd(undefined)}><Plus size={14} />新增{dim.isHierarchical && showLevel ? '根节点' : '枚举值'}</Button>
              )}
            </div>
          </div>
          <div className="p-5">
            {dim.isChargeItem ? (
              <div className="text-sm text-sub">
                计费项为重维度，枚举即计费项清单。请前往
                <a href="/midend/charge-items" className="text-brand mx-1">计费项配置</a>管理。
              </div>
            ) : dim.isBoolean ? (
              <BooleanView values={dim.values} />
            ) : dim.isHierarchical && showLevel ? (
              dim.values.length ? (
                <TreeEditor nodes={dim.values} onAdd={openAdd} onEdit={openEdit} onDelete={del} />
              ) : <Empty onAdd={() => openAdd(undefined)} />
            ) : (
              <FlatList values={dim.isHierarchical ? flatten(dim.values) : dim.values} onEdit={openEdit} onDelete={del} />
            )}
          </div>
        </div>
      </div>

      {/* 新增/编辑弹窗 */}
      <Modal open={!!modal} title={modal?.mode === 'add' ? '新增枚举值' : '编辑枚举值'} onClose={() => setModal(null)}
        footer={<>
          <Button variant="default" onClick={() => setModal(null)}>取消</Button>
          <Button variant="primary" onClick={submit}>确定</Button>
        </>}>
        <label className="block mb-1.5 text-[13px] text-sub">枚举值名称 <span className="text-danger">*</span></label>
        <input className={inputCls} autoFocus value={modal?.label ?? ''}
          onChange={(e) => setModal((m) => m && { ...m, label: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="如 印尼" />

        <label className="block mb-1.5 mt-4 text-[13px] text-sub">value_id（全局唯一） <span className="text-danger">*</span></label>
        {modal?.mode === 'add' ? (
          <>
            <input className={`${inputCls} font-mono`} value={modal?.valueId ?? ''}
              onChange={(e) => setModal((m) => m && { ...m, valueId: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="如 rc_sea_id" />
            <p className="text-xs text-sub mt-1.5">已预填建议值，可改成业务可读的 id；提交后不可修改。</p>
          </>
        ) : (
          <input className={`${inputCls} font-mono bg-canvas text-sub`} value={modal?.valueId ?? ''} readOnly />
        )}
        {modal?.mode === 'add' && modal.parentId && <p className="text-xs text-sub mt-2">将作为子节点添加。</p>}
      </Modal>
    </div>
  )
}

const flatten = (vs: DimensionValue[]): DimensionValue[] =>
  vs.flatMap((v) => [v, ...(v.children ? flatten(v.children) : [])])

function BooleanView({ values }: { values: DimensionValue[] }) {
  return (
    <div>
      <p className="text-sm text-sub mb-3">该维度为布尔开关，值域固定，不可增删改。</p>
      <div className="flex gap-3">
        {values.map((v) => (
          <div key={v.valueId} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-line bg-canvas text-sm">
            <span className="text-ink">{v.label}</span>
            <span className="text-xs text-gray-400 font-mono">{v.valueId}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Empty({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="text-center py-12 text-sub text-sm">
      暂无枚举值　<button onClick={onAdd} className="text-brand">+ 新增</button>
    </div>
  )
}

function FlatList({ values, onEdit, onDelete }: {
  values: DimensionValue[]; onEdit: (v: DimensionValue) => void; onDelete: (v: DimensionValue) => void
}) {
  if (!values.length) return <p className="text-sm text-sub py-6 text-center">暂无枚举值</p>
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-sub"><tr>
        <th className="text-left font-medium pb-2">枚举值</th><th className="text-left font-medium pb-2">value_id（全局唯一）</th><th className="w-20"></th>
      </tr></thead>
      <tbody>
        {values.map((v) => (
          <tr key={v.valueId} className="border-t border-line">
            <td className="py-2.5">{v.label}</td>
            <td className="py-2.5 text-sub font-mono text-xs">{v.valueId}</td>
            <td className="py-2.5"><div className="flex gap-2 text-gray-400">
              <button className="hover:text-brand" onClick={() => onEdit(v)} title="编辑"><Pencil size={14} /></button>
              <button className="hover:text-danger" onClick={() => onDelete(v)} title="删除"><Trash2 size={14} /></button>
            </div></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TreeEditor({ nodes, onAdd, onEdit, onDelete }: {
  nodes: DimensionValue[]; onAdd: (parentId?: string) => void
  onEdit: (v: DimensionValue) => void; onDelete: (v: DimensionValue) => void
}) {
  return <div>{nodes.map((n) => <TreeNode key={n.valueId} node={n} depth={0} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete} />)}</div>
}
function TreeNode({ node, depth, onAdd, onEdit, onDelete }: {
  node: DimensionValue; depth: number; onAdd: (parentId?: string) => void
  onEdit: (v: DimensionValue) => void; onDelete: (v: DimensionValue) => void
}) {
  const [open, setOpen] = React.useState(true)
  const hasKids = !!node.children?.length
  return (
    <div>
      <div className="flex items-center gap-1.5 py-1.5 hover:bg-canvas rounded group" style={{ paddingLeft: depth * 20 }}>
        <GripVertical size={14} className="text-gray-300 cursor-grab" />
        {hasKids ? (
          <button onClick={() => setOpen(!open)} className="text-gray-400">{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</button>
        ) : <span className="w-3.5" />}
        <span className="text-sm text-ink">{node.label}</span>
        <span className="text-xs text-gray-400 font-mono">{node.valueId}</span>
        <div className="ml-auto flex gap-2 text-gray-400 opacity-0 group-hover:opacity-100 pr-2">
          <button className="hover:text-brand" onClick={() => onAdd(node.valueId)} title="新增子节点"><Plus size={13} /></button>
          <button className="hover:text-brand" onClick={() => onEdit(node)} title="编辑"><Pencil size={13} /></button>
          <button className="hover:text-danger" onClick={() => onDelete(node)} title="删除"><Trash2 size={13} /></button>
        </div>
      </div>
      {open && node.children?.map((c) => <TreeNode key={c.valueId} node={c} depth={depth + 1} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete} />)}
    </div>
  )
}
