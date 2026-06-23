import React from 'react'
import { Card, Button, Tag, useToast } from '@/components'
import { useStore, genId } from '@/store'
import type { AdvScopeType, DownstreamRecord, RecordStatus } from '@/types'
import { AlertCircle, AlertTriangle, Download, Info, Merge, Upload } from 'lucide-react'

// 模板字段 (§7.4 字段归属 + §7.4.2 阶梯以逗号字符串表示)
// 字段名(首列)即 CSV 列头与内部取值 key,统一改为中文,便于业务方直接填写
const templateColumns: [string, string, string][] = [
  ['业务类型', '业务类型', '可多选，逗号分隔，如 营销云SaaS,数字营销；为空则记为"未分类"'],
  ['计费项编号', '计费项编号', '必填，来自计费项池，如 CI-001'],
  ['计费项名称', '计费项名称', '必填，用于人工核对'],
  ['媒体平台', '媒体平台', '必填，填写维度库中的媒体平台枚举'],
  ['广告主范围', '广告主范围', '必填：all/include/exclude/single'],
  ['广告主ID列表', '广告主ID列表', '指定/排除/单一时必填，多个用逗号分隔'],
  ['客户类型', '客户类型', '系统维度枚举，可为空表示不限制'],
  ['产品行业', '产品行业', '系统维度枚举，可为空表示不限制'],
  ['是否海外户', '是否海外户', '系统维度枚举：是/否，可为空表示不限制'],
  ['返点国家区域划分', '返点国家区域划分', '系统维度枚举，可为空表示不限制'],
  ['开户地区', '开户地区', '系统维度枚举，可为空表示不限制'],
  ['广告类型', '广告类型', '系统维度枚举，可为空表示不限制'],
  ['是否阶梯', '是否阶梯', 'Y/N'],
  ['消耗周期', '消耗周期', '阶梯且为累计计费时填写：daily/monthly/quarterly/yearly/total，非阶梯留空'],
  ['阶梯档位', '阶梯档位', '阶梯时必填，单列逗号分隔表示"起点:值"，如 0:1,50000:1.5,200000:2；非阶梯留空'],
  ['报价值', '报价值', '非阶梯时必填：返点比例/金额/服务费率等实际值'],
  ['公司补贴比例-内部', '公司补贴比例-内部', 'TR 加项，仅参与TR计算时填写'],
  ['生效起', '生效起', 'YYYY-MM-DD'],
  ['生效止', '生效止', 'YYYY-MM-DD'],
  ['是否参与TR', '是否参与TR', 'Y/N'],
]
const colKeys = templateColumns.map(([k]) => k)

const templateSample = [
  ['数字营销,营销云SaaS', 'CI-001', '基础返点', 'Facebook', 'all', '', '核心代理', 'TTS', '否', '东南亚', '', '', 'N', '', '', '12', '', '2026-01-01', '2026-06-30', 'Y'],
  ['营销云SaaS', 'CI-022', 'GMVMAX消耗激励', '字节', 'include', 'ADV1001,ADV1002', '普通代理', 'IAA 游戏', '是', '北美', '东南亚', '', 'Y', 'monthly', '0:1,50000:1.5,200000:2', '', '0.5', '2026-01-01', '2026-03-31', 'Y'],
]

