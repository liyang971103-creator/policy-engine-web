import React from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader, Button, Tag, useToast } from '@/components'
import { api } from '@/services'
import { genId } from '@/store'
import { Plus, Edit2 } from 'lucide-react'

export default function VersionList() {
  const schemas = api.getVersionSchemas()
  const navigate = useNavigate()
  const toast = useToast()

  const handleCreate = () => {
    const newSchema = api.createVersionSchema(genId('ver'))
    toast('已创建新版本')
    navigate(`/midend/version-edit/${newSchema.versionId}`)
  }

  return (
    <div>
      <PageHeader title="版本管理" desc="表单设计器 — 设计 BD 填单时的表单结构"
        extra={<Button variant="primary" size="sm" onClick={handleCreate}><Plus size={14} />新建版本</Button>} />

      <div className="bg-white rounded-card border border-line">
        <table className="w-full text-sm">
          <thead className="text-xs text-sub border-b border-line">
            <tr>
              <th className="text-left font-medium px-4 py-3">版本名称</th>
              <th className="text-left font-medium px-4 py-3">业务类型</th>
              <th className="text-left font-medium px-4 py-3">媒体平台</th>
              <th className="text-left font-medium px-4 py-3">有效期</th>
              <th className="text-left font-medium px-4 py-3">修订号</th>
              <th className="text-left font-medium px-4 py-3">字段数</th>
              <th className="text-left font-medium px-4 py-3">计费项数</th>
              <th className="w-32 px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {schemas.map((s) => (
              <tr key={s.versionId} className="border-b border-line hover:bg-canvas">
                <td className="px-4 py-3 font-medium text-ink">{s.versionName}</td>
                <td className="px-4 py-3 text-sub">{s.business}</td>
                <td className="px-4 py-3 text-sub">{s.media || '—'}</td>
                <td className="px-4 py-3 text-sub text-xs">{s.effectiveFrom} ~ {s.effectiveTo}</td>
                <td className="px-4 py-3"><Tag color="blue">{s.revision}</Tag></td>
                <td className="px-4 py-3 text-sub">{s.fields.length}</td>
                <td className="px-4 py-3 text-sub">{s.chargeItemIds?.length || 0}</td>
                <td className="px-4 py-3">
                  <a href={`/midend/version-edit/${s.versionId}`} className="flex items-center gap-1 text-brand hover:underline text-sm">
                    <Edit2 size={13} />编辑
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
