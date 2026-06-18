import { NavLink } from 'react-router-dom'
import { FileText, Layers, Grid3x3, Settings, GitBranch, Database, ListChecks } from 'lucide-react'

const groups = [
  { title: '前台', items: [
    { to: '/quotes', label: '报价单列表', icon: FileText },
    { to: '/quotes/create', label: '新建报价单', icon: ListChecks },
  ]},
  { title: '政策引擎 · 中台', items: [
    { to: '/midend/dimensions', label: '维度配置中心', icon: Grid3x3 },
    { to: '/midend/charge-items', label: '计费项配置', icon: Layers },
    { to: '/midend/versions', label: '版本管理', icon: GitBranch },
    { to: '/midend/downstream', label: '下游报价池', icon: Database },
  ]},
  { title: '后台配置', items: [
    { to: '/offers', label: 'offer 列表', icon: FileText },
    { to: '/settings', label: '产品/模型/API', icon: Settings },
  ]},
]

export default function Sidebar() {
  return (
    <aside className="w-56 shrink-0 bg-[#1B2333] text-gray-300 flex flex-col">
      <div className="h-14 flex items-center px-5 text-white font-bold text-lg tracking-wide border-b border-white/10">
        bpms
      </div>
      <nav className="flex-1 overflow-y-auto py-3">
        {groups.map((g) => (
          <div key={g.title} className="mb-4">
            <div className="px-5 py-1.5 text-[11px] uppercase tracking-wider text-gray-500">{g.title}</div>
            {g.items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.to === '/quotes'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-5 py-2 text-sm transition-colors ${
                    isActive ? 'bg-brand text-white' : 'hover:bg-white/5 hover:text-white'
                  }`}>
                <it.icon size={16} />{it.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="px-5 py-3 text-[11px] text-gray-500 border-t border-white/10">政策引擎 v1.0 · mock</div>
    </aside>
  )
}
