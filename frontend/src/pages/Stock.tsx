import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Filter } from 'lucide-react'
import api from '../lib/api'
import type { Stock, Warehouse } from '../types'

export default function StockPage() {
  const [warehouseFilter, setWarehouseFilter] = useState('')
  const [adjustModal, setAdjustModal] = useState<Stock | null>(null)
  const [adjustQty, setAdjustQty] = useState(0)
  const queryClient = useQueryClient()

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const { data } = await api.get('/warehouses/?page_size=100')
      return data as { results: Warehouse[] }
    },
  })

  const { data } = useQuery({
    queryKey: ['stock', warehouseFilter],
    queryFn: async () => {
      const params: Record<string, string> = { page_size: '200' }
      if (warehouseFilter) params.warehouse = warehouseFilter
      const { data } = await api.get('/stock/', { params })
      return data as { results: Stock[] }
    },
  })

  const adjustMutation = useMutation({
    mutationFn: async () => {
      if (!adjustModal) return
      await api.patch(`/stock/${adjustModal.id}/adjust/`, { quantity: adjustQty, reason: 'Manual adjustment' })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] })
      setAdjustModal(null); setAdjustQty(0)
    },
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock</h1>
          <p className="text-sm text-slate-500 mt-0.5">Monitor and adjust inventory levels</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} className="input w-auto">
            <option value="">All Warehouses</option>
            {warehouses?.results.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
      </div>

      {adjustModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Adjust Stock</h2>
            </div>
            <div className="p-6">
              <div className="mb-4 p-3 rounded-lg bg-slate-50">
                <p className="font-medium text-slate-900">{adjustModal.product_name}</p>
                <p className="text-sm text-slate-500 mt-0.5">Current: {adjustModal.quantity} &middot; Reorder: {adjustModal.reorder_level}</p>
              </div>
              <div>
                <label className="label">Change Quantity (negative to reduce)</label>
                <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(Number(e.target.value))} className="input" placeholder="e.g. 10 or -5" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setAdjustModal(null)} className="btn-secondary">Cancel</button>
              <button onClick={() => adjustMutation.mutate()} className="btn-primary">Adjust</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="table-header px-4 py-3">Product</th><th className="table-header px-4 py-3">SKU</th><th className="table-header px-4 py-3">Warehouse</th><th className="table-header px-4 py-3">Quantity</th><th className="table-header px-4 py-3">Reorder</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((s) => (
                <tr key={s.id} className={`hover:bg-slate-50 transition-colors ${s.quantity <= s.reorder_level ? 'bg-red-50/50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.product_name}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{s.product_sku}</td>
                  <td className="px-4 py-3 text-slate-600">{s.warehouse_name}</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${s.quantity <= s.reorder_level ? 'text-red-600' : 'text-slate-900'}`}>{s.quantity}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.reorder_level}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setAdjustModal(s); setAdjustQty(0) }} className="btn-ghost text-xs cursor-pointer">Adjust</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
