import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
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
      if (payload.id) {
        await api.put(`/products/${payload.id}/`, { ...payload, category: payload.category ? Number(payload.category) : null })
      } else {
        await api.post('/products/', { ...payload, category: payload.category ? Number(payload.category) : null })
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Products</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' }); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm hover:bg-slate-800">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        className="w-full border rounded-md px-3 py-2 mb-4"
      />

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Product</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">SKU</label>
                <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded-md px-3 py-2">
                  <option value="">None</option>
                  {categories?.results.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Price</label>
                <input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Unit</label>
                <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate({ ...form, id: editing?.id })} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">
                {editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-4 py-3 font-medium">SKU</th>
              <th className="text-left px-4 py-3 font-medium">Category</th>
              <th className="text-left px-4 py-3 font-medium">Price</th>
              <th className="text-right px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading...</td></tr>
            ) : data?.results.map((p) => (
              <tr key={p.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{p.name}</td>
                <td className="px-4 py-3 font-mono">{p.sku}</td>
                <td className="px-4 py-3">{p.category_name || '-'}</td>
                <td className="px-4 py-3">${parseFloat(p.price).toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openEdit(p)} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(p.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm text-slate-600 hover:text-slate-900 disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm text-slate-600 hover:text-slate-900 disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
