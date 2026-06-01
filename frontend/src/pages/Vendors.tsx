import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search, Star } from 'lucide-react'
import api from '../lib/api'
import type { Vendor } from '../types'

const StarRating = ({ rating, onChange }: { rating: number; onChange?: (v: number) => void }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((i) => (
      <button key={i} type="button" onClick={() => onChange?.(i)} className={`p-0.5 ${onChange ? 'cursor-pointer' : ''}`}>
        <Star className={`h-4 w-4 ${i <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
      </button>
    ))}
  </div>
)

export default function Vendors() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Vendor | null>(null)
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '', rating: 0, is_active: true })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['vendors', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/suppliers/', { params })
      return data as { count: number; results: Vendor[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/suppliers/${editing.id}/`, form)
      else await api.post('/suppliers/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] })
      setShowForm(false); setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '', rating: 0, is_active: true })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/suppliers/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vendors</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage your vendor master</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '', rating: 0, is_active: true }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Vendor
        </button>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search vendors..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-10" />
      </div>
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200"><h2 className="text-lg font-semibold">{editing ? 'Edit' : 'New'} Vendor</h2></div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
                <div><label className="label">GST Number</label><input value={form.gst_number} onChange={(e) => setForm({ ...form, gst_number: e.target.value })} className="input font-mono" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Contact Person</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="input" /></div>
                <div><label className="label">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" /></div>
                <div><label className="label">Active</label><select value={form.is_active ? 'true' : 'false'} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })} className="input"><option value="true">Active</option><option value="false">Inactive</option></select></div>
              </div>
              <div><label className="label">Rating</label><StarRating rating={form.rating} onChange={(v) => setForm({ ...form, rating: v })} /></div>
              <div><label className="label">Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" rows={2} /></div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-3">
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
              <tr><th className="table-header px-4 py-3">Name</th><th className="table-header px-4 py-3">GST</th><th className="table-header px-4 py-3">Contact</th><th className="table-header px-4 py-3">Rating</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium">{v.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{v.gst_number || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{v.contact_person || v.email || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3"><StarRating rating={v.rating} /></td>
                  <td className="px-4 py-3">{v.is_active ? <span className="badge-green">Active</span> : <span className="badge-slate">Inactive</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setEditing(v); setForm({ name: v.name, contact_person: v.contact_person, email: v.email, phone: v.phone, address: v.address, gst_number: v.gst_number, rating: v.rating, is_active: v.is_active }); setShowForm(true) }} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(v.id)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next</button>
        </div>
      </div>
    </div>
  )
}
