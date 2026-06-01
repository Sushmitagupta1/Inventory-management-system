import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Package } from 'lucide-react'
import api from '../lib/api'
import type { GRN } from '../types'

export default function GRNList() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { data } = useQuery({
    queryKey: ['grns', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/grns/', { params })
      return data as { count: number; results: GRN[]; next: string | null; previous: string | null }
    },
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Goods Receipt Notes</h1>
          <p className="text-sm text-slate-500 mt-0.5">Record of received inventory</p>
        </div>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search GRN number or PO number..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-10" />
      </div>
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">GRN #</th>
                <th className="table-header px-4 py-3">PO #</th>
                <th className="table-header px-4 py-3">Warehouse</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Items</th>
                <th className="table-header px-4 py-3">Created By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((grn) => (
                <tr key={grn.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm font-medium">{grn.grn_number}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{grn.po_number}</td>
                  <td className="px-4 py-3 text-slate-700">{grn.warehouse_name}</td>
                  <td className="px-4 py-3 text-slate-600">{grn.received_date}</td>
                  <td className="px-4 py-3">{grn.items.length} items</td>
                  <td className="px-4 py-3 text-slate-600">{grn.created_by_name}</td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400"><Package className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No GRNs yet</p></td></tr>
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
