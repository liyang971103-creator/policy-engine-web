import React from 'react'
import { Button, Tag, useToast, Modal, Field, inputCls } from '@/components'
import { useStore, genId } from '@/store'
import type { AdvScopeType, DownstreamRecord } from '@/types'
import { Merge, ChevronDown, ChevronRight, Ban, Eye, Copy, Pencil } from 'lucide-react'
import DetailDrawer from './DetailDrawer'

const scopeText = (t: AdvScopeType, list: string[]) => {
  if (t === 'all') return '全体'
  if (t === 'include') return `指定 ${list.length} 个`
  if (t === 'exclude') return `排除 ${list.length} 个`
  return '单一'
}

const periodLabel: Record<string, string> = {
  daily: '按日', monthly: '按月', quarterly: '按季', yearly: '按年', total: '历史总消耗',
}

// 服务费率/返点比例/返点金额 — 三列同源,按该记录计费项的 valueType 决定落在哪一列,其余两列显示"—"
// 阶梯计费项(多档)在对应列以逗号分隔展示各档位的值,而非笼统的"N档"
const chargeValueCell = (r: DownstreamRecord, items: { id: string; valueType: string }[], valueType: string) => {
  const item = items.find((i) => i.id === r.chargeItemId)
  if (!item || item.valueType !== valueType) return '—'
  if (r.isTiered) return r.tiers?.length ? r.tiers.map((t) => t.value).join(',') : '—'
  return r.value ?? '—'
}

const statusTag = (s: DownstreamRecord['status']) => {
  if (s === 'draft') return <Tag color="gray">草稿</Tag>
  if (s === 'active') return <Tag color="green">生效</Tag>
  return <Tag color="red">失效</Tag>
}

function EditModal({ record, onClose }: { record: DownstreamRecord; onClose: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const [value, setValue] = React.useState(String(record.value ?? ''))
  const [internalSubsidy, setInternalSubsidy] = React.useState(String(record.internalSubsidy ?? ''))
  const [effFrom, setEffFrom] = React.useState(record.effectiveFrom)
  const [effTo, setEffTo] = React.useState(record.effectiveTo)
  const [status, setStatus] = React.useState(record.status)

  const save = () => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const updated: DownstreamRecord = {
      ...record,
      value: record.isTiered ? record.value : Number(value),
      internalSubsidy: record.trEnabled && internalSubsidy.trim() ? Number(internalSubsidy) : undefined,
      effectiveFrom: effFrom, effectiveTo: effTo, status,
      changeHistory: [...(record.changeHistory ?? []), { date: now, author: '当前用户', summary: '列表页编辑保存' }],
    }
    dispatch({ t: 'record/update', record: updated })
    toast('已保存修改')
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={`编辑 ${record.code}`} footer={<>
      <Button variant="default" onClick={onClose}>取消</Button>
      <Button variant="primary" onClick={save}>保存</Button>
    </>}>
      <div className="grid grid-cols-12 gap-4">
        {!record.isTiered && (
          <Field label="值" span={6}><input className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} /></Field>
        )}
        {record.trEnabled && (
          <Field label="公司补贴比例-内部" span={6}><input className={inputCls} value={internalSubsidy} onChange={(e) => setInternalSubsidy(e.target.value)} /></Field>
        )}
        <Field label="生效起" span={6}><input type="date" className={inputCls} value={effFrom} onChange={(e) => setEffFrom(e.target.value)} /></Field>
        <Field label="生效止" span={6}><input type="date" className={inputCls} value={effTo} onChange={(e) => setEffTo(e.target.value)} /></Field>
        <Field label="状态" span={6}>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as DownstreamRecord['status'])}>
            <option value="draft">草稿</option><option value="active">生效</option><option value="expired">失效</option>
          </select>
        </Field>
      </div>
    </Modal>
  )
}

