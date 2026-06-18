import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './layout/Layout'
import { Building, ToastProvider } from './components'
import DimensionCenter from './pages/midend/DimensionCenter'
import ChargeItemConfig from './pages/midend/ChargeItemConfig'
import VersionList from './pages/midend/VersionList'
import VersionEdit from './pages/midend/VersionEdit'
import DownstreamPool from './pages/midend/DownstreamPool'
import QuoteList from './pages/frontend/QuoteList'
import QuoteCreate from './pages/frontend/QuoteCreate'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/quotes" replace />} />
          <Route path="/quotes" element={<QuoteList />} />
          <Route path="/quotes/create" element={<QuoteCreate />} />
          <Route path="/midend/dimensions" element={<DimensionCenter />} />
          <Route path="/midend/charge-items" element={<ChargeItemConfig />} />
          <Route path="/midend/versions" element={<VersionList />} />
          <Route path="/midend/version-edit/:id" element={<VersionEdit />} />
          <Route path="/midend/downstream" element={<DownstreamPool />} />
          <Route path="/offers" element={<Building name="offer 列表" />} />
          <Route path="/settings" element={<Building name="后台配置（产品/模型/API 管理）" />} />
          <Route path="*" element={<Building name="页面未找到" />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}
