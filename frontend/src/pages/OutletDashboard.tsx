import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, XCircle, FileText, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import type { OutletOrder, Factory, Product } from '../types'

const STATUS_COLORS: Record<string, string> = {
  pending: 'badge-yellow',
  accepted: 'badge-blue',
  delivered: 'badge-green',
  cancelled: 'badge-red',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

export default function OutletDashboard() {
  const token = localStorage.getItem('access_token')
  const claims = token ? decodeToken(token) : null
  const outletName = claims?.outlet_name || ''
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [invoiceHtml, setInvoiceHtml] = useState<string | null>(null)
  const [form, setForm] = useState({ factory: '', notes: '', items: [{ product: '', quantity: 0, unit_price: '' }] })
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: profile } = useQuery({
    queryKey: ['portal-profile'],
    queryFn: async () => {
      const { data } = await api.get('/portal/profile/')
      return data as { outlet_name: string; outlet_address: string; outlet_contact: string }
    },
  })

  const { data: ordersData } = useQuery({
    queryKey: ['portal-orders', page],
    queryFn: async () => {
      const { data } = await api.get(`/portal/orders/?page=${page}`)
      return data as { count: number; results: OutletOrder[]; next: string | null; previous: string | null }
    },
  })

  const { data: factories } = useQuery({
    queryKey: ['factories-list'],
    queryFn: async () => {
      const { data } = await api.get('/factories/?page_size=100')
      return data as { results: Factory[] }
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
      await api.post('/portal/orders/', {
        factory: Number(form.factory),
        notes: form.notes,
        items: form.items.map(i => ({
          product: Number(i.product),
          quantity: Number(i.quantity),
          unit_price: String(i.unit_price),
        })),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-orders'] })
      setShowForm(false)
      setForm({ factory: '', notes: '', items: [{ product: '', quantity: 0, unit_price: '' }] })
    },
  })

  const cancelMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/portal/orders/${id}/cancel/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['portal-orders'] }),
  })

  const fetchInvoice = async (id: number) => {
    const { data } = await api.get(`/portal/orders/${id}/invoice/`, { responseType: 'text' })
    setInvoiceHtml(data as string)
  }

  const addItem = () => setForm({ ...form, items: [...form.items, { product: '', quantity: 0, unit_price: '' }] })
  const updateItem = (i: number, key: string, val: string | number) => {
    const items = [...form.items]
    items[i] = { ...items[i], [key]: val }
    setForm({ ...form, items })
  }
  const removeItem = (i: number) => {
    if (form.items.length === 1) return
    setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) })
  }

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    navigate('/login')
  }

  return (
    <div className="max-w-5xl mx-auto p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{outletName}</h1>
          {profile && (
            <p className="text-sm text-slate-500 mt-0.5">
              {profile.outlet_address} &middot; {profile.outlet_contact}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Order
          </button>
          <button onClick={handleLogout} className="btn-ghost p-2 text-slate-500" title="Logout">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-xl">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Factory</label>
                <select value={form.factory} onChange={(e) => setForm({ ...form, factory: e.target.value })} className="input">
                  <option value="">Select factory...</option>
                  {factories?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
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
                    <input type="number" step="0.01" placeholder="Price" value={item.unit_price || ''} onChange={(e) => updateItem(idx, 'unit_price', e.target.value)} className="input w-24" min={0} />
                    <button onClick={() => removeItem(idx)} className="btn-ghost p-1.5 text-red-500">✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Place Order</button>
            </div>
          </div>
        </div>
      )}

      {invoiceHtml && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setInvoiceHtml(null)}>
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-200 px-4 py-2 flex justify-end">
              <button onClick={() => setInvoiceHtml(null)} className="btn-ghost text-sm">Close</button>
            </div>
            <iframe srcDoc={invoiceHtml} className="w-full h-[80vh]" title="Invoice" />
          </div>
        </div>
      )}

      <div className="card">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-700">My Orders</h2>
        </div>
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Order #</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Items</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ordersData?.results.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{o.order_number}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(o.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-slate-600">{o.items?.length || 0} items</td>
                  <td className="px-4 py-3"><span className={STATUS_COLORS[o.status] || 'badge-slate'}>{STATUS_LABELS[o.status]}</span></td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'pending' && (
                      <button onClick={() => cancelMutation.mutate(o.id)} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-red-500 ml-auto" title="Cancel">
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                    {o.status === 'delivered' && (
                      <button onClick={() => fetchInvoice(o.id)} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-blue-600 ml-auto" title="Invoice">
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
          <button disabled={!ordersData?.previous} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!ordersData?.next} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next</button>
        </div>
      </div>
    </div>
  )
}
