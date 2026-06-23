import type { Dimension } from '@/types'

export const dimensions: Dimension[] = [
  {
    key: 'businessType', name: '业务类型', isHierarchical: false, updatedAt: '2026-06-22 10:00',
    values: [
      { valueId: 'bt_saas', label: '营销云SaaS' },
      { valueId: 'bt_digital', label: '数字营销' },
      { valueId: 'bt_ecagency', label: '电商代运营' },
      { valueId: 'bt_content', label: '内容创作工具' },
      { valueId: 'bt_other', label: '其他' },
    ],
  },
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
      // 业务分类口径(前台报价单"客户类型"字段专用枚举,与上方直客/代理商口径并存)
      { valueId: 'ct_tts', label: 'TTS' },
      { valueId: 'ct_nonapp', label: '非游APP' },
      { valueId: 'ct_drama', label: '短剧' },
      { valueId: 'ct_game', label: '游戏' },
      { valueId: 'ct_wec', label: 'Wec(电商)' },
      { valueId: 'ct_other', label: '其他' },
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
    key: 'rebateRegion', name: '返点国家区域划分', isHierarchical: false, updatedAt: '2026-06-13 13:04',
    values: [
      { valueId: 'rcr_euus', label: '欧美' },
      { valueId: 'rcr_euusanz', label: '欧美澳新' },
      { valueId: 'rcr_weu', label: '西欧' },
      { valueId: 'rcr_na', label: '北美' },
      { valueId: 'rcr_anz', label: '澳新' },
      { valueId: 'rcr_sea', label: '东南亚' },
      { valueId: 'rcr_nonsea', label: '非东南亚' },
      { valueId: 'rcr_jp', label: '日本' },
      { valueId: 'rcr_kr', label: '韩国' },
      { valueId: 'rcr_in', label: '印度' },
      { valueId: 'rcr_me', label: '中东' },
      { valueId: 'rcr_br', label: '巴西' },
      { valueId: 'rcr_latam', label: '拉美' },
      { valueId: 'rcr_tw', label: '中国台湾' },
      { valueId: 'rcr_ru', label: '俄罗斯' },
      { valueId: 'rcr_existing', label: '既有市场' },
      { valueId: 'rcr_new', label: '新市场' },
      { valueId: 'rcr_core', label: '核心市场' },
      { valueId: 'rcr_growth', label: '成长市场' },
      { valueId: 'rcr_other', label: '其他(除上述)' },
      { valueId: 'rcr_custom', label: '自定义国家' },
    ],
  },
  {
    key: 'openRegion', name: '开户地区', isHierarchical: true, updatedAt: '2026-06-22 10:00',
    values: [
      { valueId: 'or_sea', label: '东南亚', children: [
        { valueId: 'or_sea_id', label: '印尼' },
        { valueId: 'or_sea_th', label: '泰国' },
        { valueId: 'or_sea_vn', label: '越南' },
      ]},
      { valueId: 'or_na', label: '北美', children: [
        { valueId: 'or_na_us', label: '美国' },
        { valueId: 'or_na_ca', label: '加拿大' },
      ]},
      { valueId: 'or_eu', label: '欧洲', children: [
        { valueId: 'or_eu_uk', label: '英国' },
        { valueId: 'or_eu_de', label: '德国' },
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
