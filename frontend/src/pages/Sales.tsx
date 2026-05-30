import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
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
      setShowForm(false)
      setForm({ customer_name: '', customer_email: '', notes: '' })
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Sales Orders</h1>
        <button onClick={() => setShowForm(true)} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm">New Sales Order</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">New Sales Order</h2>
            <div className="space-y-3">
              <div><label className="block text-sm font-medium mb-1">Customer Name</label><input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Customer Email</label><input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} /></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">SO #</th><th className="text-left px-4 py-3 font-medium">Customer</th><th className="text-left px-4 py-3 font-medium">Date</th><th className="text-left px-4 py-3 font-medium">Status</th><th className="text-left px-4 py-3 font-medium">Total</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((so) => (
              <tr key={so.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3 font-mono">{so.so_number}</td>
                <td className="px-4 py-3">{so.customer_name}</td>
                <td className="px-4 py-3">{so.order_date}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                    so.status === 'delivered' ? 'bg-green-100 text-green-800' :
                    so.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                    so.status === 'confirmed' ? 'bg-yellow-100 text-yellow-800' :
                    so.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>{so.status}</span>
                </td>
                <td className="px-4 py-3">${parseFloat(so.total || '0').toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  {so.status === 'confirmed' && (
                    <button onClick={() => shipMutation.mutate(so)} className="text-sm text-blue-600 hover:underline">Ship</button>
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