export default function PoolList() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const records = state.records
  const [statusFilter, setStatusFilter] = React.useState<'active' | 'all' | 'draft'>('active')
  const [mediaFilter, setMediaFilter] = React.useState('')
  const [expiredOpen, setExpiredOpen] = React.useState(false)
  const [sel, setSel] = React.useState<Set<string>>(new Set())
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [editId, setEditId] = React.useState<string | null>(null)

  const active = records.filter((r) => r.status === 'active')
  const expired = records.filter((r) => r.status === 'expired')
  const draft = records.filter((r) => r.status === 'draft')
  const base = statusFilter === 'all' ? records : statusFilter === 'draft' ? draft : active
  const filtered = base.filter((r) => !mediaFilter || r.media.includes(mediaFilter))
  const detailRecord = records.find((r) => r.id === detailId) ?? null
  const editRecord = records.find((r) => r.id === editId) ?? null

  const duplicate = (r: DownstreamRecord) => {
    const copy: DownstreamRecord = {
      ...r, id: genId('DR'), code: 'DR-' + Math.floor(2000 + Math.random() * 8000), status: 'draft',
      changeHistory: [{ date: new Date().toISOString().slice(0, 16).replace('T', ' '), author: '当前用户', summary: `由 ${r.code} 复制创建` }],
    }
    dispatch({ t: 'record/add', record: copy })
    toast(`已复制为草稿 ${copy.code}`)
  }

  const toggleSel = (id: string) => setSel((s) => {
    const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n
  })
  const allChecked = filtered.length > 0 && filtered.every((r) => sel.has(r.id))
  const toggleAll = () => setSel(allChecked ? new Set() : new Set(filtered.map((r) => r.id)))

  const batchExpire = () => {
    if (!sel.size) { toast('请先勾选记录'); return }
    sel.forEach((id) => dispatch({ t: 'record/expire', id }))
    toast(`已失效 ${sel.size} 条`); setSel(new Set())
  }
  return (
    <div className="space-y-4">
      {/* 可合并提示 */}
      <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-card px-4 py-3">
        <div className="text-sm text-orange-800">检测到 <b>2006</b> 份业务类型重复 + <b>128</b> 组多广告主可归并</div>
        <Button variant="primary" size="sm" onClick={() => toast('已触发一键合并（演示）')}><Merge size={14} />一键合并</Button>
      </div>

      {/* 统计卡 */}
      <div className="grid grid-cols-3 gap-4">
        {[['有效记录', `${active.length} 条`], ['压缩率', '69%'], ['参与 TR', `${records.filter((r) => r.trEnabled).length} / ${records.length}`]].map(([l, v]) => (
          <div key={l} className="bg-white rounded-card border border-line p-4">
            <div className="text-xs text-sub">{l}</div>
            <div className="text-2xl font-semibold text-ink mt-1">{v}</div>
          </div>
        ))}
      </div>

      {/* 筛选 + 批量 */}
      <div className="bg-white rounded-card border border-line p-3 flex items-center gap-3 flex-wrap">
        <select className="h-8 px-2 text-sm border border-line rounded" value={mediaFilter} onChange={(e) => setMediaFilter(e.target.value)}>
          <option value="">全部媒体</option><option>Facebook</option><option>字节</option><option>YouTube</option>
        </select>
        <select className="h-8 px-2 text-sm border border-line rounded" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
          <option value="active">仅生效</option><option value="draft">仅草稿（{draft.length}）</option><option value="all">全部状态</option>
        </select>
        <div className="flex gap-1.5 ml-auto">
          <Button variant="default" size="sm" onClick={batchExpire}><Ban size={13} />批量失效</Button>
          <Button variant="default" size="sm" onClick={() => toast('已导出（演示）')}>导出</Button>
        </div>
      </div>
      {sel.size > 0 && <div className="text-xs text-sub -mt-2">已选 {sel.size} 条</div>}

      {/* 表格 */}
      <div className="bg-white rounded-card border border-line overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-xs text-sub">
            <tr>
              <th className="px-3 py-2.5 w-8"><input type="checkbox" checked={allChecked} onChange={toggleAll} /></th>
              {['编号', '业务类型', '计费项', '媒体平台', '政策开始时间', '政策结束时间', '是否海外户', '广告类型', '产品行业', '客户类型',
                '返点国家区域划分', '开户地区', '消耗周期', '服务费率', '返点比例', '返点金额', '公司补贴比例', '报价对象', '创建时间', '是否TR计算', '操作'].map((h) =>
                <th key={h} className="text-left px-3 py-2.5 font-medium whitespace-nowrap">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className={`border-t border-line hover:bg-canvas ${r.status === 'expired' ? 'opacity-50' : ''}`}>
                <td className="px-3 py-2.5"><input type="checkbox" checked={sel.has(r.id)} onChange={() => toggleSel(r.id)} /></td>
                <td className="px-3 py-2.5 text-brand whitespace-nowrap">{r.code} {statusTag(r.status)}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.businessType.join(', ')}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.chargeItemName}{r.isTiered && <Tag color="orange">阶梯</Tag>}</td>
                <td className="px-3 py-2.5 text-sub whitespace-nowrap">{r.media}</td>
                <td className="px-3 py-2.5 text-xs text-sub whitespace-nowrap">{r.effectiveFrom}</td>
                <td className="px-3 py-2.5 text-xs text-sub whitespace-nowrap">{r.effectiveTo}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.isOverseas === true ? '是' : r.isOverseas === false ? '否' : '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.adType ?? '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.industry ?? '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.customerType ?? '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.rebateRegion ?? '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.openRegion ?? '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.isTiered ? (r.consumeCycle ? periodLabel[r.consumeCycle] ?? r.consumeCycle : '—') : '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{chargeValueCell(r, state.chargeItems, 'service_rate')}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{chargeValueCell(r, state.chargeItems, 'rebate_pct')}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{chargeValueCell(r, state.chargeItems, 'rebate_amt')}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.internalSubsidy ?? '—'}</td>
                <td className="px-3 py-2.5 whitespace-nowrap"><Tag color={r.advScopeType === 'all' ? 'gray' : 'blue'}>{scopeText(r.advScopeType, r.advIdList)}</Tag></td>
                <td className="px-3 py-2.5 text-xs text-sub whitespace-nowrap">{r.createdAt}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{r.trEnabled ? <Tag color="green">是</Tag> : '否'}</td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-2 text-gray-400">
                    <button className="hover:text-brand" title="详情/变更历史" onClick={() => setDetailId(r.id)}><Eye size={14} /></button>
                    <button className="hover:text-brand" title="编辑" onClick={() => setEditId(r.id)}><Pencil size={14} /></button>
                    <button className="hover:text-brand" title="复制为草稿" onClick={() => duplicate(r)}><Copy size={14} /></button>
                    {r.status === 'active' && (
                      <button className="hover:text-orange-500" title="失效" onClick={() => { dispatch({ t: 'record/expire', id: r.id }); toast('已失效') }}><Ban size={14} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={21} className="text-center py-10 text-sub text-sm">暂无记录</td></tr>}
          </tbody>
        </table>
        {/* 失效记录默认折叠灰显 */}
        {statusFilter === 'active' && expired.length > 0 && (
          <div className="border-t border-line">
            <button onClick={() => setExpiredOpen(!expiredOpen)} className="w-full flex items-center gap-1.5 px-3 py-2.5 text-xs text-sub hover:bg-canvas">
              {expiredOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}失效记录（{expired.length}）默认折叠
            </button>
            {expiredOpen && (
              <table className="w-full text-sm opacity-50">
                <tbody>
                  {expired.map((r) => (
                    <tr key={r.id} className="border-t border-line">
                      <td className="px-3 py-2.5 text-brand w-24">{r.code}</td>
                      <td className="px-3 py-2.5">{r.chargeItemName}</td>
                      <td className="px-3 py-2.5 text-sub">{r.media}</td>
                      <td className="px-3 py-2.5 text-xs text-sub">{r.effectiveFrom}~{r.effectiveTo} · 已失效</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
      <DetailDrawer record={detailRecord} onClose={() => setDetailId(null)} />
      {editRecord && <EditModal record={editRecord} onClose={() => setEditId(null)} />}
    </div>
  )
}
