import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, CheckCircle, XCircle, Search } from 'lucide-react'

import api from '../lib/api'
import type { OutletOrder, Source, Outlet, Product } from '../types'

const STATUS_COLORS: Record<string, string> = {
  pending: 'badge-yellow',
  accepted: 'badge-blue',
  processing: 'badge-indigo',
  out_for_delivery: 'badge-orange',
  delivered: 'badge-green',
  cancelled: 'badge-red',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  processing: 'Processing',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export default function OutletOrders() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ source: '', outlet: '', notes: '', items: [{ product: '', quantity: 0 }] })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['outlet-orders', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/outlet-orders/', { params })
      return data as { count: number; results: OutletOrder[]; next: string | null; previous: string | null }
    },
  })

  const { data: sources } = useQuery({
    queryKey: ['sources-list'],
    queryFn: async () => {
      const { data } = await api.get('/sources/?page_size=100')
      return data as { results: Source[] }
    },
  })

  const { data: outlets } = useQuery({
    queryKey: ['outlets-list'],
    queryFn: async () => {
      const { data } = await api.get('/outlets/?page_size=100')
      return data as { results: Outlet[] }
    },
  })

  const { data: products } = useQuery({
    queryKey: ['products-list'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=100')
      return data as { results: Product[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const productMap = Object.fromEntries((products?.results || []).map(p => [p.id, p]))
      await api.post('/outlet-orders/', {
        source: Number(form.source),
        outlet: Number(form.outlet),
        notes: form.notes,
        items: form.items.map(i => ({
          product: Number(i.product),
          quantity: Number(i.quantity),
          unit_price: String(productMap[Number(i.product)]?.price || 0),
        })),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outlet-orders'] })
      setShowForm(false)
      setForm({ source: '', outlet: '', notes: '', items: [{ product: '', quantity: 0 }] })
    },
  })

  const workflowMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: string }) => {
      await api.post(`/outlet-orders/${id}/${action}/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outlet-orders'] }),
  })

  const addItem = () => setForm({ ...form, items: [...form.items, { product: '', quantity: 0 }] })
  const updateItem = (i: number, key: string, val: string | number) => {
    const items = [...form.items]
    items[i] = { ...items[i], [key]: val }
    setForm({ ...form, items })
  }
  const removeItem = (i: number) => {
    if (form.items.length === 1) return
    setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Outlet Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Outlets place orders to sources</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Order
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search orders..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-10"
        />
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-2xl">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Outlet Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Source</label>
                  <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input">
                    <option value="">Select source...</option>
                    {sources?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Outlet</label>
                  <select value={form.outlet} onChange={(e) => setForm({ ...form, outlet: e.target.value })} className="input">
                    <option value="">Select outlet...</option>
                    {outlets?.results.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={2} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label !mb-0">Items</label>
                  <button onClick={addItem} className="btn-secondary text-xs">+ Add Item</button>
                </div>
                {form.items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <select value={item.product} onChange={(e) => updateItem(idx, 'product', e.target.value)} className="input flex-[2]">
                      <option value="">Select product...</option>
                      {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                    </select>
                    <input type="number" placeholder="Qty" value={item.quantity || ''} onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))} className="input w-20" min={1} />
                    <button onClick={() => removeItem(idx)} className="btn-ghost p-1.5 text-red-500">✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Create Order</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Order #</th>
                <th className="table-header px-4 py-3">Outlet</th>
                <th className="table-header px-4 py-3">Source</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Items</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{o.order_number}</td>
                  <td className="px-4 py-3 text-slate-600">{o.outlet_name}</td>
                  <td className="px-4 py-3 text-slate-600">{o.source_name}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(o.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-slate-600">{o.items?.length || 0} items</td>
                  <td className="px-4 py-3"><span className={STATUS_COLORS[o.status] || 'badge-slate'}>{STATUS_LABELS[o.status]}</span></td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'pending' && (
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'accept' })} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-green-600" title="Accept">
                          <CheckCircle className="h-3.5 w-3.5" /> Accept
                        </button>
                        <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'cancel' })} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-red-500" title="Cancel">
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                    {o.status === 'accepted' && (
                      <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'process' })} className="btn-ghost p-1.5 text-xs text-indigo-600">
                        Prepare
                      </button>
                    )}
                    {o.status === 'processing' && (
                      <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'out_for_delivery' })} className="btn-ghost p-1.5 text-xs text-orange-600">
                        Out for Delivery
                      </button>
                    )}
                    {o.status === 'out_for_delivery' && (
                      <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'mark_delivered' })} className="btn-ghost p-1.5 text-xs text-green-600">
                        Delivered
                      </button>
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
