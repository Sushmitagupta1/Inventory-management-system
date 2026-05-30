import { useState } from 'react'
import { FileText, FileSpreadsheet } from 'lucide-react'
import api from '../lib/api'

export default function Reports() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [categoryId, setCategoryId] = useState('')

  const downloadReport = async (type: 'inventory' | 'sales', format: 'pdf' | 'xlsx') => {
    const params = new URLSearchParams()
    params.set('fmt', format)
    if (type === 'inventory') {
      if (warehouseId) params.set('warehouse', warehouseId)
      if (categoryId) params.set('category', categoryId)
    } else {
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
    }
    const response = await api.get(`/reports/${type}/?${params.toString()}`, { responseType: 'blob' })
    const blob = new Blob([response.data])
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${type}-report.${format}`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">Export inventory and sales data</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Inventory Report</h2>
          </div>
          <div className="card-body">
            <div className="space-y-4 mb-6">
              <div>
                <label className="label">Warehouse</label>
                <input value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="input" placeholder="Leave blank for all" />
              </div>
              <div>
                <label className="label">Category</label>
                <input value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input" placeholder="Leave blank for all" />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => downloadReport('inventory', 'pdf')} className="btn-primary"><FileText className="h-4 w-4" /> Download PDF</button>
              <button onClick={() => downloadReport('inventory', 'xlsx')} className="btn-secondary"><FileSpreadsheet className="h-4 w-4" /> Download Excel</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Sales Report</h2>
          </div>
          <div className="card-body">
            <div className="space-y-4 mb-6">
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
            </div>
            <div className="flex gap-3">
              <button onClick={() => downloadReport('sales', 'pdf')} className="btn-primary"><FileText className="h-4 w-4" /> Download PDF</button>
              <button onClick={() => downloadReport('sales', 'xlsx')} className="btn-secondary"><FileSpreadsheet className="h-4 w-4" /> Download Excel</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
