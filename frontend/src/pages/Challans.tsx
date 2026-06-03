import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, CheckCircle, Truck, Package, XCircle, FileText } from 'lucide-react'
import api from '../lib/api'
import type { Challan, Source, Outlet } from '../types'

const STATUS_COLORS: Record<string, string> = {
  pending: 'badge-yellow',
  accepted: 'badge-blue',
  dispatched: 'badge-indigo',
  delivered: 'badge-green',
  disputed: 'badge-red',
  cancelled: 'badge-red',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
}

export default function Challans() {
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [dispatchModal, setDispatchModal] = useState<Challan | null>(null)
  const [dispatchVehicle, setDispatchVehicle] = useState('')
  const [dispatchDriver, setDispatchDriver] = useState('')
  const [receiveData, setReceiveData] = useState<Record<number, { received: number; damaged: number }>>({})
  const [invoiceHtml, setInvoiceHtml] = useState<string | null>(null)
  const [form, setForm] = useState({ source: '', outlet: '', order_date: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['challans', page],
    queryFn: async () => {
      const { data } = await api.get(`/challans/?page=${page}`)
      return data as { count: number; results: Challan[]; next: string | null; previous: string | null }
    },
  })

  const { data: sources } = useQuery({
    queryKey: ['sources-list'],
    queryFn: async () => {
      const { data } = await api.get('/sources/?page_size=100')
      return data as { results: Source[] }
    },
  })

  const { data: outlets } = useQuery({
    queryKey: ['outlets-list'],
    queryFn: async () => {
      const { data } = await api.get('/outlets/?page_size=100')
      return data as { results: Outlet[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/challans/', {
        source: Number(form.source),
        outlet: Number(form.outlet),
        order_date: form.order_date || new Date().toISOString().split('T')[0],
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challans'] })
      setShowForm(false)
      setForm({ source: '', outlet: '', order_date: '' })
    },
  })

  const workflowMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: string }) => {
      await api.post(`/challans/${id}/${action}/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['challans'] }),
  })

  const dispatchMutation = useMutation({
    mutationFn: async ({ id, vehicle_number, driver_name }: { id: number; vehicle_number: string; driver_name: string }) => {
      await api.post(`/challans/${id}/mark_dispatched/`, { vehicle_number, driver_name })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challans'] })
      setDispatchModal(null)
    },
  })

  const receiveMutation = useMutation({
    mutationFn: async ({ id, data: receivePayload }: { id: number; data: Record<string, number> }) => {
      await api.post(`/challans/${id}/receive/`, receivePayload)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['challans'] }),
  })

  const getWorkflowButtons = useCallback((c: Challan) => {
    const btns: { label: string; icon: React.ReactNode; action?: string; onClick?: () => void }[] = []

    if (c.status === 'pending') {
      btns.push({ label: 'Accept', icon: <CheckCircle className="h-3.5 w-3.5" />, action: 'accept' })
      btns.push({ label: 'Cancel', icon: <XCircle className="h-3.5 w-3.5" />, action: 'cancel' })
    }
    if (c.status === 'accepted') {
      btns.push({ label: 'Dispatch', icon: <Truck className="h-3.5 w-3.5" />, onClick: () => { setDispatchModal(c); setDispatchVehicle(''); setDispatchDriver('') } })
    }
    if (c.status === 'dispatched') {
      btns.push({
        label: 'Receive',
        icon: <Package className="h-3.5 w-3.5" />,
        onClick: () => {
          const r: Record<number, { received: number; damaged: number }> = {}
          c.items.forEach(item => { r[item.id] = { received: item.dispatched_quantity, damaged: 0 } })
          setReceiveData(r)
        },
      })
    }

    if (c.status === 'delivered') {
      btns.push({
        label: 'Invoice',
        icon: <FileText className="h-3.5 w-3.5" />,
        onClick: () => fetchInvoice(c.id),
      })
    }

    return btns.length > 0 ? (
      <div className="flex gap-1 justify-end">
        {btns.map((b) => (
          <button
            key={b.label}
            onClick={() => b.onClick?.() || workflowMutation.mutate({ id: c.id, action: b.action! })}
            className="btn-ghost p-1.5 text-xs flex items-center gap-1"
            title={b.label}
          >
            {b.icon} {b.label}
          </button>
        ))}
      </div>
    ) : null
  }, [workflowMutation])

  const fetchInvoice = async (id: number) => {
    const { data } = await api.get(`/challans/${id}/invoice/`, { responseType: 'text' })
    setInvoiceHtml(data as string)
  }

  const handleReceive = (c: Challan) => {
    const payload: Record<string, number> = {}
    Object.entries(receiveData).forEach(([itemId, vals]) => {
      payload[`received_${itemId}`] = vals.received
      payload[`damaged_${itemId}`] = vals.damaged
    })
    receiveMutation.mutate({ id: c.id, data: payload })
    setReceiveData({})
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Challans</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage dispatch orders to outlets</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Challan
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-md">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Challan</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Source</label>
                <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input">
                  <option value="">Select source...</option>
                  {sources?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Outlet</label>
                <select value={form.outlet} onChange={(e) => setForm({ ...form, outlet: e.target.value })} className="input">
                  <option value="">Select outlet...</option>
                  {outlets?.results.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Order Date</label>
                <input type="date" value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} className="input" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}

      {dispatchModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-md">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Dispatch Challan {dispatchModal.challan_number}</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Vehicle Number</label>
                <input value={dispatchVehicle} onChange={(e) => setDispatchVehicle(e.target.value)} className="input" placeholder="GJ-01-XX-1234" />
              </div>
              <div>
                <label className="label">Driver Name</label>
                <input value={dispatchDriver} onChange={(e) => setDispatchDriver(e.target.value)} className="input" placeholder="Driver name" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => { setDispatchModal(null); setDispatchVehicle(''); setDispatchDriver('') }} className="btn-secondary">Cancel</button>
                <button onClick={() => dispatchMutation.mutate({ id: dispatchModal.id, vehicle_number: dispatchVehicle, driver_name: dispatchDriver })} className="btn-primary">Dispatch</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {invoiceHtml && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setInvoiceHtml(null)}>
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-200 px-4 py-2 flex justify-end">
              <button onClick={() => setInvoiceHtml(null)} className="btn-ghost text-sm">Close</button>
            </div>
            <iframe srcDoc={invoiceHtml} className="w-full h-[80vh]" title="Invoice" />
          </div>
        </div>
      )}

      {Object.keys(receiveData).length > 0 && data?.results.find(c => c.items.some(i => `received_${i.id}` in receiveData)) && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Receive Challan</h2>
            </div>
            <div className="p-6 space-y-3">
              {(() => {
                const activeChallan = data?.results.find(c => c.items.some(i => receiveData[i.id]))
                return activeChallan?.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <span className="flex-1 text-sm font-medium">{item.product_name}</span>
                    <div>
                      <label className="label text-xs">Received</label>
                      <input
                        type="number"
                        value={receiveData[item.id]?.received ?? item.dispatched_quantity}
                        onChange={(e) => setReceiveData({ ...receiveData, [item.id]: { ...receiveData[item.id], received: Number(e.target.value) } })}
                        className="input w-20 text-sm"
                        min={0}
                      />
                    </div>
                    <div>
                      <label className="label text-xs">Damaged</label>
                      <input
                        type="number"
                        value={receiveData[item.id]?.damaged ?? 0}
                        onChange={(e) => setReceiveData({ ...receiveData, [item.id]: { ...receiveData[item.id], damaged: Number(e.target.value) } })}
                        className="input w-20 text-sm"
                        min={0}
                      />
                    </div>
                  </div>
                ))
              })()}
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setReceiveData({})} className="btn-secondary">Cancel</button>
              <button onClick={() => handleReceive(data!.results.find(c => c.items.some(i => receiveData[i.id]))!)} className="btn-primary">Confirm Receipt</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Challan #</th>
                <th className="table-header px-4 py-3">Source</th>
                <th className="table-header px-4 py-3">Outlet</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{c.challan_number}</td>
                  <td className="px-4 py-3 text-slate-600">{c.source_name}</td>
                  <td className="px-4 py-3 text-slate-600">{c.outlet_name}</td>
                  <td className="px-4 py-3 text-slate-600">{c.order_date}</td>
                  <td className="px-4 py-3"><span className={STATUS_COLORS[c.status] || 'badge-slate'}>{STATUS_LABELS[c.status]}</span></td>
                  <td className="px-4 py-3">{getWorkflowButtons(c)}</td>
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
