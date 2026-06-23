// 业务类型: 两层树形固定枚举(§6.4)
// 一层已定(8 个); 二层枚举值待业务填充(P0 预留结构,暂为空)
// 媒体平台是否必填挂在叶子节点: 没有二层就挂一层节点,有二层就挂二层节点
export interface BusinessTypeNode {
  code: string
  label: string
  requiresMedia?: boolean      // 仅叶子节点(无 children 时)有意义
  children?: BusinessTypeNode[]
}

export const businessTypes: BusinessTypeNode[] = [
  { code: 'saas', label: '营销云SaaS', requiresMedia: true },
  { code: 'digital_marketing', label: '数字营销', requiresMedia: true },
  { code: 'consulting', label: '咨询服务', requiresMedia: false },
  { code: 'sme_media', label: '中小媒体效果营销', requiresMedia: true },
  { code: 'big_media', label: '大媒体效果营销', requiresMedia: true },
  { code: 'vasc', label: 'VASC服务', requiresMedia: false },
  { code: 'adx', label: 'ADX程序化', requiresMedia: true },
  { code: 'other', label: '其他服务', requiresMedia: false },
]

export function findBusinessNode(l1Code?: string, l2Code?: string): BusinessTypeNode | undefined {
  const l1 = businessTypes.find((n) => n.code === l1Code)
  if (!l1) return undefined
  if (l2Code && l1.children) return l1.children.find((n) => n.code === l2Code)
  return l1
}

// 路由精确到最深层: 有二层用二层,没二层用一层；返回该叶子节点是否要求媒体平台必填
export function businessRequiresMedia(l1Code?: string, l2Code?: string): boolean {
  const leaf = findBusinessNode(l1Code, l2Code)
  return !!leaf?.requiresMedia
}

// 拼出业务类型显示名(二层存在则"一级/二级",否则只显一级)
export function businessLabel(l1Code?: string, l2Code?: string): string {
  const l1 = businessTypes.find((n) => n.code === l1Code)
  if (!l1) return ''
  if (l2Code) {
    const l2 = l1.children?.find((n) => n.code === l2Code)
    if (l2) return `${l1.label} / ${l2.label}`
  }
  return l1.label
}
