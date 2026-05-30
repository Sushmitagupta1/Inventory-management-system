import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import api from '../lib/api'
import type { SalesOrder } from '../types'

export default function Sales() {
  const [showForm, setShowForm] = useState(false)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['sales', page],
    queryFn: async () => {
      const { data } = await api.get(`/sales-orders/?page=${page}`)
      return data as { count: number; results: SalesOrder[]; next: string | null; previous: string | null }
    },
  })

  const [form, setForm] = useState({ customer_name: '', customer_email: '', notes: '' })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/sales-orders/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] })
      setShowForm(false); setForm({ customer_name: '', customer_email: '', notes: '' })
    },
  })

  const shipMutation = useMutation({
    mutationFn: async (so: SalesOrder) => {
      const warehouseId = prompt('Enter warehouse ID to ship from:')
      if (!warehouseId) return
      await api.post(`/sales-orders/${so.id}/ship/`, { warehouse_id: Number(warehouseId) })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sales'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sales Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage outgoing orders</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Sales Order</button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Sales Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div><label className="label">Customer Name</label><input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="input" /></div>
              <div><label className="label">Customer Email</label><input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="input" /></div>
              <div><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={3} /></div>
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
              <tr><th className="table-header px-4 py-3">SO #</th><th className="table-header px-4 py-3">Customer</th><th className="table-header px-4 py-3">Date</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3">Total</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((so) => (
                <tr key={so.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm text-slate-900">{so.so_number}</td>
                  <td className="px-4 py-3 text-slate-900">{so.customer_name}</td>
                  <td className="px-4 py-3 text-slate-600">{so.order_date}</td>
                  <td className="px-4 py-3">
                    {so.status === 'delivered' && <span className="badge-green">Delivered</span>}
                    {so.status === 'shipped' && <span className="badge-blue">Shipped</span>}
                    {so.status === 'confirmed' && <span className="badge-yellow">Confirmed</span>}
                    {so.status === 'cancelled' && <span className="badge-red">Cancelled</span>}
                    {so.status === 'draft' && <span className="badge-slate">Draft</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-900">${parseFloat(so.total || '0').toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    {so.status === 'confirmed' && (
                      <button onClick={() => shipMutation.mutate(so)} className="btn-ghost text-xs text-blue-600 hover:text-blue-800 cursor-pointer">Ship</button>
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
