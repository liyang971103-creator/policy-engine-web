import React from 'react'
import { PageHeader, Tabs } from '@/components'
import PoolList from './PoolList'
import SingleEntry from './SingleEntry'
import ImportPreview from './ImportPreview'

export default function DownstreamPool() {
  const [tab, setTab] = React.useState('list')
  return (
    <div>
      <PageHeader title="下游报价池" desc="sea of records · 字段固定、线下按月导入、线上日-日生效（不做表单设计器）" />
      <div className="mb-4"><Tabs active={tab} onChange={setTab}
        tabs={[{ key: 'list', label: '列表' }, { key: 'single', label: '单条录入' }, { key: 'import', label: '导入预览' }]} /></div>
      {tab === 'list' && <PoolList />}
      {tab === 'single' && <SingleEntry onSaved={() => setTab('list')} />}
      {tab === 'import' && <ImportPreview />}
    </div>
  )
}
