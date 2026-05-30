import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import api from '../lib/api'
import type { Product, Category } from '../types'

export default function Products() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/products/', { params })
      return data as { count: number; results: Product[]; next: string | null; previous: string | null }
    },
  })

  const { data: categories } = useQuery({
    queryKey: ['categories-list'],
    queryFn: async () => {
      const { data } = await api.get('/categories/?page_size=100')
      return data as { results: Category[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async (payload: typeof form & { id?: number }) => {
      const body = { ...payload, category: payload.category ? Number(payload.category) : null }
      if (payload.id) {
        await api.put(`/products/${payload.id}/`, body)
      } else {
        await api.post('/products/', body)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setShowForm(false)
      setEditing(null)
      setForm({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/products/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  })

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({ name: p.name, sku: p.sku, description: p.description, unit: p.unit, price: p.price, category: String(p.category || '') })
    setShowForm(true)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage your product catalog</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-10"
        />
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit' : 'New'} Product</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">SKU</label>
                <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input font-mono" />
              </div>
              <div>
                <label className="label">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input">
                  <option value="">None</option>
                  {categories?.results.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Price</label>
                  <input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Unit</label>
                  <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="input" />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={3} />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate({ ...form, id: editing?.id })} className="btn-primary">
                {editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Name</th>
                <th className="table-header px-4 py-3">SKU</th>
                <th className="table-header px-4 py-3">Category</th>
                <th className="table-header px-4 py-3">Price</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400">Loading...</td></tr>
              ) : data?.results.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{p.sku}</td>
                  <td className="px-4 py-3 text-slate-600">{p.category_name || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-900">${parseFloat(p.price).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(p)} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(p.id)} className="btn-ghost p-1.5 text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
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
