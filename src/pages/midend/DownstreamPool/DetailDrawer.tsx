import React from 'react'
import { Modal, Tag, Button } from '@/components'
import type { DownstreamRecord } from '@/types'

const scopeText = (r: DownstreamRecord) => {
  if (r.advScopeType === 'all') return '全体广告主'
  if (r.advScopeType === 'include') return `指定 ${r.advIdList.length} 个：${r.advIdList.join('、')}`
  if (r.advScopeType === 'exclude') return `排除 ${r.advIdList.length} 个：${r.advIdList.join('、')}`
  return `单一：${r.advIdList[0] ?? '—'}`
}

const periodLabel: Record<string, string> = {
  daily: '按日', monthly: '按月', quarterly: '按季', yearly: '按年', total: '历史总消耗',
  // 兼容历史脏数据
  month: '按月', quarter: '按季',
}

const statusTag = (s: DownstreamRecord['status']) => {
  if (s === 'draft') return <Tag color="gray">草稿</Tag>
  if (s === 'active') return <Tag color="green">生效</Tag>
  return <Tag color="red">失效</Tag>
}

// 详情抽屉 — 章节结构(基础信息/计费项信息/广告主范围/匹配维度/报价值/阶梯/TR说明/变更历史)为团队推断的展示结构,
// 共识文档未逐字规定字段顺序与分组,仅依据 §7.9 列表页要求(次级维度折叠抽屉/查看TR匹配/变更历史)推断得出。
export default function DetailDrawer({ record, onClose }: { record: DownstreamRecord | null; onClose: () => void }) {
  const [tab, setTab] = React.useState<'detail' | 'history'>('detail')
  React.useEffect(() => { setTab('detail') }, [record?.id])
  if (!record) return null
  const r = record
  return (
    <Modal open onClose={onClose} width="max-w-2xl" title={<span className="flex items-center gap-2">{r.code} {statusTag(r.status)}</span>}>
      <div className="flex gap-1 border-b border-line mb-4 -mt-1">
        {(['detail', 'history'] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px ${tab === k ? 'border-brand text-brand' : 'border-transparent text-sub'}`}>
            {k === 'detail' ? '详情' : '变更历史'}
          </button>
        ))}
      </div>

      {tab === 'detail' && (
        <div className="space-y-4 text-sm">
          <section>
            <div className="text-xs font-semibold text-sub mb-1.5">基础信息</div>
            <div className="grid grid-cols-2 gap-2 bg-canvas rounded p-3">
              <div><span className="text-sub">编号：</span>{r.code}</div>
              <div><span className="text-sub">状态：</span>{statusTag(r.status)}</div>
              <div><span className="text-sub">业务类型：</span>{r.businessType.join('、')}</div>
              <div><span className="text-sub">媒体平台：</span>{r.media}</div>
              <div><span className="text-sub">政策开始时间：</span>{r.effectiveFrom}</div>
              <div><span className="text-sub">政策结束时间：</span>{r.effectiveTo}</div>
              <div><span className="text-sub">创建时间：</span>{r.createdAt}</div>
              {r.sourceFile && <div className="col-span-2"><span className="text-sub">来源文件：</span>{r.sourceFile}（批次 {r.importBatch}）</div>}
            </div>
          </section>

          <section>
            <div className="text-xs font-semibold text-sub mb-1.5">计费项信息（重维度，由计费项池管理）</div>
            <div className="bg-canvas rounded p-3">{r.chargeItemName}（{r.chargeItemId}）{r.isTiered && <Tag color="orange">阶梯计费项</Tag>}</div>
          </section>

          <section>
            <div className="text-xs font-semibold text-sub mb-1.5">报价对象 / 广告主范围（独立过滤层 · 不进偏序）</div>
            <div className="bg-brand-light/40 border border-brand/20 rounded p-3 text-ink">{scopeText(r)}</div>
          </section>

          <section>
            <div className="text-xs font-semibold text-sub mb-1.5">匹配维度（系统维度 · 参与判重/TR偏序）</div>
            <div className="bg-canvas rounded p-3">
              <div className="flex flex-wrap gap-1.5">
                <Tag color="blue">是否海外户：{r.isOverseas === true ? '是' : r.isOverseas === false ? '否' : '不限制'}</Tag>
                <Tag color="blue">广告类型：{r.adType ?? '不限制'}</Tag>
                <Tag color="blue">产品行业：{r.industry ?? '不限制'}</Tag>
                <Tag color="blue">客户类型：{r.customerType ?? '不限制'}</Tag>
                <Tag color="blue">返点国家区域划分：{r.rebateRegion ?? '不限制'}</Tag>
                <Tag color="blue">开户地区：{r.openRegion ?? '不限制'}</Tag>
                {Object.entries(r.dimSummary).map(([k, v]) => <Tag key={k} color="gray">{k}：{v}</Tag>)}
              </div>
            </div>
          </section>

          <section>
            <div className="text-xs font-semibold text-sub mb-1.5">报价值{r.isTiered ? ' / 阶梯' : ''}</div>
            <div className="bg-canvas rounded p-3">
              {!r.isTiered ? (
                <span>{r.value}</span>
              ) : (
                <div>
                  <div className="text-xs text-sub mb-1">消耗周期：{r.consumeCycle ? periodLabel[r.consumeCycle] ?? r.consumeCycle : '—'}</div>
                  <table className="w-full text-xs">
                    <thead className="text-sub"><tr><th className="text-left pb-1">起</th><th className="text-left pb-1">止</th><th className="text-left pb-1">值</th></tr></thead>
                    <tbody>
                      {r.tiers?.map((t, i) => (
                        <tr key={i} className="border-t border-line/60"><td className="py-1">{t.from}</td><td className="py-1">{t.to ?? '∞'}</td><td className="py-1">{t.value}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section>
            <div className="text-xs font-semibold text-sub mb-1.5">TR 说明</div>
            <div className="bg-canvas rounded p-3">
              {r.trEnabled ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2"><Tag color="green">参与 TR</Tag><span className="text-xs text-sub">TR = 下游值 + 公司补贴比例(内部) − 上游值</span></div>
                  <div>公司补贴比例(内部)：{r.internalSubsidy ?? '—'}</div>
                </div>
              ) : <span className="text-sub">本记录不参与 TR 计算</span>}
            </div>
          </section>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-2">
          {r.changeHistory?.length ? r.changeHistory.map((h, i) => (
            <div key={i} className="border border-line rounded px-3 py-2 text-sm">
              <div className="flex items-center justify-between"><span className="text-ink font-medium">{h.summary}</span><span className="text-xs text-sub">{h.date}</span></div>
              <div className="text-xs text-sub mt-0.5">操作人：{h.author}</div>
            </div>
          )) : <div className="text-sm text-sub py-6 text-center">暂无变更历史</div>}
        </div>
      )}

      <div className="flex justify-end mt-4">
        <Button variant="default" onClick={onClose}>关闭</Button>
      </div>
    </Modal>
  )
}
