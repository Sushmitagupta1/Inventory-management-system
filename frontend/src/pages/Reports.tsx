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
    const response = await api.get(`/reports/${type}/?${params.toString()}`, {
      responseType: 'blob',
    })
    const blob = new Blob([response.data])
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${type}-report.${format}`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Reports</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Inventory Report</h2>
          <div className="space-y-3 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Warehouse ID (optional)</label>
              <input value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-full border rounded-md px-3 py-2" placeholder="Leave blank for all" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category ID (optional)</label>
              <input value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full border rounded-md px-3 py-2" placeholder="Leave blank for all" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => downloadReport('inventory', 'pdf')} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm hover:bg-slate-800">
              <FileText className="h-4 w-4" /> Download PDF
            </button>
            <button onClick={() => downloadReport('inventory', 'xlsx')} className="flex items-center gap-2 border border-slate-300 px-4 py-2 rounded-md text-sm hover:bg-slate-50">
              <FileSpreadsheet className="h-4 w-4" /> Download Excel
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Sales Report</h2>
          <div className="space-y-3 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date From</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date To</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full border rounded-md px-3 py-2" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => downloadReport('sales', 'pdf')} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm hover:bg-slate-800">
              <FileText className="h-4 w-4" /> Download PDF
            </button>
            <button onClick={() => downloadReport('sales', 'xlsx')} className="flex items-center gap-2 border border-slate-300 px-4 py-2 rounded-md text-sm hover:bg-slate-50">
              <FileSpreadsheet className="h-4 w-4" /> Download Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
