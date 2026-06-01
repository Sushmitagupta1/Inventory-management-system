import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import api from '../lib/api'
import type { Factory } from '../types'

export default function Factories() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Factory | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', address: '', manager_name: '', contact: '', capacity: '', is_active: true })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['factories', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/factories/', { params })
      return data as { count: number; results: Factory[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async (payload: typeof form & { id?: number }) => {
      if (payload.id) {
        await api.put(`/factories/${payload.id}/`, payload)
      } else {
        await api.post('/factories/', payload)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factories'] })
      setShowForm(false)
      setEditing(null)
      setForm({ code: '', name: '', address: '', manager_name: '', contact: '', capacity: '', is_active: true })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/factories/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['factories'] }),
  })

  const openEdit = (f: Factory) => {
    setEditing(f)
    setForm({ code: f.code, name: f.name, address: f.address, manager_name: f.manager_name, contact: f.contact, capacity: f.capacity, is_active: f.is_active })
    setShowForm(true)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Factories</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage production facilities</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ code: '', name: '', address: '', manager_name: '', contact: '', capacity: '', is_active: true }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Factory
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search factories..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-10"
        />
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit' : 'New'} Factory</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Code</label>
                  <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="input font-mono" placeholder="THOL" />
                </div>
                <div>
                  <label className="label">Name</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="Thol Factory" />
                </div>
              </div>
              <div>
                <label className="label">Address</label>
                <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Manager</label>
                  <input value={form.manager_name} onChange={(e) => setForm({ ...form, manager_name: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="label">Contact</label>
                  <input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="input" />
                </div>
              </div>
              <div>
                <label className="label">Capacity</label>
                <input value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="input" placeholder="e.g. 5000 kg/day" />
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded border-slate-300" />
                <span className="text-sm text-slate-700">Active</span>
              </label>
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
                <th className="table-header px-4 py-3">Code</th>
                <th className="table-header px-4 py-3">Name</th>
                <th className="table-header px-4 py-3">Manager</th>
                <th className="table-header px-4 py-3">Contact</th>
                <th className="table-header px-4 py-3">Capacity</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">Loading...</td></tr>
              ) : data?.results.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-slate-900">{f.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{f.name}</td>
                  <td className="px-4 py-3 text-slate-600">{f.manager_name || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{f.contact || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{f.capacity || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3">{f.is_active ? <span className="status-active">Active</span> : <span className="status-inactive">Inactive</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(f)} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(f.id)} className="btn-ghost p-1.5 text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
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
