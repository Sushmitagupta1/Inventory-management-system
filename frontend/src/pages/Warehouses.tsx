import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Warehouse } from '../types'

export default function Warehouses() {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Warehouse | null>(null)
  const [form, setForm] = useState({ name: '', location: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const { data } = await api.get('/warehouses/?page_size=100')
      return data as { results: Warehouse[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/warehouses/${editing.id}/`, form)
      else await api.post('/warehouses/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] })
      setShowForm(false); setEditing(null); setForm({ name: '', location: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/warehouses/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['warehouses'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Warehouses</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', location: '' }); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm">
          <Plus className="h-4 w-4" /> Add Warehouse
        </button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Warehouse</h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Location</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full border rounded-md px-3 py-2" />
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
            <tr><th className="text-left px-4 py-3 font-medium">Name</th><th className="text-left px-4 py-3 font-medium">Location</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((w) => (
              <tr key={w.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{w.name}</td>
                <td className="px-4 py-3 text-slate-500">{w.location || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(w); setForm({ name: w.name, location: w.location }); setShowForm(true) }} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(w.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
