import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Layers } from 'lucide-react'
import api from '../lib/api'
import type { StockBatch } from '../types'

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    available: 'badge-green',
    reserved: 'badge-blue',
    damaged: 'badge-red',
    expired: 'badge-slate',
  }
  return <span className={map[status] || 'badge-slate'}>{status}</span>
}

export default function StockBatches() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { data } = useQuery({
    queryKey: ['stock-batches', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/stock-batches/', { params })
      return data as { count: number; results: StockBatch[]; next: string | null; previous: string | null }
    },
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock Batches</h1>
          <p className="text-sm text-slate-500 mt-0.5">Batch-wise inventory tracking</p>
        </div>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search batch number or product..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-10" />
      </div>
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Product</th>
                <th className="table-header px-4 py-3">SKU</th>
                <th className="table-header px-4 py-3">Batch #</th>
                <th className="table-header px-4 py-3">Warehouse</th>
                <th className="table-header px-4 py-3">Qty</th>
                <th className="table-header px-4 py-3">Cost</th>
                <th className="table-header px-4 py-3">Expiry</th>
                <th className="table-header px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">{b.product_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{b.product_sku}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{b.batch_number || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{b.warehouse_name}</td>
                  <td className="px-4 py-3 font-medium">{b.quantity}</td>
                  <td className="px-4 py-3 text-slate-600">${parseFloat(b.cost_price || '0').toFixed(2)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{b.expiry_date || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3">{statusBadge(b.status)}</td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-400"><Layers className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No batches found</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next</button>
        </div>
      </div>
    </div>
  )
}
