import type { PolicyTemplate } from '@/types'

// 3 张推荐模板卡 (政策指纹). 套用时基础信息+计费项组合一起填,返点数值一律留空
export const policyTemplates: PolicyTemplate[] = [
  {
    id: 'tpl_fb_cn', title: 'Facebook · 效果直客 · 国内', versionId: 'ver_fb',
    dimChips: ['效果直客', '非海外户', '效果广告'], chargeChips: ['基础返点', '优质新客返点', '新客返货'],
    freqSource: 'global', freqCount: 142,
    fieldValues: { customerType: 'ct_direct_perf', overseas: 'false', adType: 'ad_perf', quoteMode: 'fixed' },
    chargeItemIds: ['ci_base', 'ci_quality_new', 'ci_new_refund'],
  },
  {
    id: 'tpl_tt_tts', title: '字节国内 · TTS', versionId: 'ver_tt_cn',
    dimChips: ['非海外户', 'TTS'], chargeChips: ['基础返点', 'GMVMAX消耗激励', '应用非短剧新开'],
    freqSource: 'global', freqCount: 12,
    fieldValues: { customerType: ['ct_tts'], overseas: 'false' },
    chargeItemIds: ['ci_base', 'ci_gmvmax', 'ci_app_nondrama'],
  },
  {
    id: 'tpl_tt_ov_sea', title: '字节海外 · 东南亚 · TTS', versionId: 'ver_tt_ov',
    dimChips: ['核心代理', '海外户', '东南亚', '按消耗+DSR'], chargeChips: ['GMVMAX消耗激励', 'YouTube消耗激励返货', '开户费/账户'],
    freqSource: 'recent', freqCount: 23,
    fieldValues: { customerType: ['ct_agency_core'], overseas: 'true', openRegion: 'or_sea', rebateCountry: 'rc_sea', quoteMode: 'consume_dsr' },
    chargeItemIds: ['ci_gmvmax', 'ci_yt_incentive', 'ci_open_fee'],
  },
]
