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
      setShowForm(false)
      setEditing(null)
      setName('')
      setParent('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/categories/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Categories</h1>
        <button onClick={() => { setEditing(null); setName(''); setParent(''); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm">
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Category</h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Parent Category</label>
              <select value={parent} onChange={(e) => setParent(e.target.value)} className="w-full border rounded-md px-3 py-2">
                <option value="">None (top-level)</option>
                {data?.results.filter((c) => !c.parent || c.id === editing?.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-4 py-3 font-medium">Parent</th>
              <th className="text-right px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.results.map((c) => (
              <tr key={c.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3 text-slate-500">{data.results.find((p) => p.id === c.parent)?.name || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(c); setName(c.name); setParent(String(c.parent || '')); setShowForm(true) }} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(c.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
