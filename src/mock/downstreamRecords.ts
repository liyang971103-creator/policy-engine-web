import type { DownstreamRecord } from '@/types'

// ~30 条下游报价记录,含归并前的重复样例
// 业务类型按用户要求支持多值(单条记录可同时归属多个业务类型),显式覆盖 营销云SaaS / 数字营销 等
const mk = (p: Partial<DownstreamRecord> & { id: string }): DownstreamRecord => ({
  code: p.id, businessType: ['数字营销'], chargeItemId: 'ci_base', chargeItemName: '基础返点', media: 'TikTok / 字节',
  advScopeType: 'all', advIdList: [], dimSummary: {}, isTiered: false, trEnabled: false,
  customerType: '效果直客', isOverseas: false,
  status: 'active', effectiveFrom: '2026-01-01', effectiveTo: '2026-06-30', createdAt: '2026-01-05 09:30', ...p,
})

export const downstreamRecords: DownstreamRecord[] = [
  mk({ id: 'DR-1001', businessType: ['营销云SaaS', '数字营销'], chargeItemId: 'ci_gmvmax', chargeItemName: 'GMVMAX消耗激励', isTiered: true, consumeCycle: 'monthly',
    customerType: '核心代理', industry: 'TTS', isOverseas: false,
    advScopeType: 'include', advIdList: Array.from({length:24},(_,i)=>`ADV${2000+i}`),
    tiers: [{ from: 0, to: 50000, value: 1 }, { from: 50000, to: 200000, value: 1.5 }, { from: 200000, value: 2 }], trEnabled: true, internalSubsidy: 0.5,
    createdAt: '2026-01-08 14:12' }),
  mk({ id: 'DR-1002', businessType: ['数字营销'], chargeItemId: 'ci_iaa', chargeItemName: 'IAA游戏新开', value: 80,
    industry: 'IAA 游戏', adType: '效果广告', trEnabled: true, internalSubsidy: 2, createdAt: '2026-01-10 10:05' }),
  mk({ id: 'DR-1003', businessType: ['电商代运营'], chargeItemId: 'ci_base', chargeItemName: '基础返点', value: 12,
    customerType: '效果直客', advScopeType: 'exclude', advIdList: ['ADV9001', 'ADV9002'], createdAt: '2026-01-12 16:40' }),
  mk({ id: 'DR-1004', businessType: ['数字营销', '电商代运营'], chargeItemId: 'ci_yt_incentive', chargeItemName: 'YouTube消耗激励返货', media: 'YouTube', isTiered: true, consumeCycle: 'quarterly',
    industry: '电商', isOverseas: true, rebateRegion: '欧美', tiers: [{ from: 0, to: 100000, value: 2 }, { from: 100000, value: 3 }], trEnabled: true, internalSubsidy: 1,
    createdAt: '2026-01-15 11:20' }),
  mk({ id: 'DR-1005', businessType: ['营销云SaaS'], chargeItemId: 'ci_open_fee', chargeItemName: '开户费/账户', value: 50, media: '字节海外', isOverseas: true, openRegion: '东南亚', createdAt: '2026-01-18 09:50' }),
  mk({ id: 'DR-1006', businessType: ['内容创作工具'], chargeItemId: 'ci_old_service', chargeItemName: '老户服务费', value: 3, customerType: '普通代理', createdAt: '2026-01-20 13:33' }),
  mk({ id: 'DR-1007', businessType: ['数字营销'], chargeItemId: 'ci_quality_new', chargeItemName: '优质新客返点', value: 8, status: 'expired', effectiveTo: '2025-12-31', createdAt: '2025-12-01 09:00' }),
  mk({ id: 'DR-1008', businessType: ['营销云SaaS', '内容创作工具'], chargeItemId: 'ci_newshop', chargeItemName: '新店铺激励/shop', isTiered: true, consumeCycle: 'quarterly',
    industry: 'TTS', tiers: [{ from: 0, to: 10, value: 30 }, { from: 10, value: 50 }], createdAt: '2026-02-02 15:10' }),
  // 归并样例: 同业务类型重复 (原2行 → 1条, 多业务类型) — 显式覆盖营销云SaaS/数字营销
  mk({ id: 'DR-1009', businessType: ['数字营销'], chargeItemId: 'ci_base', chargeItemName: '基础返点', value: 10, createdAt: '2026-02-05 10:00' }),
  mk({ id: 'DR-1010', businessType: ['营销云SaaS'], chargeItemId: 'ci_base', chargeItemName: '基础返点', value: 10, createdAt: '2026-02-05 10:02' }),
  // 草稿样例: 暂存待校验 (§7.1 先暂存,校验通过再入库)
  mk({ id: 'DR-1011', businessType: ['电商代运营'], chargeItemId: 'ci_quality_material', chargeItemName: '优质素材激励', value: 6,
    industry: '短剧', status: 'draft', sourceFile: '下游报价_批次0618.csv', importBatch: 'IMP-20260618-01', createdAt: '2026-06-18 08:45' }),
]

// 补足到 ~30 条
const businessCycle = [['营销云SaaS'], ['数字营销'], ['电商代运营'], ['内容创作工具'], ['数字营销', '营销云SaaS'], ['营销云SaaS', '内容创作工具']]
for (let i = 12; i <= 30; i++) {
  const tiered = i % 4 === 0
  downstreamRecords.push(mk({
    id: `DR-10${i}`,
    businessType: businessCycle[i % businessCycle.length],
    chargeItemId: tiered ? 'ci_sme_growth' : 'ci_base',
    chargeItemName: tiered ? '中小客成长专项' : '基础返点',
    media: i % 2 ? 'Facebook' : 'TikTok / 字节',
    value: tiered ? undefined : 8 + (i % 6),
    isTiered: tiered,
    consumeCycle: tiered ? 'monthly' : undefined,
    tiers: tiered ? [{ from: 0, to: 30000, value: 1 }, { from: 30000, value: 2 }, { from: 60000, value: 3 }] : undefined,
    customerType: i % 3 ? '普通代理' : '品牌直客',
    isOverseas: i % 5 === 0,
    rebateRegion: i % 5 === 0 ? '东南亚' : undefined,
    status: i % 7 === 0 ? 'expired' : 'active',
    trEnabled: i % 3 === 0,
    internalSubsidy: i % 3 === 0 ? 0.5 : undefined,
    createdAt: `2026-0${2 + (i % 4)}-${String(1 + (i % 27)).padStart(2, '0')} ${String(8 + (i % 10)).padStart(2, '0')}:00`,
  }))
}
