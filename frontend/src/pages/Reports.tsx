import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileText, FileSpreadsheet } from 'lucide-react'
import api from '../lib/api'
import type { Source, Outlet } from '../types'

export default function Reports() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sourceId, setSourceId] = useState('')
  const [outletId, setOutletId] = useState('')

  const { data: sources } = useQuery({
    queryKey: ['sources-list'],
    queryFn: async () => {
      const { data } = await api.get('/sources/?page_size=100')
      return data as { results: Source[] }
    },
  })

  const { data: outlets } = useQuery({
    queryKey: ['outlets-list'],
    queryFn: async () => {
      const { data } = await api.get('/outlets/?page_size=100')
      return data as { results: Outlet[] }
    },
  })

  const downloadReport = async (format: 'pdf' | 'xlsx') => {
    const params = new URLSearchParams()
    params.set('fmt', format)
    if (sourceId) params.set('source', sourceId)
    if (outletId) params.set('outlet', outletId)
    if (dateFrom) params.set('date_from', dateFrom)
    if (dateTo) params.set('date_to', dateTo)
    const response = await api.get(`/reports/inventory/?${params.toString()}`, { responseType: 'blob' })
    const blob = new Blob([response.data])
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dispatch-report.${format}`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">Export dispatch data</p>
        </div>
      </div>

      <div className="card max-w-xl">
        <div className="card-header">
          <h2 className="font-semibold text-slate-900">Dispatch Report</h2>
        </div>
        <div className="card-body space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date From</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">Date To</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input" />
            </div>
          </div>
          <div>
            <label className="label">Source</label>
            <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="input">
              <option value="">All Sources</option>
              {sources?.results.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Outlet</label>
            <select value={outletId} onChange={(e) => setOutletId(e.target.value)} className="input">
              <option value="">All Outlets</option>
              {outlets?.results.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => downloadReport('pdf')} className="btn-primary">
              <FileText className="h-4 w-4" /> Download PDF
            </button>
            <button onClick={() => downloadReport('xlsx')} className="btn-secondary">
              <FileSpreadsheet className="h-4 w-4" /> Download Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
