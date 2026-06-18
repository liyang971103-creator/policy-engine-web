import React from 'react'
import { Button, Tag, useToast } from '@/components'
import { useStore } from '@/store'
import type { AdvScopeType } from '@/types'
import { Merge, ChevronDown, ChevronRight, Trash2, Ban } from 'lucide-react'

const scopeText = (t: AdvScopeType, list: string[]) => {
  if (t === 'all') return '全体'
  if (t === 'include') return `指定 ${list.length} 个`
  if (t === 'exclude') return `排除 ${list.length} 个`
  return '单一'
}

export default function PoolList() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const records = state.records
  const [showExpired, setShowExpired] = React.useState(false)
  const [mediaFilter, setMediaFilter] = React.useState('')
  const [expiredOpen, setExpiredOpen] = React.useState(false)
  const [sel, setSel] = React.useState<Set<string>>(new Set())

  const active = records.filter((r) => r.status === 'active')
  const expired = records.filter((r) => r.status === 'expired')
  const filtered = (showExpired ? records : active).filter((r) => !mediaFilter || r.media.includes(mediaFilter))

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
  const batchDelete = () => {
    if (!sel.size) { toast('请先勾选记录'); return }
    if (window.confirm(`确认删除选中的 ${sel.size} 条记录？`)) {
      sel.forEach((id) => dispatch({ t: 'record/delete', id }))
      toast(`已删除 ${sel.size} 条`); setSel(new Set())
    }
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
        <label className="flex items-center gap-1.5 text-xs text-sub ml-auto cursor-pointer">
          <input type="checkbox" checked={showExpired} onChange={(e) => setShowExpired(e.target.checked)} />显示失效
        </label>
        <div className="flex gap-1.5">
          <Button variant="default" size="sm" onClick={batchExpire}><Ban size={13} />批量失效</Button>
          <Button variant="danger" size="sm" onClick={batchDelete}><Trash2 size={13} />批量删除</Button>
          <Button variant="default" size="sm" onClick={() => toast('已导出（演示）')}>导出</Button>
        </div>
      </div>
      {sel.size > 0 && <div className="text-xs text-sub -mt-2">已选 {sel.size} 条</div>}

      {/* 表格 */}
      <div className="bg-white rounded-card border border-line overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-xs text-sub">
            <tr>
              <th className="px-3 py-2.5 w-8"><input type="checkbox" checked={allChecked} onChange={toggleAll} /></th>
              {['编号', '计费项', '媒体', '报价对象摘要', '维度', '值', '生效期', 'TR', '操作'].map((h) =>
                <th key={h} className="text-left px-3 py-2.5 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className={`border-t border-line hover:bg-canvas ${r.status === 'expired' ? 'opacity-50' : ''}`}>
                <td className="px-3 py-2.5"><input type="checkbox" checked={sel.has(r.id)} onChange={() => toggleSel(r.id)} /></td>
                <td className="px-3 py-2.5 text-brand">{r.code}</td>
                <td className="px-3 py-2.5">{r.chargeItemName}{r.isTiered && <Tag color="orange">阶梯</Tag>}</td>
                <td className="px-3 py-2.5 text-sub">{r.media}</td>
                <td className="px-3 py-2.5"><Tag color={r.advScopeType === 'all' ? 'gray' : 'blue'}>{scopeText(r.advScopeType, r.advIdList)}</Tag></td>
                <td className="px-3 py-2.5 text-xs text-sub">{Object.entries(r.dimSummary).map(([k, v]) => `${k}:${v}`).join(' / ') || '—'}</td>
                <td className="px-3 py-2.5">{r.isTiered ? `${r.tiers?.length}档/${r.consumeCycle === 'month' ? '按月' : '按季'}` : r.value}</td>
                <td className="px-3 py-2.5 text-xs text-sub">{r.effectiveFrom}~{r.effectiveTo}</td>
                <td className="px-3 py-2.5">{r.trEnabled ? <Tag color="green">TR</Tag> : '—'}</td>
                <td className="px-3 py-2.5">
                  <div className="flex gap-2 text-gray-400">
                    {r.status === 'active' && (
                      <button className="hover:text-orange-500" title="失效" onClick={() => { dispatch({ t: 'record/expire', id: r.id }); toast('已失效') }}><Ban size={14} /></button>
                    )}
                    <button className="hover:text-danger" title="删除" onClick={() => { if (window.confirm(`删除 ${r.code}？`)) { dispatch({ t: 'record/delete', id: r.id }); toast('已删除') } }}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={10} className="text-center py-10 text-sub text-sm">暂无记录</td></tr>}
          </tbody>
        </table>
        {/* 失效记录默认折叠灰显 */}
        {!showExpired && expired.length > 0 && (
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
                      <td className="px-3 py-2.5"><button className="text-gray-400 hover:text-danger" onClick={() => { if (window.confirm(`删除 ${r.code}？`)) { dispatch({ t: 'record/delete', id: r.id }); toast('已删除') } }}><Trash2 size={13} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
