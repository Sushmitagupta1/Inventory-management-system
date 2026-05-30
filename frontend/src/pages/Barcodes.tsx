import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Scan, QrCode, Search } from 'lucide-react'
import api from '../lib/api'
import type { Barcode, Product } from '../types'

export default function BarcodesPage() {
  const [code, setCode] = useState('')
  const [productId, setProductId] = useState('')
  const [format, setFormat] = useState<'code128' | 'qr'>('code128')
  const [lookupCode, setLookupCode] = useState('')
  const [lookupResult, setLookupResult] = useState<Product | null>(null)
  const queryClient = useQueryClient()

  const { data: barcodes } = useQuery({
    queryKey: ['barcodes'],
    queryFn: async () => {
      const { data } = await api.get('/barcodes/?page_size=50')
      return data as { results: Barcode[] }
    },
  })

  const { data: products } = useQuery({
    queryKey: ['products-simple'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=200')
      return data as { results: Product[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: () => api.post('/barcodes/', { code, product: Number(productId), format }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['barcodes'] })
      setCode(''); setProductId('')
    },
  })

  const lookupMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.get(`/barcodes/${lookupCode}/lookup/`)
      return data as Product
    },
    onSuccess: (data) => setLookupResult(data),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Barcodes</h1>
          <p className="text-sm text-slate-500 mt-0.5">Generate and scan barcodes</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <QrCode className="h-4 w-4 text-blue-600" /> Generate Barcode
              </h2>
            </div>
            <div className="card-body space-y-4">
              <div>
                <label className="label">Product</label>
                <select value={productId} onChange={(e) => setProductId(e.target.value)} className="input">
                  <option value="">Select product...</option>
                  {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                </select>
              </div>
              <div>
                <label className="label">Code</label>
                <input value={code} onChange={(e) => setCode(e.target.value)} className="input font-mono" placeholder="e.g. 123456789" />
              </div>
              <div>
                <label className="label">Format</label>
                <select value={format} onChange={(e) => setFormat(e.target.value as 'code128' | 'qr')} className="input">
                  <option value="code128">Code 128</option>
                  <option value="qr">QR Code</option>
                </select>
              </div>
              <button onClick={() => createMutation.mutate()} disabled={!code || !productId} className="btn-primary w-full">
                <QrCode className="h-4 w-4" /> Generate
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Scan className="h-4 w-4 text-blue-600" /> Scan Barcode
              </h2>
            </div>
            <div className="card-body">
              <div className="flex gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    className="input pl-10"
                    placeholder="Scan or type barcode code..."
                    autoFocus
                  />
                </div>
                <button onClick={() => lookupMutation.mutate()} className="btn-primary">Lookup</button>
              </div>
              {lookupResult && (
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 animate-fade-in">
                  <p className="font-medium text-emerald-900">{lookupResult.name}</p>
                  <p className="text-sm text-emerald-700 mt-1">SKU: {lookupResult.sku} | Price: ${parseFloat(lookupResult.price).toFixed(2)}</p>
                </div>
              )}
              {lookupMutation.isError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm animate-fade-in">
                  Barcode not found
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Generated Barcodes</h2>
          </div>
          <div className="table-container rounded-none border-0">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr><th className="table-header px-4 py-3">Code</th><th className="table-header px-4 py-3">Product</th><th className="table-header px-4 py-3">Format</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {barcodes?.results.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm text-slate-900">{b.code}</td>
                    <td className="px-4 py-3 text-slate-600">{b.product_name}</td>
                    <td className="px-4 py-3">
                      <span className={b.format === 'qr' ? 'badge-blue' : 'badge-slate'}>
                        {b.format === 'qr' ? 'QR' : 'Code 128'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