const csv = (rows: string[][]) => rows.map((row) => row.map((cell) => `"${(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')

const downloadTemplate = () => {
  const hintRows = templateColumns.map(([key, label, note]) => [key, label, note])
  const content = `﻿${csv([colKeys, ...templateSample, [], ['字段名', '中文名', '填写说明'], ...hintRows])}`
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '下游报价导入模板.csv'
  a.click()
  URL.revokeObjectURL(url)
}

// 极简 CSV 行解析（支持双引号包裹+转义）
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  const clean = text.replace(/^﻿/, '')
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (inQuotes) {
      if (c === '"') {
        if (clean[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += c
    } else {
      if (c === '"') inQuotes = true
      else if (c === ',') { row.push(field); field = '' }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
      else if (c === '\r') { /* skip */ }
      else field += c
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

type Issue = { level: '硬错误' | '软警告' | '信息'; row: number; field: string; original: string; problem: string; fix: string }
type ParsedRow = {
  rowNo: number
  businessType: string[]
  chargeItemId?: string
  chargeItemName: string
  media: string
  advScopeType: AdvScopeType
  advIdList: string[]
  dimSummary: Record<string, string>
  isOverseas?: boolean
  adType?: string
  industry?: string
  customerType?: string
  rebateRegion?: string
  openRegion?: string
  isTiered: boolean
  consumeCycle?: string
  tiers?: { from: number; to?: number; value: number }[]
  value?: number
  internalSubsidy?: number
  effectiveFrom: string
  effectiveTo: string
  trEnabled: boolean
}

export default function ImportPreview() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [fileName, setFileName] = React.useState('')
  const [rawRows, setRawRows] = React.useState<string[][] | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [confirmed, setConfirmed] = React.useState(false)

  const onFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      const all = parseCsv(text)
      // 跳过表头行（第一行 = 字段名）
      const header = all[0]?.map((h) => h.trim())
      const body = header && header[0] === colKeys[0] ? all.slice(1) : all
      setRawRows(body)
      setFileName(file.name)
      setConfirmed(false)
    }
    reader.readAsText(file, 'utf-8')
  }

  // —— 解析 + 校验 ——
  const { parsed, issues } = React.useMemo(() => {
    const issues: Issue[] = []
    const parsed: ParsedRow[] = []
    if (!rawRows) return { parsed, issues }
    rawRows.forEach((cols, idx) => {
      const rowNo = idx + 2 // 表头占第1行
      const get = (key: string) => (cols[colKeys.indexOf(key)] ?? '').trim()
      const businessType = get('业务类型').split(/[,，、]/).map((s) => s.trim()).filter(Boolean)
      if (!businessType.length) businessType.push('未分类')
      const code = get('计费项编号')
      const charge = state.chargeItems.find((c) => c.code === code)
      if (!code) { issues.push({ level: '硬错误', row: rowNo, field: '计费项编号', original: '', problem: '计费项编号为空', fix: '补充计费项编号' }); return }
      if (!charge) { issues.push({ level: '硬错误', row: rowNo, field: '计费项编号', original: code, problem: `计费项编号 ${code} 不存在`, fix: '核对计费项池或先在计费项池新建' }); return }

      const media = get('媒体平台')
      if (!media) issues.push({ level: '硬错误', row: rowNo, field: '媒体平台', original: '', problem: '媒体平台为空', fix: '补充媒体平台' })

      const scopeRaw = get('广告主范围') as AdvScopeType
      const validScopes: AdvScopeType[] = ['all', 'include', 'exclude', 'single']
      const advScopeType: AdvScopeType = validScopes.includes(scopeRaw) ? scopeRaw : 'all'
      if (!validScopes.includes(scopeRaw)) issues.push({ level: '硬错误', row: rowNo, field: '广告主范围', original: scopeRaw, problem: '广告主范围取值非法', fix: '填写 all/include/exclude/single 之一' })
      const advIdList = get('广告主ID列表').split(/[,，]/).map((s) => s.trim()).filter(Boolean)
      if (advScopeType !== 'all' && advIdList.length === 0) issues.push({ level: '硬错误', row: rowNo, field: '广告主ID列表', original: '', problem: '范围非全体时广告主ID列表不能为空', fix: '补充广告主ID列表' })

      const custType = get('客户类型') || undefined
      const industry = get('产品行业') || undefined
      const overseasStr = get('是否海外户')
      const isOverseas = overseasStr ? overseasStr === '是' : undefined
      const rebateRegion = get('返点国家区域划分') || undefined
      const openRegion = get('开户地区') || undefined
      const adType = get('广告类型') || undefined
      const dimSummary: Record<string, string> = {}
      if (custType) dimSummary['客户类型'] = custType
      if (industry) dimSummary['产品行业'] = industry
      if (overseasStr) dimSummary['是否海外户'] = overseasStr
      if (rebateRegion) dimSummary['返点国家区域划分'] = rebateRegion
      if (openRegion) dimSummary['开户地区'] = openRegion
      if (adType) dimSummary['广告类型'] = adType

      const isTiered = /^y/i.test(get('是否阶梯')) || charge.isTiered
      let tiers: { from: number; to?: number; value: number }[] | undefined
      let value: number | undefined
      const consumeCycle = get('消耗周期') || undefined
      if (isTiered) {
        const tierStr = get('阶梯档位')
        if (!tierStr) {
          issues.push({ level: '硬错误', row: rowNo, field: '阶梯档位', original: '', problem: '阶梯计费项缺少阶梯档位', fix: '按"起点:值"逗号分隔填写，如 0:1,50000:1.5' })
        } else {
          const parts = tierStr.split(',').map((s) => s.trim()).filter(Boolean).map((p) => {
            const [from, v] = p.split(':').map((x) => Number(x.trim()))
            return { from, value: v }
          })
          tiers = parts.map((p, i) => ({ from: p.from, to: parts[i + 1]?.from, value: p.value }))
          if (parts.some((p) => Number.isNaN(p.from) || Number.isNaN(p.value))) {
            issues.push({ level: '硬错误', row: rowNo, field: '阶梯档位', original: tierStr, problem: '阶梯档位格式无法解析', fix: '检查"起点:值"格式与数字有效性' })
          }
        }
        if (!consumeCycle) issues.push({ level: '软警告', row: rowNo, field: '消耗周期', original: '', problem: '阶梯计费项未填写消耗周期', fix: '建议补充 monthly/quarterly 等' })
      } else {
        const v = get('报价值')
        if (!v) issues.push({ level: '硬错误', row: rowNo, field: '报价值', original: '', problem: '非阶梯计费项缺少报价值', fix: '补充报价值' })
        value = Number(v)
        if (v && Number.isNaN(value)) issues.push({ level: '硬错误', row: rowNo, field: '报价值', original: v, problem: '报价值非数字', fix: '检查数值格式' })
      }

      const effectiveFrom = get('生效起'), effectiveTo = get('生效止')
      const dateRe = /^\d{4}-\d{2}-\d{2}$/
      if (!dateRe.test(effectiveFrom) || !dateRe.test(effectiveTo)) {
        issues.push({ level: '硬错误', row: rowNo, field: '生效起/生效止', original: `${effectiveFrom}~${effectiveTo}`, problem: '生效期格式错误', fix: '使用 YYYY-MM-DD 格式' })
      } else if (effectiveFrom > effectiveTo) {
        issues.push({ level: '硬错误', row: rowNo, field: '生效起/生效止', original: `${effectiveFrom}~${effectiveTo}`, problem: '生效起晚于生效止', fix: '检查日期顺序' })
      } else if (effectiveTo < new Date().toISOString().slice(0, 10)) {
        issues.push({ level: '软警告', row: rowNo, field: '生效止', original: effectiveTo, problem: '生效止早于今天，导入后即为失效状态', fix: '确认是否为历史补录' })
      }

      const trEnabled = /^y/i.test(get('是否参与TR'))
      const internalSubsidyStr = get('公司补贴比例-内部')
      const internalSubsidy = internalSubsidyStr ? Number(internalSubsidyStr) : undefined
      if (trEnabled && !internalSubsidyStr) issues.push({ level: '信息', row: rowNo, field: '公司补贴比例-内部', original: '', problem: '参与TR但未填写内部补贴', fix: 'TR计算时该项按0处理，建议核对' })
      if (advIdList.length) issues.push({ level: '信息', row: rowNo, field: '广告主ID列表', original: advIdList.join(','), problem: `涉及 ${advIdList.length} 个广告主 ID`, fix: '若为新 ID 将自动建档' })

      parsed.push({
        rowNo, businessType, chargeItemId: charge.id, chargeItemName: charge.name, media, advScopeType, advIdList,
        dimSummary, isOverseas, adType, industry, customerType: custType, rebateRegion, openRegion,
        isTiered, consumeCycle, tiers, value, internalSubsidy, effectiveFrom, effectiveTo, trEnabled,
      })
    })
    return { parsed, issues }
  }, [rawRows, state.chargeItems])

  // —— 归并指纹: 计费项+系统维度+阶梯结构(含周期)+值+生效期, 不含广告主范围 (§7.7) ——
  const merged = React.useMemo(() => {
    const groups = new Map<string, { rows: ParsedRow[]; advIdSet: Set<string>; advScopeType: AdvScopeType }>()
    for (const r of parsed) {
      const fp = JSON.stringify([r.businessType, r.chargeItemId, r.media, r.dimSummary, r.isTiered, r.consumeCycle, r.tiers, r.value, r.effectiveFrom, r.effectiveTo])
      const g = groups.get(fp) ?? { rows: [], advIdSet: new Set<string>(), advScopeType: r.advScopeType }
      g.rows.push(r)
      r.advIdList.forEach((id) => g.advIdSet.add(id))
      if (r.advScopeType !== 'all') g.advScopeType = r.advScopeType
      groups.set(fp, g)
    }
    return [...groups.values()].map((g) => {
      const base = g.rows[0]
      const advIdList = [...g.advIdSet]
      const advScopeType = g.rows.length > 1 && g.advIdSet.size ? 'include' as AdvScopeType : base.advScopeType
      return { ...base, advScopeType, advIdList: advScopeType === 'all' ? [] : advIdList, mergedFrom: g.rows.length }
    })
  }, [parsed])

  // —— diff: 与现有库内记录比对 (按 计费项+媒体+系统维度 匹配, 不含广告主范围) ——
  const diff = React.useMemo(() => {
    return merged.map((m) => {
      const existing = state.records.find((r) =>
        r.chargeItemId === m.chargeItemId && r.media === m.media &&
        JSON.stringify(r.dimSummary) === JSON.stringify(m.dimSummary) && r.status !== 'expired')
      if (!existing) return { type: '新增' as const, code: '(导入后生成)', m, color: 'green' as const }
      const sameValue = existing.isTiered ? JSON.stringify(existing.tiers) === JSON.stringify(m.tiers) : existing.value === m.value
      if (!sameValue) return { type: '改值' as const, code: existing.code, m, color: 'orange' as const, old: existing }
      return { type: '不变' as const, code: existing.code, m, color: 'gray' as const, old: existing }
    }).filter((d) => d.type !== '不变')
  }, [merged, state.records])

  const hasHardError = issues.some((i) => i.level === '硬错误')
  const canConfirm = !!rawRows && rawRows.length > 0 && !hasHardError && !confirmed

  const confirmImport = () => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const batch = genId('IMP')
    const records: DownstreamRecord[] = merged.map((m) => ({
      id: genId('DR'), code: 'DR-' + Math.floor(2000 + Math.random() * 8000),
      businessType: m.businessType, chargeItemId: m.chargeItemId!, chargeItemName: m.chargeItemName, media: m.media,
      advScopeType: m.advScopeType, advIdList: m.advIdList, dimSummary: m.dimSummary,
      isOverseas: m.isOverseas, adType: m.adType, industry: m.industry, customerType: m.customerType,
      rebateRegion: m.rebateRegion, openRegion: m.openRegion,
      isTiered: m.isTiered, value: m.value, consumeCycle: m.consumeCycle as any, tiers: m.tiers,
      trEnabled: m.trEnabled, internalSubsidy: m.internalSubsidy,
      status: 'draft' as RecordStatus, effectiveFrom: m.effectiveFrom, effectiveTo: m.effectiveTo,
      createdAt: now,
      sourceFile: fileName, importBatch: batch,
      changeHistory: [{ date: now, author: '当前用户', summary: `批量导入创建（来源 ${fileName}）` }],
    }))
    dispatch({ t: 'record/importBatch', records })
    toast(`已导入 ${records.length} 条为草稿，待人工确认后生效`)
    setConfirmed(true)
  }

  return (
    <div className="space-y-4">
      <Card title="导入模板">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-ink">先下载标准模板，再上传下游报价文件</div>
            <p className="text-xs text-sub mt-1 leading-5">
              模板字段覆盖计费项、广告主范围、系统维度、阶梯、值、生效期和 TR 标记；导入后先进入暂存预览，硬错误会阻断确认入库，确认后记录以「草稿」状态写入。
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="default" onClick={downloadTemplate}><Download size={14} />下载导入模板</Button>
            <Button variant="primary" onClick={() => fileRef.current?.click()}><Upload size={14} />上传文件</Button>
            <input ref={fileRef} type="file" accept=".csv" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
          </div>
        </div>
        {fileName && <p className="text-xs text-brand mt-2">已选择文件：{fileName}（{rawRows?.length ?? 0} 行待解析）</p>}
        <div className="mt-3 overflow-x-auto border border-line rounded">
          <table className="w-full text-xs">
            <thead className="bg-canvas text-sub">
              <tr><th className="text-left px-3 py-2 font-medium">字段名</th><th className="text-left px-3 py-2 font-medium">中文名</th><th className="text-left px-3 py-2 font-medium">填写说明</th></tr>
            </thead>
            <tbody>
              {templateColumns.slice(0, 8).map(([key, label, note]) => (
                <tr key={key} className="border-t border-line">
                  <td className="px-3 py-2 text-brand font-mono">{key}</td>
                  <td className="px-3 py-2 text-ink">{label}</td>
                  <td className="px-3 py-2 text-sub">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-sub mt-2">预览仅展示部分字段，完整字段和示例行以下载模板为准。</p>
      </Card>

      {!rawRows ? (
        <div className="bg-white rounded-card border border-dashed border-line p-10 text-center text-sm text-sub">请先上传文件以生成解析与校验结果</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-card border border-line p-4">
              <div className="text-xs text-sub">解析行数</div>
              <div className="text-2xl font-semibold text-ink mt-1">{rawRows.length} 行</div>
            </div>
            <div className="bg-green-50 rounded-card border border-green-200 p-4">
              <div className="text-xs text-success">归并后记录</div>
              <div className="text-2xl font-semibold text-success mt-1">{merged.length} 条</div>
            </div>
          </div>

          <Card title={`校验结果（硬错误 ${issues.filter((i) => i.level === '硬错误').length} · 软警告 ${issues.filter((i) => i.level === '软警告').length} · 信息 ${issues.filter((i) => i.level === '信息').length}）`}>
            {issues.length === 0 ? <div className="text-sm text-sub py-4 text-center">无校验问题</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-sub"><tr>
                    <th className="text-left font-medium pb-2 pr-3">级别</th><th className="text-left font-medium pb-2 pr-3">行号</th>
                    <th className="text-left font-medium pb-2 pr-3">字段</th><th className="text-left font-medium pb-2 pr-3">原值</th>
                    <th className="text-left font-medium pb-2 pr-3">问题</th><th className="text-left font-medium pb-2">建议修复方式</th>
                  </tr></thead>
                  <tbody>
                    {issues.map((i, idx) => (
                      <tr key={idx} className="border-t border-line">
                        <td className="py-2 pr-3">
                          {i.level === '硬错误' && <span className="inline-flex items-center gap-1 text-danger"><AlertCircle size={12} />{i.level}</span>}
                          {i.level === '软警告' && <span className="inline-flex items-center gap-1 text-orange-600"><AlertTriangle size={12} />{i.level}</span>}
                          {i.level === '信息' && <span className="inline-flex items-center gap-1 text-brand"><Info size={12} />{i.level}</span>}
                        </td>
                        <td className="py-2 pr-3">{i.row}</td>
                        <td className="py-2 pr-3 font-mono">{i.field}</td>
                        <td className="py-2 pr-3 text-sub">{i.original || '—'}</td>
                        <td className="py-2 pr-3">{i.problem}</td>
                        <td className="py-2 text-sub">{i.fix}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title={<span className="flex items-center gap-1.5"><Merge size={15} className="text-success" />归并明细（指纹 = 计费项+系统维度+阶梯结构+值+生效期，不含广告主范围）</span>}>
            {merged.filter((m) => (m as any).mergedFrom > 1).length === 0 ? (
              <div className="text-sm text-sub py-2">本次无需归并的重复行</div>
            ) : (
              <div className="space-y-2">
                {merged.filter((m) => (m as any).mergedFrom > 1).map((m, i) => (
                  <div key={i} className="flex items-center gap-3 bg-green-50/60 border border-green-100 rounded px-3 py-2 text-sm">
                    <span className="text-sub">原 {(m as any).mergedFrom} 行</span><span className="text-success">→</span>
                    <span className="text-success font-medium">1 条</span>
                    <span className="text-xs text-sub ml-auto">{m.chargeItemName} · {m.media} · 广告主范围合并为 {m.advIdList.length || '全体'}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="差异表（diff）">
            {diff.length === 0 ? <div className="text-sm text-sub py-2">与现有库内记录相比无新增/改值</div> : (
              <table className="w-full text-sm">
                <thead className="text-xs text-sub"><tr>
                  <th className="text-left font-medium pb-2">类型</th><th className="text-left font-medium pb-2">编号</th><th className="text-left font-medium pb-2">详情</th>
                </tr></thead>
                <tbody>
                  {diff.map((d, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="py-2.5"><Tag color={d.color}>{d.type}</Tag></td>
                      <td className="py-2.5 text-brand">{d.code}</td>
                      <td className="py-2.5 text-ink">
                        {d.m.chargeItemName} · {d.m.media}
                        {d.type === '改值' && d.old ? ` · ${d.m.isTiered ? '阶梯变更' : `${d.old.value} → ${d.m.value}`}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <div className="flex items-center justify-between bg-white rounded-card border border-line px-4 py-3">
            <span className="text-xs text-sub flex items-center gap-1"><Info size={13} />归并结果可见、可否决；硬错误存在时不可确认；确认后以「草稿」状态入库，待人工复核后生效。</span>
            <div className="flex gap-2">
              <Button variant="default" onClick={() => { setRawRows(null); setFileName(''); setConfirmed(false) }}>取消</Button>
              <Button variant="primary" disabled={!canConfirm} onClick={confirmImport}>
                {confirmed ? '已确认导入' : hasHardError ? '存在硬错误，不可确认' : '确认导入'}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
