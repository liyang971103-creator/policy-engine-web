// ============ 维度 / 枚举 ============
export interface DimensionValue {
  valueId: string          // 全局唯一
  label: string
  children?: DimensionValue[]
  parentId?: string
}
export interface Dimension {
  key: string
  name: string
  isHierarchical: boolean  // 层级维度用树编辑器
  isBoolean?: boolean      // 布尔维度,值域固定为是/否,不可增删改
  isChargeItem?: boolean   // 计费项虽是维度,但 schema 厚被单拎出来
  updatedAt?: string       // 最近更新时间
  values: DimensionValue[]
}

// ============ 计费项 (= 重维度) ============
export type ChargeValueType = 'rebate_pct' | 'rebate_amt' | 'service_rate'
export type TierType = 'fixed' | 'range'        // 固定档位 / 自由区间
export type ChargingMethod = 'cumulative' | 'interval'  // 累计 / 区间
export type ConsumptionPeriod = 'daily' | 'monthly' | 'quarterly' | 'yearly' | 'total'
export interface TierTemplate { start: number; end: number | null }
export interface ChargeItem {
  id: string
  code: string
  name: string
  valueType: ChargeValueType       // 返点比例% / 返点金额$ / 服务费率%
  isTiered: boolean
  tierType?: TierType
  maxTiers?: number                // 最大档位数: 固定档位≤3, 自由区间≤10
  tierNames?: string[]             // 档位名称列表(仅固定档位)
  defaultTierTemplate?: TierTemplate[]  // 默认起止模板(仅自由区间)
  chargingMethods?: ChargingMethod[]    // 计费方式(多选: 累计/区间)
  allowedPeriods?: ConsumptionPeriod[]  // 允许的消耗周期(仅阶梯,多选: 日度/月度/季度/年度/历史总消耗)
  // TR 计算层 (公式由值类型决定,不可修改;缺失策略/默认下游已移除)
  trFormula?: string               // TR = 下游 + 内部补贴 - 上游 (由valueType决定)
}

// ============ 表单 schema (版本设计器产出 = 前台弹窗输入) ============
export type FieldIdentity = 'systemDim' | 'systemControl' | 'custom'
export type WidgetType =
  | 'select' | 'multiSelect' | 'tree' | 'text' | 'number' | 'date' | 'switch'
export type ColSpan = 12 | 6 | 4 | 3   // 整行/半行/三分之一/四分之一
export interface LinkageRule {
  whenField: string
  equals: string | boolean
  thenShow?: string[]        // 显示字段
  thenRequire?: string[]     // 必填字段
  note?: string
}
export interface FieldSchema {
  key: string
  label: string
  identity: FieldIdentity
  widget: WidgetType
  required?: boolean
  colSpan: ColSpan
  group: string              // 分组名
  dimensionKey?: string      // 若为系统维度,关联维度 key
  options?: { value: string; label: string }[]
}
export interface PolicySchema {
  versionId: string
  versionName: string
  business: string           // 业务类型
  media: string              // 媒体平台
  revision: string
  effectiveFrom: string
  effectiveTo: string
  groups: string[]           // 分组顺序
  fields: FieldSchema[]      // 字段列表(含顺序)
  linkages: LinkageRule[]
  chargeItemIds: string[]    // 本版本可选计费项
}

// ============ 下游报价记录 (sea of records) ============
export type AdvScopeType = 'all' | 'include' | 'exclude' | 'single'
export type RecordStatus = 'active' | 'expired'
export interface DownstreamRecord {
  id: string
  code: string
  chargeItemId: string
  chargeItemName: string
  media: string
  // 广告主范围 — 独立过滤层,不进偏序
  advScopeType: AdvScopeType
  advIdList: string[]
  // 折叠维度摘要
  dimSummary: Record<string, string>
  isTiered: boolean
  value?: number             // 非阶梯单值
  consumeCycle?: 'month' | 'quarter'   // 仅阶梯
  tiers?: { from: number; to?: number; value: number }[]
  trEnabled: boolean
  status: RecordStatus
  effectiveFrom: string
  effectiveTo: string
}

// ============ 推荐模板 (政策指纹) ============
export interface PolicyTemplate {
  id: string
  title: string              // 按维度顺序拼: 字节海外·东南亚·TTS
  versionId: string
  dimChips: string[]
  chargeChips: string[]
  freqSource: 'global' | 'recent'   // 用过N次 / 你最近用
  freqCount: number
  // 套用载荷: 基础信息维度取值 + 计费项组合 (返点数值一律留空)
  fieldValues: Record<string, string | string[]>
  chargeItemIds: string[]
}

// ============ 报价单 ============
export type QuoteStatus = 'rejected' | 'draft' | 'reviewing' | 'approved' | 'dispatched'
export interface Quote {
  id: string
  code: string
  name: string
  customer: string
  creator: string
  status: QuoteStatus
  active: boolean
  createdAt: string
}
