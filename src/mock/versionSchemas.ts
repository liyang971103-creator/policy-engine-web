import type { PolicySchema } from '@/types'

// 三个版本的政策表单 schema —— schema 驱动渲染的关键 mock
// 字段集 / 顺序 / 分组 / 列宽 / 控件 / 联动 各不相同

const custTypeOptions = [
  { value: 'ct_direct_brand', label: '品牌直客' },
  { value: 'ct_direct_perf', label: '效果直客' },
  { value: 'ct_agency_core', label: '核心代理' },
  { value: 'ct_agency_normal', label: '普通代理' },
]
const overseasOptions = [{ value: 'true', label: '是' }, { value: 'false', label: '否' }]
const quoteModeOptions = [
  { value: 'fixed', label: '一口价' },
  { value: 'consume', label: '按消耗' },
  { value: 'consume_dsr', label: '按消耗 + DSR' },
]

// —— 版本 A: Facebook 版 (客户类型单选) ——
const fb: PolicySchema = {
  versionId: 'ver_fb', versionName: 'Facebook 标准版', business: '大媒体', media: 'Facebook',
  revision: 'r3', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31',
  groups: ['基础信息', '账户与广告'],
  fields: [
    { key: 'customerType', label: '客户类型', identity: 'systemDim', widget: 'select', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'customerType', options: custTypeOptions },
    { key: 'overseas', label: '是否海外户', identity: 'systemDim', widget: 'switch', colSpan: 6, group: '基础信息', dimensionKey: 'overseas' },
    { key: 'adType', label: '广告类型', identity: 'systemDim', widget: 'select', colSpan: 6, group: '账户与广告', dimensionKey: 'adType',
      options: [{ value: 'ad_perf', label: '效果广告' }, { value: 'ad_brand', label: '品牌广告' }] },
    { key: 'quoteMode', label: '报价模式', identity: 'systemControl', widget: 'select', required: true, colSpan: 6, group: '账户与广告', options: quoteModeOptions },
    { key: 'remark', label: '备注', identity: 'custom', widget: 'text', colSpan: 12, group: '账户与广告' },
  ],
  linkages: [
    { whenField: 'overseas', equals: true, thenShow: ['rebateCountry'], note: '海外户=是 → 显示返点国家' },
  ],
  chargeItemIds: ['ci_base', 'ci_quality_material', 'ci_quality_new', 'ci_new_refund', 'ci_base_refund'],
}

// —— 版本 B: 字节国内版 (客户类型多选) ——
const ttCn: PolicySchema = {
  versionId: 'ver_tt_cn', versionName: '字节国内版', business: '大媒体', media: 'TikTok / 字节',
  revision: 'r5', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31',
  groups: ['基础信息', '行业与模式', '其他'],
  fields: [
    { key: 'customerType', label: '客户类型', identity: 'systemDim', widget: 'multiSelect', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'customerType', options: custTypeOptions },
    { key: 'accountType', label: '账号类型', identity: 'systemDim', widget: 'select', colSpan: 6, group: '基础信息', dimensionKey: 'accountType',
      options: [{ value: 'acc_new', label: '新户' }, { value: 'acc_old', label: '老户' }] },
    { key: 'industry', label: '产品行业', identity: 'systemDim', widget: 'tree', required: true, colSpan: 6, group: '行业与模式', dimensionKey: 'industry' },
    { key: 'quoteMode', label: '报价模式', identity: 'systemControl', widget: 'select', required: true, colSpan: 6, group: '行业与模式', options: quoteModeOptions },
    { key: 'campaignName', label: '活动名称', identity: 'custom', widget: 'text', colSpan: 6, group: '其他' },
    { key: 'bdOwner', label: '归属 BD', identity: 'custom', widget: 'text', colSpan: 6, group: '其他' },
  ],
  linkages: [
    { whenField: 'quoteMode', equals: 'consume_dsr', thenShow: ['dsrTable'], note: '报价模式=按消耗+DSR → 阶梯表出 DSR 列' },
  ],
  chargeItemIds: ['ci_base', 'ci_gmvmax', 'ci_iaa', 'ci_app_nondrama', 'ci_sme_growth', 'ci_old_service'],
}

// —— 版本 C: 字节海外版 (多出开户地区 + 返点区域) ——
const ttOv: PolicySchema = {
  versionId: 'ver_tt_ov', versionName: '字节海外版', business: '大媒体', media: 'TikTok / 字节',
  revision: 'r2', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31',
  groups: ['基础信息', '海外专属', '行业与模式'],
  fields: [
    { key: 'customerType', label: '客户类型', identity: 'systemDim', widget: 'multiSelect', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'customerType', options: custTypeOptions },
    { key: 'overseas', label: '是否海外户', identity: 'systemDim', widget: 'switch', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'overseas' },
    { key: 'openRegion', label: '开户地区', identity: 'systemDim', widget: 'select', required: true, colSpan: 6, group: '海外专属', dimensionKey: 'rebateCountry',
      options: [{ value: 'rc_sea', label: '东南亚' }, { value: 'rc_na', label: '北美' }, { value: 'rc_eu', label: '欧洲' }] },
    { key: 'rebateCountry', label: '返点国家区域', identity: 'systemDim', widget: 'tree', required: true, colSpan: 6, group: '海外专属', dimensionKey: 'rebateCountry' },
    { key: 'industry', label: '产品行业', identity: 'systemDim', widget: 'tree', colSpan: 6, group: '行业与模式', dimensionKey: 'industry' },
    { key: 'quoteMode', label: '报价模式', identity: 'systemControl', widget: 'select', required: true, colSpan: 6, group: '行业与模式', options: quoteModeOptions },
  ],
  linkages: [
    { whenField: 'overseas', equals: true, thenShow: ['openRegion', 'rebateCountry'], thenRequire: ['openRegion', 'rebateCountry'], note: '海外户=是 → 显示+必填 开户地区/返点国家区域' },
    { whenField: 'quoteMode', equals: 'consume_dsr', thenShow: ['dsrTable'], note: '按消耗+DSR → DSR 列' },
  ],
  chargeItemIds: ['ci_gmvmax', 'ci_iaa', 'ci_yt_incentive', 'ci_newshop', 'ci_open_fee', 'ci_grant_cash_amt', 'ci_grant_cash_pct'],
}

export const versionSchemas: PolicySchema[] = [fb, ttCn, ttOv]
export const schemaById = (id: string) => versionSchemas.find((s) => s.versionId === id)!
