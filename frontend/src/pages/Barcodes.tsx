import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <h1 className="text-2xl font-bold mb-6">Barcodes</h1>
        <div className="bg-white rounded-lg shadow p-4 mb-4">
          <h2 className="font-semibold mb-4">Generate Barcode</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Product</label>
              <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full border rounded-md px-3 py-2">
                <option value="">Select product...</option>
                {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Code</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} className="w-full border rounded-md px-3 py-2" placeholder="e.g. 123456789" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Format</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as 'code128' | 'qr')} className="w-full border rounded-md px-3 py-2">
                <option value="code128">Code 128</option>
                <option value="qr">QR Code</option>
              </select>
            </div>
            <button onClick={() => createMutation.mutate()} disabled={!code || !productId} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm disabled:opacity-50">Generate</button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-4">Scan Barcode</h2>
          <div className="flex gap-2 mb-4">
            <input
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              className="flex-1 border rounded-md px-3 py-2"
              placeholder="Scan or type barcode code..."
              autoFocus
            />
            <button onClick={() => lookupMutation.mutate()} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm">Lookup</button>
          </div>
          {lookupResult && (
            <div className="bg-green-50 border border-green-200 rounded-md p-3">
              <p className="font-medium">{lookupResult.name}</p>
              <p className="text-sm text-slate-600">SKU: {lookupResult.sku} | Price: ${parseFloat(lookupResult.price).toFixed(2)}</p>
            </div>
          )}
          {lookupMutation.isError && (
            <p className="text-red-600 text-sm">Barcode not found</p>
          )}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">Generated Barcodes</h2>
        <div className="bg-white rounded-lg shadow">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="text-left px-4 py-3 font-medium">Code</th><th className="text-left px-4 py-3 font-medium">Product</th><th className="text-left px-4 py-3 font-medium">Format</th></tr>
            </thead>
            <tbody>
              {barcodes?.results.map((b) => (
                <tr key={b.id} className="border-t">
                  <td className="px-4 py-3 font-mono">{b.code}</td>
                  <td className="px-4 py-3">{b.product_name}</td>
                  <td className="px-4 py-3">{b.format}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
