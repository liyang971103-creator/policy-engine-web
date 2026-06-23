// service 层封装 mock 读取,便于将来换真实 API
import { dimensions } from '@/mock/dimensions'
import { chargeItems, chargeItemById } from '@/mock/chargeItems'
import { versionSchemas, schemaById, createVersionSchema } from '@/mock/versionSchemas'
import { downstreamRecords } from '@/mock/downstreamRecords'
import { policyTemplates } from '@/mock/policyTemplates'
import { quotes } from '@/mock/quotes'
import type { DownstreamRecord } from '@/types'

export const api = {
  getDimensions: () => dimensions,
  getDimension: (key: string) => dimensions.find((d) => d.key === key),
  getChargeItems: () => chargeItems,
  getChargeItem: chargeItemById,
  getVersionSchemas: () => versionSchemas,
  getSchema: schemaById,
  createVersionSchema,
  getDownstreamRecords: () => downstreamRecords,
  getPolicyTemplates: () => policyTemplates,
  getQuotes: () => quotes,
}

// —— "引擎" mock: 提交时触发,非边填边查 ——
export const engine = {
  // 判重: 返回相似行数 (mock)
  checkDuplicate: (records: DownstreamRecord[]) => {
    const groups = new Map<string, number>()
    records.forEach((r) => {
      const key = `${r.chargeItemId}|${JSON.stringify(r.dimSummary)}`
      groups.set(key, (groups.get(key) || 0) + 1)
    })
    return [...groups.values()].filter((n) => n > 1).length
  },
  // TR 预估 (提交审批后才算). 公式 = 下游 + 内部补贴 − 上游
  estimateTR: (downstream: number, internalSubsidy: number, upstream: number) =>
    downstream + internalSubsidy - upstream,
}
