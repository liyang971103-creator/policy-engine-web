import type { DownstreamRecord } from '@/types'

// ~30 条下游报价记录,含归并前的重复样例
const mk = (p: Partial<DownstreamRecord> & { id: string }): DownstreamRecord => ({
  code: p.id, chargeItemId: 'ci_base', chargeItemName: '基础返点', media: 'TikTok / 字节',
  advScopeType: 'all', advIdList: [], dimSummary: {}, isTiered: false, trEnabled: false,
  status: 'active', effectiveFrom: '2026-01-01', effectiveTo: '2026-06-30', ...p,
})

export const downstreamRecords: DownstreamRecord[] = [
  mk({ id: 'DR-1001', chargeItemId: 'ci_gmvmax', chargeItemName: 'GMVMAX消耗激励', isTiered: true, consumeCycle: 'month',
    dimSummary: { 客户类型: '核心代理', 行业: 'TTS' }, advScopeType: 'include', advIdList: Array.from({length:24},(_,i)=>`ADV${2000+i}`),
    tiers: [{ from: 0, to: 50000, value: 1 }, { from: 50000, to: 200000, value: 1.5 }, { from: 200000, value: 2 }], trEnabled: true }),
  mk({ id: 'DR-1002', chargeItemId: 'ci_iaa', chargeItemName: 'IAA游戏新开', value: 80,
    dimSummary: { 行业: 'IAA 游戏', 账号: '新户' }, trEnabled: true }),
  mk({ id: 'DR-1003', chargeItemId: 'ci_base', chargeItemName: '基础返点', value: 12,
    dimSummary: { 客户类型: '效果直客' }, advScopeType: 'exclude', advIdList: ['ADV9001', 'ADV9002'] }),
  mk({ id: 'DR-1004', chargeItemId: 'ci_yt_incentive', chargeItemName: 'YouTube消耗激励返货', media: 'YouTube', isTiered: true, consumeCycle: 'quarter',
    dimSummary: { 行业: '电商' }, tiers: [{ from: 0, to: 100000, value: 2 }, { from: 100000, value: 3 }], trEnabled: true }),
  mk({ id: 'DR-1005', chargeItemId: 'ci_open_fee', chargeItemName: '开户费/账户', value: 50, dimSummary: { 媒体: '字节海外' } }),
  mk({ id: 'DR-1006', chargeItemId: 'ci_old_service', chargeItemName: '老户服务费', value: 3, dimSummary: { 账号: '老户' } }),
  mk({ id: 'DR-1007', chargeItemId: 'ci_quality_new', chargeItemName: '优质新客返点', value: 8, dimSummary: { 账号: '新户' }, status: 'expired', effectiveTo: '2025-12-31' }),
  mk({ id: 'DR-1008', chargeItemId: 'ci_newshop', chargeItemName: '新店铺激励/shop', isTiered: true, consumeCycle: 'month',
    dimSummary: { 行业: 'TTS' }, tiers: [{ from: 0, to: 10, value: 30 }, { from: 10, value: 50 }] }),
  // 归并样例: 同业务类型重复 (原2行 → 1条, 多业务类型)
  mk({ id: 'DR-1009', chargeItemId: 'ci_base', chargeItemName: '基础返点', value: 10, dimSummary: { 业务: '数字营销' } }),
  mk({ id: 'DR-1010', chargeItemId: 'ci_base', chargeItemName: '基础返点', value: 10, dimSummary: { 业务: '营销云 SaaS' } }),
]

// 补足到 ~30 条
for (let i = 11; i <= 30; i++) {
  const tiered = i % 4 === 0
  downstreamRecords.push(mk({
    id: `DR-10${i}`,
    chargeItemId: tiered ? 'ci_sme_growth' : 'ci_base',
    chargeItemName: tiered ? '中小客成长专项' : '基础返点',
    media: i % 2 ? 'Facebook' : 'TikTok / 字节',
    value: tiered ? undefined : 8 + (i % 6),
    isTiered: tiered,
    consumeCycle: tiered ? 'month' : undefined,
    tiers: tiered ? [{ from: 0, to: 30000, value: 1 }, { from: 30000, value: 2 }] : undefined,
    dimSummary: { 客户类型: i % 3 ? '普通代理' : '品牌直客' },
    status: i % 7 === 0 ? 'expired' : 'active',
    trEnabled: i % 3 === 0,
  }))
}
