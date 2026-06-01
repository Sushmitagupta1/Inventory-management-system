import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Eye } from 'lucide-react'
import api from '../lib/api'
import type { Transfer, Warehouse, Factory, Product } from '../types'

export default function Transfers() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showDetail, setShowDetail] = useState<Transfer | null>(null)
  const [form, setForm] = useState({ source_warehouse: '', destination_factory: '', notes: '', items: [{ product: '', quantity: 0 }] })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['transfers', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/transfers/', { params })
      return data as { count: number; results: Transfer[]; next: string | null; previous: string | null }
    },
  })

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses-list'],
    queryFn: async () => {
      const { data } = await api.get('/warehouses/?page_size=100')
      return data as { results: Warehouse[] }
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

  const mutation = useMutation({
    mutationFn: async (payload: typeof form) => {
      await api.post('/transfers/', {
        source_warehouse: Number(payload.source_warehouse),
        destination_factory: Number(payload.destination_factory),
        notes: payload.notes,
        items: payload.items.map(i => ({ product: Number(i.product), quantity: Number(i.quantity) })),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transfers'] })
      setShowForm(false)
      setForm({ source_warehouse: '', destination_factory: '', notes: '', items: [{ product: '', quantity: 0 }] })
    },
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
          <h1 className="text-2xl font-bold text-slate-900">Transfers</h1>
          <p className="text-sm text-slate-500 mt-0.5">Transfer stock between warehouses and factories</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Transfer
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search transfers..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-10"
        />
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-2xl">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Transfer</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Source Warehouse</label>
                  <select value={form.source_warehouse} onChange={(e) => setForm({ ...form, source_warehouse: e.target.value })} className="input">
                    <option value="">Select...</option>
                    {warehouses?.results.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Destination Factory</label>
                  <select value={form.destination_factory} onChange={(e) => setForm({ ...form, destination_factory: e.target.value })} className="input">
                    <option value="">Select...</option>
                    {factories?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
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
                    <select value={item.product} onChange={(e) => updateItem(idx, 'product', e.target.value)} className="input flex-1">
                      <option value="">Select product...</option>
                      {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                    </select>
                    <input type="number" placeholder="Qty" value={item.quantity || ''} onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))} className="input w-24" min={1} />
                    <button onClick={() => removeItem(idx)} className="btn-ghost p-1.5 text-red-500">✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate(form)} className="btn-primary">Create Transfer</button>
            </div>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Transfer {showDetail.transfer_number}</h2>
            </div>
            <div className="p-6 space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-500">From:</span> <span className="font-medium">{showDetail.source_warehouse_name}</span></div>
                <div><span className="text-slate-500">To:</span> <span className="font-medium">{showDetail.destination_factory_name}</span></div>
                <div><span className="text-slate-500">Created:</span> <span>{new Date(showDetail.created_at).toLocaleDateString()}</span></div>
                <div><span className="text-slate-500">By:</span> <span>{showDetail.created_by_name}</span></div>
              </div>
              {showDetail.notes && <p className="text-sm text-slate-600">{showDetail.notes}</p>}
              <table className="w-full text-sm mt-2">
                <thead className="bg-slate-50">
                  <tr><th className="table-header px-3 py-2">Product</th><th className="table-header px-3 py-2">Qty</th><th className="table-header px-3 py-2">Batch</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {showDetail.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2">{item.product_name}</td>
                      <td className="px-3 py-2">{item.quantity}</td>
                      <td className="px-3 py-2 font-mono">{item.batch_number || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
              <button onClick={() => setShowDetail(null)} className="btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Transfer #</th>
                <th className="table-header px-4 py-3">From</th>
                <th className="table-header px-4 py-3">To</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400">Loading...</td></tr>
              ) : data?.results.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{t.transfer_number}</td>
                  <td className="px-4 py-3 text-slate-600">{t.source_warehouse_name}</td>
                  <td className="px-4 py-3 text-slate-600">{t.destination_factory_name}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(t.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setShowDetail(t)} className="btn-ghost p-1.5"><Eye className="h-4 w-4" /></button>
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
