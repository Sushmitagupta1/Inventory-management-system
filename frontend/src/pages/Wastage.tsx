import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import api from '../lib/api'
import type { Wastage, Factory, Product } from '../types'

const REASON_LABELS: Record<string, string> = {
  production_waste: 'Production Waste',
  damage: 'Damage',
  expired: 'Expired',
  lost: 'Lost',
  returned: 'Returned',
}

export default function WastagePage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ factory: '', product: '', quantity: 0, reason: 'damage', notes: '' })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['wastage', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/wastage/', { params })
      return data as { count: number; results: Wastage[]; next: string | null; previous: string | null }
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
      await api.post('/wastage/', {
        factory: Number(payload.factory),
        product: Number(payload.product),
        quantity: Number(payload.quantity),
        reason: payload.reason,
        notes: payload.notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wastage'] })
      setShowForm(false)
      setForm({ factory: '', product: '', quantity: 0, reason: 'damage', notes: '' })
    },
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Wastage</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track production waste and product losses</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Record Wastage
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search wastage records..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-10"
        />
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-md">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Record Wastage</h2>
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
                <label className="label">Product</label>
                <select value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} className="input">
                  <option value="">Select product...</option>
                  {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Quantity</label>
                  <input type="number" min={1} value={form.quantity || ''} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="input" />
                </div>
                <div>
                  <label className="label">Reason</label>
                  <select value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="input">
                    {Object.entries(REASON_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={2} />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate(form)} className="btn-primary">Record</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Wastage #</th>
                <th className="table-header px-4 py-3">Factory</th>
                <th className="table-header px-4 py-3">Product</th>
                <th className="table-header px-4 py-3">Qty</th>
                <th className="table-header px-4 py-3">Reason</th>
                <th className="table-header px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400">Loading...</td></tr>
              ) : data?.results.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{w.wastage_number}</td>
                  <td className="px-4 py-3 text-slate-600">{w.factory_name}</td>
                  <td className="px-4 py-3 text-slate-600">{w.product_name}</td>
                  <td className="px-4 py-3 font-medium text-red-600">-{w.quantity}</td>
                  <td className="px-4 py-3"><span className="badge">{REASON_LABELS[w.reason] || w.reason}</span></td>
                  <td className="px-4 py-3 text-slate-600">{w.date}</td>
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
