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
  groups: ['基础信息'],
  fields: [
    { key: 'customerType', label: '客户类型', identity: 'systemDim', widget: 'select', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'customerType', options: custTypeOptions },
    { key: 'overseas', label: '是否海外户', identity: 'systemDim', widget: 'switch', colSpan: 6, group: '基础信息', dimensionKey: 'overseas' },
    { key: 'adType', label: '广告类型', identity: 'systemDim', widget: 'select', colSpan: 6, group: '基础信息', dimensionKey: 'adType',
      options: [{ value: 'ad_perf', label: '效果广告' }, { value: 'ad_brand', label: '品牌广告' }] },
    { key: 'quoteMode', label: '报价模式', identity: 'systemControl', widget: 'select', required: true, colSpan: 6, group: '基础信息', options: quoteModeOptions },
    { key: 'remark', label: '备注', identity: 'custom', widget: 'text', colSpan: 12, group: '基础信息' },
  ],
  linkages: [
    { whenField: 'overseas', equals: true, thenShow: ['rebateCountry'], note: '海外户=是 → 显示返点国家' },
  ],
  chargeItemIds: ['ci_base', 'ci_quality_material', 'ci_quality_new', 'ci_new_refund', 'ci_base_refund'],
  revisionHistory: [
    { revision: 'v1.0', date: '2026-01-01', author: '王运营', summary: '初始发布:5 字段 + 5 计费项', status: 'published' },
    { revision: 'v1.1', date: '2026-02-14', author: '王运营', summary: '新增"备注"自定义字段;调整广告类型暴露枚举', status: 'published' },
    { revision: 'v1.2', date: '2026-03-20', author: '李产品', summary: '海外户=是 联动显示返点国家;新增计费项"基础返货"', status: 'published' },
    { revision: 'v1.3', date: '2026-05-08', author: '李产品', summary: '草稿:调整报价模式校验规则', status: 'draft' },
  ],
}

// —— 版本 B: 字节国内版 (前台"政策输入"截图实际字段集) ——
const ttCn: PolicySchema = {
  versionId: 'ver_tt_cn', versionName: '字节国内版', business: '大媒体', media: 'TikTok / 字节',
  revision: 'r5', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31',
  groups: ['基础信息'],
  fields: [
    { key: 'estConsumeAmt', label: '预估月消耗金额（美金）', identity: 'custom', widget: 'number', colSpan: 6, group: '基础信息' },
    { key: 'feeBearer', label: '"手续费/支付第三方费用"承担方式', identity: 'custom', widget: 'text', colSpan: 6, group: '基础信息' },
    { key: 'overseas', label: '是否海外户', identity: 'systemDim', widget: 'switch', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'overseas' },
    { key: 'customerType', label: '客户类型', identity: 'systemDim', widget: 'multiSelect', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'customerType',
      exposedValueIds: ['ct_tts', 'ct_nonapp', 'ct_drama', 'ct_game', 'ct_wec', 'ct_other'] },
  ],
  linkages: [],
  chargeItemIds: ['ci_base', 'ci_gmvmax', 'ci_iaa', 'ci_app_nondrama', 'ci_sme_growth', 'ci_old_service'],
}

// —— 版本 C: 字节海外版 (多出开户地区 + 返点区域) ——
const ttOv: PolicySchema = {
  versionId: 'ver_tt_ov', versionName: '字节海外版', business: '大媒体', media: 'TikTok / 字节',
  revision: 'r2', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31',
  groups: ['基础信息'],
  fields: [
    { key: 'customerType', label: '客户类型', identity: 'systemDim', widget: 'multiSelect', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'customerType', options: custTypeOptions },
    { key: 'overseas', label: '是否海外户', identity: 'systemDim', widget: 'switch', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'overseas' },
    { key: 'openRegion', label: '开户地区', identity: 'systemDim', widget: 'select', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'openRegion',
      exposedValueIds: ['or_sea', 'or_na', 'or_eu'] },
    { key: 'rebateCountry', label: '返点国家区域', identity: 'systemDim', widget: 'tree', required: true, colSpan: 6, group: '基础信息', dimensionKey: 'rebateCountry' },
    { key: 'industry', label: '产品行业', identity: 'systemDim', widget: 'tree', colSpan: 6, group: '基础信息', dimensionKey: 'industry' },
    { key: 'quoteMode', label: '报价模式', identity: 'systemControl', widget: 'select', required: true, colSpan: 6, group: '基础信息', options: quoteModeOptions },
  ],
  linkages: [
    { whenField: 'overseas', equals: true, thenShow: ['openRegion', 'rebateCountry'], thenRequire: ['openRegion', 'rebateCountry'], note: '海外户=是 → 显示+必填 开户地区/返点国家区域' },
    { whenField: 'quoteMode', equals: 'consume_dsr', thenShow: ['dsrTable'], note: '按消耗+DSR → DSR 列' },
  ],
  chargeItemIds: ['ci_gmvmax', 'ci_iaa', 'ci_yt_incentive', 'ci_newshop', 'ci_open_fee', 'ci_grant_cash_amt', 'ci_grant_cash_pct'],
}

export const versionSchemas: PolicySchema[] = [fb, ttCn, ttOv]
export const schemaById = (id: string) => versionSchemas.find((s) => s.versionId === id)!

// 新建一个空白版本 schema,插入列表并返回(供"新建版本"按钮使用)
export const createVersionSchema = (id: string): PolicySchema => {
  const schema: PolicySchema = {
    versionId: id, versionName: '未命名版本', business: '', media: '',
    revision: 'r1', effectiveFrom: '', effectiveTo: '',
    groups: ['基础信息'], fields: [], linkages: [], chargeItemIds: [],
  }
  versionSchemas.push(schema)
  return schema
}
