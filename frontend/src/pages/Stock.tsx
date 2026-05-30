import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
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
      setAdjustModal(null)
      setAdjustQty(0)
    },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Stock</h1>
      <div className="mb-4">
        <select value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} className="border rounded-md px-3 py-2">
          <option value="">All Warehouses</option>
          {warehouses?.results.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      {adjustModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Adjust Stock: {adjustModal.product_name}</h2>
            <p className="text-sm text-slate-500 mb-4">Current: {adjustModal.quantity} | Reorder: {adjustModal.reorder_level}</p>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Change Quantity (use negative to reduce)</label>
              <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(Number(e.target.value))} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setAdjustModal(null)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => adjustMutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">Adjust</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">Product</th><th className="text-left px-4 py-3 font-medium">SKU</th><th className="text-left px-4 py-3 font-medium">Warehouse</th><th className="text-left px-4 py-3 font-medium">Quantity</th><th className="text-left px-4 py-3 font-medium">Reorder</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((s) => (
              <tr key={s.id} className={`border-t hover:bg-slate-50 ${s.quantity <= s.reorder_level ? 'bg-red-50' : ''}`}>
                <td className="px-4 py-3">{s.product_name}</td>
                <td className="px-4 py-3 font-mono">{s.product_sku}</td>
                <td className="px-4 py-3">{s.warehouse_name}</td>
                <td className="px-4 py-3 font-medium">{s.quantity}</td>
                <td className="px-4 py-3">{s.reorder_level}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setAdjustModal(s); setAdjustQty(0) }} className="text-sm text-blue-600 hover:underline">Adjust</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
