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
  defaultSplitKeys?: string[]      // 默认拆分键: 计费项池里预设,拖入版本时自动带入,版本内可覆盖
  // TR 计算层 (公式由值类型决定,不可修改;缺失策略/默认下游已移除)
  trFormula?: string               // TR = 下游 + 内部补贴 - 上游 (由valueType决定)
}

// ============ 表单 schema (版本设计器产出 = 前台弹窗输入) ============
export type FieldIdentity = 'systemDim' | 'systemControl' | 'custom'
export type WidgetType =
  | 'select' | 'multiSelect' | 'tree' | 'text' | 'number' | 'date' | 'month' | 'switch'
export type ColSpan = 12 | 6 | 4 | 3   // 整行/半行/三分之一/四分之一
export interface LinkageRule {
  whenField: string
  equals: string | boolean
  thenShow?: string[]        // 显示字段
  thenRequire?: string[]     // 必填字段
  note?: string
}
export type OptionsSource = 'dimension' | 'manual'
export type SelectionMode = 'single' | 'multi' | 'multiExclusive'
export type TextValidation = 'none' | 'required' | 'numeric' | 'percent'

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

  // —— 下拉选择 / 多选 ——
  optionsSource?: OptionsSource        // 选项来源: 系统维度枚举树 / 手动输入
  selectionMode?: SelectionMode        // 单选 / 多选 / 多选互斥
  exposedValueIds?: string[]           // 暴露的枚举值 id 列表(系统维度专属)
  manualOptions?: { value: string; label: string }[]  // 手动选项列表
  exclusiveGroups?: string[][]         // 互斥分组(仅选择模式=多选互斥): 选项按组划分,组内只能选一个、不同组可叠加。如 [[选项A,选项B],[选项C]]
  impliedValueMap?: Record<string, string[]>    // 同字段内自动勾选锁定(多选场景,用户追加需求,文档未提及): value -> 选中后自动勾选且锁定(不可取消)的其他选项值
  hierarchyDisplay?: boolean           // 是否按层级展示

  // —— 文本框 ——
  maxLength?: number
  placeholder?: string
  validationType?: TextValidation

  // —— 数字输入 ——
  min?: number
  max?: number
  decimals?: number
  unit?: string

  // —— 开关 ——
  trueLabel?: string
  falseLabel?: string
  defaultBool?: boolean

  // —— 日期 / 月份选择 ——
  minDate?: string
  maxDate?: string
  defaultDate?: string
}
export interface PolicySchema {
  versionId: string
  versionName: string
  code?: string               // 版本编号(运营手填,区别于 revision 修订号)
  business: string           // 业务类型(叶子节点显示名,用于展示/兼容旧逻辑)
  businessL1?: string        // 业务类型一级节点 code(§6.4 两层树)
  businessL2?: string        // 业务类型二级节点 code(可空,无二级则只挂一级)
  media: string              // 媒体平台展示串(派生自 mediaList,兼容旧逻辑/展示;多个用顿号连接)
  mediaList?: string[]        // 媒体平台多选(§6.1.1):多个媒体同时路由到本版本,维度与返点信息一致
  revision: string
  effectiveFrom: string       // 政策开始时间,可空 = 常驻版本(下界 -∞,§6.2)
  effectiveTo: string         // 有效期上界,由同组下一版本开始时间自动浮动决定,不应手填(§6.2)
  groups: string[]           // 分组顺序
  fields: FieldSchema[]      // 字段列表(含顺序)
  linkages: LinkageRule[]
  chargeItemIds: string[]    // 本版本可选计费项
  chargeItemConfigs?: Record<string, ChargeItemVersionConfig>  // 计费项在本版本的配置(拆分键等,§6.5.4/§4.3)
  revisionHistory?: RevisionEntry[]   // 修订历史(§6.7.6): 每次编辑已发布版本 +1 修订号,绑定快照
}

// 计费项 × 版本上下文 的配置(§4.3 注: 拆分键是"计费项×版本"属性,非计费项全局属性)
export interface ChargeItemVersionConfig {
  splitKeys: string[]        // 拆分键: 按哪些系统维度 key 拆 offer
}

// 修订历史条目(§6.7): 修订是版本内迭代,不改 version_id,只追加历史
export interface RevisionEntry {
  revision: string           // 如 v1.0 / v1.1
  date: string               // 修订时间
  author: string             // 修订人
  summary: string            // 改动摘要(字段增删改/计费项变更/联动变更等)
  status: 'published' | 'draft'
}

// ============ 下游报价记录 (sea of records) ============
export type AdvScopeType = 'all' | 'include' | 'exclude' | 'single'
export type RecordStatus = 'draft' | 'active' | 'expired'   // 草稿(暂存待校验) / 生效 / 失效 (§7.9)
export interface ChangeHistoryEntry {
  date: string
  author: string
  summary: string
}
export interface DownstreamRecord {
  id: string
  code: string
  businessType: string[]     // 业务类型(可多选,如 [营销云SaaS, 数字营销]),来自维度库 businessType
  chargeItemId: string
  chargeItemName: string
  media: string
  // 广告主范围 — 独立过滤层,不进偏序;同时作为列表"报价对象"列的展示来源
  advScopeType: AdvScopeType
  advIdList: string[]
  // 折叠维度摘要 (系统维度,参与判重/TR偏序;历史脏数据/导入产生的零散维度兜底展示用)
  dimSummary: Record<string, string>
  // 列表页要求的离散系统维度字段(原折叠进 dimSummary,现拆为显式字段以便列表直接渲染对应列)
  isOverseas?: boolean       // 是否海外户
  adType?: string            // 广告类型
  industry?: string          // 产品行业
  customerType?: string      // 客户类型
  rebateRegion?: string      // 返点国家区域划分
  openRegion?: string        // 开户地区
  createdAt: string          // 创建时间
  isTiered: boolean
  value?: number             // 非阶梯单值
  consumeCycle?: ConsumptionPeriod   // 仅阶梯计费项的参数属性,与计费项池 allowedPeriods 同源 (§7.6)
  tiers?: { from: number; to?: number; value: number }[]
  trEnabled: boolean
  internalSubsidy?: number   // 公司补贴比例-内部,TR 加项: TR = 下游值 + 内部补贴 − 上游值 (§7.5)
  status: RecordStatus
  effectiveFrom: string
  effectiveTo: string
  // 来源追溯 (导入产生的记录)
  sourceFile?: string
  importBatch?: string
  remark?: string
  changeHistory?: ChangeHistoryEntry[]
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
