import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, MapPin } from 'lucide-react'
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
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Warehouses</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage storage locations</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ name: '', location: '' }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Warehouse
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit' : 'New'} Warehouse</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Location</label>
                <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate()} className="btn-primary">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.results.map((w) => (
          <div key={w.id} className="card p-5 hover:shadow-md transition-all duration-200 group">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900">{w.name}</h3>
                {w.location && (
                  <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {w.location}
                  </p>
                )}
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => { setEditing(w); setForm({ name: w.name, location: w.location }); setShowForm(true) }} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => deleteMutation.mutate(w.id)} className="btn-ghost p-1.5 text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        ))}
        {(!data?.results || data.results.length === 0) && (
          <div className="col-span-full text-center py-12 text-slate-400 text-sm">No warehouses found</div>
        )}
      </div>
    </div>
  )
}
