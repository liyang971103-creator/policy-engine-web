import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function Layout() {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-canvas">
        <div className="max-w-[1280px] mx-auto px-8 py-7">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
