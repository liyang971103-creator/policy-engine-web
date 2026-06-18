import type { Quote } from '@/types'

export const quotes: Quote[] = [
  { id: 'q1', code: 'BJ-2026-0312', name: '东南亚游戏季度返点', customer: 'Sea Group', creator: '王磊', status: 'reviewing', active: true, createdAt: '2026-06-10' },
  { id: 'q2', code: 'BJ-2026-0311', name: 'TTS 核心代理年框', customer: '字节代理-蓝标', creator: '李娜', status: 'approved', active: true, createdAt: '2026-06-09' },
  { id: 'q3', code: 'BJ-2026-0309', name: 'FB 效果直客新户开口', customer: 'Shopee Ads', creator: '王磊', status: 'draft', active: true, createdAt: '2026-06-08' },
  { id: 'q4', code: 'BJ-2026-0305', name: '应用非短剧新开专项', customer: 'AppLovin 代理', creator: '张伟', status: 'dispatched', active: true, createdAt: '2026-06-05' },
  { id: 'q5', code: 'BJ-2026-0301', name: '北美品牌直客返点', customer: 'Anker', creator: '李娜', status: 'rejected', active: false, createdAt: '2026-06-01' },
]
