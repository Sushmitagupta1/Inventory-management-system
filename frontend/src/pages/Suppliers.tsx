import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Supplier } from '../types'

export default function Suppliers() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['suppliers', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/suppliers/', { params })
      return data as { count: number; results: Supplier[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/suppliers/${editing.id}/`, form)
      else await api.post('/suppliers/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      setShowForm(false); setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/suppliers/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Suppliers</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '' }); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm">
          <Plus className="h-4 w-4" /> Add Supplier
        </button>
      </div>
      <input type="text" placeholder="Search suppliers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="w-full border rounded-md px-3 py-2 mb-4" />
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Supplier</h2>
            <div className="space-y-3">
              <div><label className="block text-sm font-medium mb-1">Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Contact Person</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} /></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">Name</th><th className="text-left px-4 py-3 font-medium">Contact</th><th className="text-left px-4 py-3 font-medium">Email</th><th className="text-left px-4 py-3 font-medium">Phone</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((s) => (
              <tr key={s.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{s.name}</td><td className="px-4 py-3">{s.contact_person || '-'}</td><td className="px-4 py-3">{s.email || '-'}</td><td className="px-4 py-3">{s.phone || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(s); setForm({ name: s.name, contact_person: s.contact_person, email: s.email, phone: s.phone, address: s.address }); setShowForm(true) }} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(s.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
