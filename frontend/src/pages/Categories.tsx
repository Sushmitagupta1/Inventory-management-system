import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Category } from '../types'

export default function Categories() {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [parent, setParent] = useState('')
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/categories/?page_size=100')
      return data as { results: Category[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = { name, parent: parent ? Number(parent) : null }
      if (editing) await api.put(`/categories/${editing.id}/`, payload)
      else await api.post('/categories/', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setShowForm(false); setEditing(null); setName(''); setParent('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/categories/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
          <p className="text-sm text-slate-500 mt-0.5">Organize products into categories</p>
        </div>
        <button onClick={() => { setEditing(null); setName(''); setParent(''); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit' : 'New'} Category</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
              </div>
              <div>
                <label className="label">Parent Category</label>
                <select value={parent} onChange={(e) => setParent(e.target.value)} className="input">
                  <option value="">None (top-level)</option>
                  {data?.results.filter((c) => !c.parent || c.id === editing?.id).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate()} className="btn-primary">{editing ? 'Update' : 'Create'}</button>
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
                <th className="table-header px-4 py-3">Parent</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-500">{data.results.find((p) => p.id === c.parent)?.name || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setEditing(c); setName(c.name); setParent(String(c.parent || '')); setShowForm(true) }} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(c.id)} className="btn-ghost p-1.5 text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
