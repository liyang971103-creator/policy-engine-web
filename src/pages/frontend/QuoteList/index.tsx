import { useNavigate } from 'react-router-dom'
import { Button, PageHeader, Tag } from '@/components'
import { api } from '@/services'
import type { QuoteStatus } from '@/types'
import { Plus } from 'lucide-react'

const statusMap: Record<QuoteStatus, { label: string; color: any }> = {
  rejected: { label: '驳回', color: 'red' },
  draft: { label: '草稿', color: 'gray' },
  reviewing: { label: '审批中', color: 'orange' },
  approved: { label: '审批通过待派单', color: 'blue' },
  dispatched: { label: '已派单', color: 'green' },
}

export default function QuoteList() {
  const nav = useNavigate()
  const quotes = api.getQuotes()
  return (
    <div>
      <PageHeader title="报价单列表" desc="管理大媒体 / VASC 报价单全流程"
        extra={<Button variant="primary" onClick={() => nav('/quotes/create')}><Plus size={16} />新建报价单</Button>} />
      <div className="bg-white rounded-card border border-line overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-canvas text-sub text-xs">
            <tr>
              {['编号', '报价单名称', '客户', '创建者', '流程状态', '活跃', '操作'].map((h) =>
                <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id} className="border-t border-line hover:bg-canvas">
                <td className="px-4 py-3 text-brand font-medium">{q.code}</td>
                <td className="px-4 py-3 text-ink">{q.name}</td>
                <td className="px-4 py-3">{q.customer}</td>
                <td className="px-4 py-3 text-sub">{q.creator}</td>
                <td className="px-4 py-3"><Tag color={statusMap[q.status].color}>{statusMap[q.status].label}</Tag></td>
                <td className="px-4 py-3">{q.active ? <span className="text-success">●</span> : <span className="text-gray-300">●</span>}</td>
                <td className="px-4 py-3"><button className="text-brand hover:underline">查看</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
