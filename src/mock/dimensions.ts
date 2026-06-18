import type { Dimension } from '@/types'

export const dimensions: Dimension[] = [
  {
    key: 'media', name: '媒体平台', isHierarchical: true, updatedAt: '2026-05-12 10:24',
    values: [
      { valueId: 'med_fb', label: 'Facebook' },
      { valueId: 'med_tt', label: 'TikTok / 字节' },
      { valueId: 'med_yt', label: 'YouTube' },
      { valueId: 'med_kw', label: 'Kwai' },
      { valueId: 'med_gg', label: 'Google' },
    ],
  },
  {
    key: 'overseas', name: '是否海外户', isHierarchical: false, isBoolean: true, updatedAt: '2026-04-01 09:00',
    values: [
      { valueId: 'true', label: '是' },
      { valueId: 'false', label: '否' },
    ],
  },
  {
    key: 'customerType', name: '客户类型', isHierarchical: true, updatedAt: '2026-06-10 16:38',
    values: [
      { valueId: 'ct_direct', label: '直客', children: [
        { valueId: 'ct_direct_brand', label: '品牌直客' },
        { valueId: 'ct_direct_perf', label: '效果直客' },
      ]},
      { valueId: 'ct_agency', label: '代理商', children: [
        { valueId: 'ct_agency_core', label: '核心代理' },
        { valueId: 'ct_agency_normal', label: '普通代理' },
      ]},
    ],
  },
  {
    key: 'industry', name: '产品行业', isHierarchical: true, updatedAt: '2026-06-15 11:02',
    values: [
      { valueId: 'ind_game', label: '游戏', children: [
        { valueId: 'ind_game_iaa', label: 'IAA 游戏' },
        { valueId: 'ind_game_iap', label: 'IAP 游戏' },
      ]},
      { valueId: 'ind_app', label: '应用', children: [
        { valueId: 'ind_app_drama', label: '短剧' },
        { valueId: 'ind_app_tool', label: '工具' },
      ]},
      { valueId: 'ind_ec', label: '电商', children: [
        { valueId: 'ind_ec_tts', label: 'TTS' },
        { valueId: 'ind_ec_web', label: 'Web-EC' },
      ]},
    ],
  },
  {
    key: 'adType', name: '广告类型', isHierarchical: true, updatedAt: '2026-05-20 14:15',
    values: [
      { valueId: 'ad_perf', label: '效果广告' },
      { valueId: 'ad_brand', label: '品牌广告' },
      { valueId: 'ad_live', label: '直播投广' },
      { valueId: 'ad_shop', label: '商单' },
    ],
  },
  {
    key: 'rebateCountry', name: '返点国家', isHierarchical: true, updatedAt: '2026-06-08 09:47',
    values: [
      { valueId: 'rc_sea', label: '东南亚', children: [
        { valueId: 'rc_sea_id', label: '印尼' },
        { valueId: 'rc_sea_th', label: '泰国' },
        { valueId: 'rc_sea_vn', label: '越南' },
      ]},
      { valueId: 'rc_na', label: '北美', children: [
        { valueId: 'rc_na_us', label: '美国' },
        { valueId: 'rc_na_ca', label: '加拿大' },
      ]},
      { valueId: 'rc_eu', label: '欧洲', children: [
        { valueId: 'rc_eu_uk', label: '英国' },
        { valueId: 'rc_eu_de', label: '德国' },
      ]},
    ],
  },
  {
    key: 'accountType', name: '账号类型', isHierarchical: true, updatedAt: '2026-05-03 17:29',
    values: [
      { valueId: 'acc_new', label: '新户' },
      { valueId: 'acc_old', label: '老户' },
      { valueId: 'acc_reactivate', label: '召回户' },
    ],
  },
  {
    key: 'chargeItem', name: '计费项', isHierarchical: false, isChargeItem: true, updatedAt: '2026-06-16 08:11',
    values: [], // 计费项枚举见 chargeItems.ts
  },
]
