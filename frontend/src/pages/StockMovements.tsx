import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, ArrowUpDown } from 'lucide-react'
import api from '../lib/api'
import type { StockMovement } from '../types'

const typeColor = (type: string) => {
  const map: Record<string, string> = {
    grn_receive: 'text-emerald-600',
    adjustment: 'text-amber-600',
    transfer: 'text-blue-600',
    sale: 'text-red-600',
    wastage: 'text-orange-600',
    return: 'text-purple-600',
  }
  return map[type] || 'text-slate-600'
}

export default function StockMovements() {
  const [page, setPage] = useState(1)

  const { data } = useQuery({
    queryKey: ['stock-movements', page],
    queryFn: async () => {
      const { data } = await api.get(`/stock-movements/?page=${page}`)
      return data as { count: number; results: StockMovement[]; next: string | null; previous: string | null }
    },
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock Movements</h1>
          <p className="text-sm text-slate-500 mt-0.5">Audit trail of inventory changes</p>
        </div>
      </div>
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Product</th>
                <th className="table-header px-4 py-3">Warehouse</th>
                <th className="table-header px-4 py-3">Type</th>
                <th className="table-header px-4 py-3">Qty Change</th>
                <th className="table-header px-4 py-3">Reference</th>
                <th className="table-header px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(m.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{m.product_name}</td>
                  <td className="px-4 py-3 text-slate-600">{m.warehouse_name}</td>
                  <td className="px-4 py-3"><span className={`font-medium text-xs ${typeColor(m.movement_type)}`}>{m.movement_type.replace('_', ' ')}</span></td>
                  <td className={`px-4 py-3 font-mono font-medium ${m.quantity_change > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {m.quantity_change > 0 ? '+' : ''}{m.quantity_change}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{m.reference_type || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-[200px] truncate">{m.notes || <span className="text-slate-300">—</span>}</td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400"><ArrowUpDown className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No movements recorded</p></td></tr>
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
