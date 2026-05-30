import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { PurchaseOrder, Supplier } from '../types'

export default function Purchases() {
  const [showForm, setShowForm] = useState(false)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['purchases', page],
    queryFn: async () => {
      const { data } = await api.get(`/purchase-orders/?page=${page}`)
      return data as { count: number; results: PurchaseOrder[]; next: string | null; previous: string | null }
    },
  })

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers-list'],
    queryFn: async () => {
      const { data } = await api.get('/suppliers/?page_size=100')
      return data as { results: Supplier[] }
    },
  })

  const [form, setForm] = useState({ supplier: '', notes: '' })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/purchase-orders/', {
        supplier: Number(form.supplier),
        notes: form.notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] })
      setShowForm(false)
      setForm({ supplier: '', notes: '' })
    },
  })

  const receiveMutation = useMutation({
    mutationFn: async (po: PurchaseOrder) => {
      const warehouseId = prompt('Enter warehouse ID to receive into:')
      if (!warehouseId) return
      await api.post(`/purchase-orders/${po.id}/receive/`, { warehouse_id: Number(warehouseId) })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchases'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Purchase Orders</h1>
        <button onClick={() => setShowForm(true)} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm">New Purchase Order</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <h2 className="text-lg font-bold mb-4">New Purchase Order</h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Supplier</label>
              <select value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="w-full border rounded-md px-3 py-2">
                <option value="">Select supplier...</option>
                {suppliers?.results.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">PO #</th><th className="text-left px-4 py-3 font-medium">Supplier</th><th className="text-left px-4 py-3 font-medium">Date</th><th className="text-left px-4 py-3 font-medium">Status</th><th className="text-left px-4 py-3 font-medium">Total</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((po) => (
              <tr key={po.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3 font-mono">{po.po_number}</td>
                <td className="px-4 py-3">{po.supplier_name}</td>
                <td className="px-4 py-3">{po.order_date}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                    po.status === 'received' ? 'bg-green-100 text-green-800' :
                    po.status === 'submitted' ? 'bg-blue-100 text-blue-800' :
                    po.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>{po.status}</span>
                </td>
                <td className="px-4 py-3">${parseFloat(po.total || '0').toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  {po.status === 'submitted' && (
                    <button onClick={() => receiveMutation.mutate(po)} className="text-sm text-green-600 hover:underline">Receive</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
