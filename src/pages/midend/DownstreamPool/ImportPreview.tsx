import { Card, Button, Tag } from '@/components'
import { AlertCircle, AlertTriangle, Info, Merge } from 'lucide-react'

const issues = {
  hard: [{ row: 47, msg: '计费项编号 CI-999 不存在' }],
  soft: [{ row: 88, msg: '生效期与现有记录 DR-1003 重叠，将覆盖' }],
  info: [{ row: 12, msg: '广告主 ADV3001 为新 ID，将自动建档' }],
}
const merges = [
  { from: '原 24 行', to: '1 条', detail: '广告主范围 = [24 个]' },
  { from: '原 2 行', to: '1 条', detail: '业务类型 = [数字营销, 营销云 SaaS]' },
  { from: '原 8 行', to: '1 条', detail: '阶梯档位合并 = [3 档]' },
]
const diff = [
  { type: '新增', code: 'DR-2001', detail: 'GMVMAX消耗激励 · 字节海外', color: 'green' as const },
  { type: '改值', code: 'DR-1003', detail: '基础返点 12% → 13%', color: 'orange' as const },
  { type: '失效', code: 'DR-1007', detail: '优质新客返点 · 到期', color: 'red' as const },
]

export default function ImportPreview() {
  const hasHardError = issues.hard.length > 0
  return (
    <div className="space-y-4">
      {/* 统计卡 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-card border border-line p-4">
          <div className="text-xs text-sub">解析行数</div>
          <div className="text-2xl font-semibold text-ink mt-1">1,290 行</div>
        </div>
        <div className="bg-green-50 rounded-card border border-green-200 p-4">
          <div className="text-xs text-success">归并后记录</div>
          <div className="text-2xl font-semibold text-success mt-1">1,106 条</div>
        </div>
      </div>

      {/* 三档校验 */}
      <Card title="校验结果">
        <div className="space-y-2">
          {issues.hard.map((i) => (
            <div key={i.row} className="flex items-center gap-2 bg-red-50 border border-red-200 rounded px-3 py-2 text-sm text-danger">
              <AlertCircle size={15} /><b>硬错误</b> 第 {i.row} 行：{i.msg}（阻断）
            </div>
          ))}
          {issues.soft.map((i) => (
            <div key={i.row} className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded px-3 py-2 text-sm text-orange-700">
              <AlertTriangle size={15} /><b>软警告</b> 第 {i.row} 行：{i.msg}
            </div>
          ))}
          {issues.info.map((i) => (
            <div key={i.row} className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded px-3 py-2 text-sm text-brand">
              <Info size={15} /><b>信息</b> 第 {i.row} 行：{i.msg}
            </div>
          ))}
        </div>
      </Card>

      {/* 归并明细区 */}
      <Card title={<span className="flex items-center gap-1.5"><Merge size={15} className="text-success" />归并明细</span>}>
        <div className="space-y-2">
          {merges.map((m, i) => (
            <div key={i} className="flex items-center gap-3 bg-green-50/60 border border-green-100 rounded px-3 py-2 text-sm">
              <span className="text-sub">{m.from}</span><span className="text-success">→</span>
              <span className="text-success font-medium">{m.to}</span>
              <span className="text-xs text-sub ml-auto">{m.detail}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* diff 差异表 */}
      <Card title="差异表（diff）">
        <table className="w-full text-sm">
          <thead className="text-xs text-sub"><tr>
            <th className="text-left font-medium pb-2">类型</th><th className="text-left font-medium pb-2">编号</th><th className="text-left font-medium pb-2">详情</th>
          </tr></thead>
          <tbody>
            {diff.map((d) => (
              <tr key={d.code} className="border-t border-line">
                <td className="py-2.5"><Tag color={d.color}>{d.type}</Tag></td>
                <td className="py-2.5 text-brand">{d.code}</td>
                <td className="py-2.5 text-ink">{d.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* 底部 */}
      <div className="flex items-center justify-between bg-white rounded-card border border-line px-4 py-3">
        <span className="text-xs text-sub flex items-center gap-1"><Info size={13} />归并结果可见、可否决；硬错误存在时不可确认。</span>
        <div className="flex gap-2">
          <Button variant="default">取消</Button>
          <Button variant="primary" disabled={hasHardError}>{hasHardError ? '存在硬错误，不可确认' : '确认导入'}</Button>
        </div>
      </div>
    </div>
  )
}
