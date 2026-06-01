import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Send, CheckCircle, Truck, Package, FileDown } from 'lucide-react'
import api from '../lib/api'
import type { PurchaseOrder, Supplier } from '../types'

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'badge-slate' },
  pending_approval: { label: 'Pending Approval', className: 'badge-yellow' },
  approved: { label: 'Approved', className: 'badge-blue' },
  ordered: { label: 'Ordered', className: 'badge-indigo' },
  partially_received: { label: 'Partially Received', className: 'badge-purple' },
  completed: { label: 'Completed', className: 'badge-green' },
  cancelled: { label: 'Cancelled', className: 'badge-red' },
}

export default function Purchases() {
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ supplier: '', notes: '', expected_delivery_date: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['purchases', page],
    queryFn: async () => {
      const { data } = await api.get(`/purchase-orders/?page=${page}`)
      return data as { count: number; results: PurchaseOrder[]; next: string | null; previous: string | null }
    },
  })

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers-list'],
    queryFn: async () => {
      const { data } = await api.get('/suppliers/?page_size=100')
      return data as { results: Supplier[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = { supplier: Number(form.supplier), notes: form.notes }
      if (form.expected_delivery_date) payload.expected_delivery_date = form.expected_delivery_date
      await api.post('/purchase-orders/', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] })
      setShowForm(false)
      setForm({ supplier: '', notes: '', expected_delivery_date: '' })
    },
  })

  const workflowMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: string }) => {
      await api.post(`/purchase-orders/${id}/${action}/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchases'] }),
  })

  const receiveMutation = useMutation({
    mutationFn: async (id: number) => {
      const warehouseId = prompt('Enter warehouse ID to receive into:')
      if (!warehouseId) return Promise.reject()
      await api.post(`/purchase-orders/${id}/receive/`, { warehouse_id: Number(warehouseId) })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchases'] }),
  })

  const StatusBadge = ({ status }: { status: string }) => {
    const s = STATUS_MAP[status] || { label: status, className: 'badge-slate' }
    return <span className={s.className}>{s.label}</span>
  }

  const WorkflowButtons = ({ po }: { po: PurchaseOrder }) => {
    const btns: { label: string; icon: React.ReactNode; action?: string; onClick?: () => void }[] = []

    if (po.status === 'draft') {
      btns.push({ label: 'Submit', icon: <Send className="h-3.5 w-3.5" />, action: 'submit' })
    }
    if (po.status === 'pending_approval') {
      btns.push({ label: 'Approve', icon: <CheckCircle className="h-3.5 w-3.5" />, action: 'approve' })
    }
    if (po.status === 'approved') {
      btns.push({ label: 'Order', icon: <Truck className="h-3.5 w-3.5" />, action: 'order' })
    }
    if (po.status === 'ordered' || po.status === 'partially_received') {
      btns.push({ label: 'Receive', icon: <Package className="h-3.5 w-3.5" />, onClick: () => receiveMutation.mutate(po.id) })
    }
    if (po.status !== 'draft') {
      btns.push({
        label: 'PDF',
        icon: <FileDown className="h-3.5 w-3.5" />,
        onClick: () => window.open(`${api.defaults.baseURL}/purchase-orders/${po.id}/pdf/`, '_blank'),
      })
    }

    return (
      <div className="flex gap-1 justify-end">
        {btns.map((b) => (
          <button
            key={b.label}
            onClick={() => b.onClick?.() || workflowMutation.mutate({ id: po.id, action: b.action! })}
            className="btn-ghost p-1.5 text-xs flex items-center gap-1"
            title={b.label}
          >
            {b.icon}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchase Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage incoming inventory with approval workflow</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Purchase Order</button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Purchase Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Supplier</label>
                <select value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="input">
                  <option value="">Select supplier...</option>
                  {suppliers?.results.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Expected Delivery Date</label>
                <input type="date" value={form.expected_delivery_date} onChange={(e) => setForm({ ...form, expected_delivery_date: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={3} />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">PO #</th>
                <th className="table-header px-4 py-3">Supplier</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3">Total</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm text-slate-900">{po.po_number}</td>
                  <td className="px-4 py-3 text-slate-900">{po.supplier_name}</td>
                  <td className="px-4 py-3 text-slate-600">{po.order_date}</td>
                  <td className="px-4 py-3"><StatusBadge status={po.status} /></td>
                  <td className="px-4 py-3 text-slate-900 font-medium">${parseFloat(po.total || '0').toFixed(2)}</td>
                  <td className="px-4 py-3"><WorkflowButtons po={po} /></td>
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
