import type { ChargeItem } from '@/types'

// 取自《计费项分类清单_20260609》真实清单
export const chargeItems: ChargeItem[] = [
  // —— 返点金额($) ——
  { id: 'ci_gmvmax', code: 'CI-022', name: 'GMVMAX消耗激励', valueType: 'rebate_amt', isTiered: true, tierType: 'range',
    maxTiers: 10, defaultTierTemplate: [{ start: 0, end: 5000 }, { start: 5000, end: 20000 }, { start: 20000, end: null }],
    chargingMethods: ['cumulative', 'interval'], allowedPeriods: ['monthly', 'quarterly'], defaultSplitKeys: ['media', 'customerType'], trFormula: 'TR = 下游 + 内部补贴 − 上游' },
  { id: 'ci_iaa', code: 'CI-023', name: 'IAA游戏新开', valueType: 'rebate_amt', isTiered: false, trFormula: 'TR = 下游 + 内部补贴 − 上游' },
  { id: 'ci_app_nondrama', code: 'CI-024', name: '应用非短剧新开', valueType: 'rebate_amt', isTiered: false, trFormula: 'TR = 下游 + 内部补贴 − 上游' },
  { id: 'ci_open_fee', code: 'CI-030', name: '开户费/账户', valueType: 'rebate_amt', isTiered: false },
  { id: 'ci_grant_cash_amt', code: 'CI-031', name: '赠金套现金额', valueType: 'rebate_amt', isTiered: false },
  { id: 'ci_newshop', code: 'CI-015', name: '新店铺激励/shop', valueType: 'rebate_amt', isTiered: true, tierType: 'fixed',
    maxTiers: 3, tierNames: ['第一阶梯', '第二阶梯', '第三阶梯'], chargingMethods: ['cumulative'], allowedPeriods: ['quarterly'], defaultSplitKeys: ['media'] },
  // —— 返点比例(%) ——
  { id: 'ci_base', code: 'CI-001', name: '基础返点', valueType: 'rebate_pct', isTiered: false, defaultSplitKeys: ['media', 'customerType'] },
  { id: 'ci_quality_material', code: 'CI-025', name: '优质素材激励', valueType: 'rebate_pct', isTiered: false, defaultSplitKeys: ['media', 'adType'] },
  { id: 'ci_sme_growth', code: 'CI-026', name: '中小客成长专项', valueType: 'rebate_pct', isTiered: true, tierType: 'range',
    maxTiers: 5, defaultTierTemplate: [{ start: 0, end: 10000 }, { start: 10000, end: 50000 }, { start: 50000, end: null }],
    chargingMethods: ['cumulative', 'interval'], allowedPeriods: ['monthly', 'quarterly', 'yearly'], defaultSplitKeys: ['media', 'customerType'] },
  { id: 'ci_yt_incentive', code: 'CI-027', name: 'YouTube消耗激励返货', valueType: 'rebate_pct', isTiered: true, tierType: 'range',
    maxTiers: 8, defaultTierTemplate: [{ start: 0, end: 3000 }, { start: 3000, end: null }], chargingMethods: ['cumulative'],
    allowedPeriods: ['quarterly'], defaultSplitKeys: ['media', 'rebateCountry'], trFormula: 'TR = 下游 + 内部补贴 − 上游' },
  { id: 'ci_grant_cash_pct', code: 'CI-032', name: '赠金套现折扣比例', valueType: 'rebate_pct', isTiered: false },
  { id: 'ci_quality_new', code: 'CI-033', name: '优质新客返点', valueType: 'rebate_pct', isTiered: false },
  { id: 'ci_new_refund', code: 'CI-034', name: '新客返货', valueType: 'rebate_pct', isTiered: false },
  { id: 'ci_base_refund', code: 'CI-006', name: '基础返货', valueType: 'rebate_pct', isTiered: false },
  // —— 服务费率(%) ——
  { id: 'ci_old_service', code: 'CI-029', name: '老户服务费', valueType: 'service_rate', isTiered: false },
  // —— 阈值 / 上限 ——
  { id: 'ci_data_cap', code: 'CI-028', name: '数据回传达标返点上限', valueType: 'rebate_pct', isTiered: false },
]

export const chargeItemById = (id: string) => chargeItems.find((c) => c.id === id)

export const valueTypeLabel: Record<string, string> = {
  rebate_pct: '返点比例 %',
  rebate_amt: '返点金额 $',
  service_rate: '服务费率 %',
}
