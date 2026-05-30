import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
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
      await api.post('/purchase-orders/', { supplier: Number(form.supplier), notes: form.notes })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] })
      setShowForm(false); setForm({ supplier: '', notes: '' })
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
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchase Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage incoming inventory</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Purchase Order</button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Purchase Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Supplier</label>
                <select value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="input">
                  <option value="">Select supplier...</option>
                  {suppliers?.results.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={3} />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="table-header px-4 py-3">PO #</th><th className="table-header px-4 py-3">Supplier</th><th className="table-header px-4 py-3">Date</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3">Total</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm text-slate-900">{po.po_number}</td>
                  <td className="px-4 py-3 text-slate-900">{po.supplier_name}</td>
                  <td className="px-4 py-3 text-slate-600">{po.order_date}</td>
                  <td className="px-4 py-3">
                    {po.status === 'received' && <span className="badge-green">Received</span>}
                    {po.status === 'submitted' && <span className="badge-blue">Submitted</span>}
                    {po.status === 'cancelled' && <span className="badge-red">Cancelled</span>}
                    {po.status === 'draft' && <span className="badge-slate">Draft</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-900">${parseFloat(po.total || '0').toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    {po.status === 'submitted' && (
                      <button onClick={() => receiveMutation.mutate(po)} className="btn-ghost text-xs text-emerald-600 hover:text-emerald-800 cursor-pointer">Receive</button>
                    )}
                  </td>
                </tr>
              ))}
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
