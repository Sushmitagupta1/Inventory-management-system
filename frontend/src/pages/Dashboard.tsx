import { useQuery } from '@tanstack/react-query'
import { Package, AlertTriangle, TrendingUp, ShoppingCart } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../lib/api'
import type { Stock, SalesOrder } from '../types'

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: string | number; color: string
}) {
  return (
    <div className="bg-white rounded-lg shadow p-4 flex items-center gap-4">
      <div className={`p-3 rounded-full ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data: productData } = useQuery({
    queryKey: ['products-count'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=1')
      return data.count
    },
  })

  const { data: alertData } = useQuery({
    queryKey: ['stock-alerts'],
    queryFn: async () => {
      const { data } = await api.get('/stock/alerts/?reorder=true')
      return data as { count: number; results: Stock[] }
    },
  })

  const { data: salesData } = useQuery({
    queryKey: ['recent-sales'],
    queryFn: async () => {
      const { data } = await api.get('/sales-orders/?page_size=10&ordering=-created_at')
      return data as { count: number; results: SalesOrder[] }
    },
  })

  const chartData = (salesData?.results || []).map((so) => ({
    name: so.so_number?.slice(-6) || '',
    total: parseFloat(so.total || '0'),
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label="Total Products" value={productData ?? '...'} color="bg-blue-600" />
        <StatCard icon={AlertTriangle} label="Low Stock Items" value={alertData?.count ?? '...'} color="bg-red-600" />
        <StatCard icon={ShoppingCart} label="Recent Orders" value={salesData?.count ?? '...'} color="bg-green-600" />
        <StatCard icon={TrendingUp} label="Total Revenue" value={salesData?.results?.reduce((s, o) => s + parseFloat(o.total || '0'), 0).toFixed(2) ?? '...'} color="bg-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-4">Recent Sales</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-4">Low Stock Alerts</h2>
          {alertData?.results?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-2">Product</th>
                  <th className="pb-2">Warehouse</th>
                  <th className="pb-2">Qty</th>
                  <th className="pb-2">Reorder</th>
                </tr>
              </thead>
              <tbody>
                {alertData.results.slice(0, 5).map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="py-2">{item.product_name}</td>
                    <td className="py-2">{item.warehouse_name}</td>
                    <td className="py-2 text-red-600 font-medium">{item.quantity}</td>
                    <td className="py-2">{item.reorder_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-slate-400 text-sm">No low stock items</p>
          )}
        </div>
      </div>
    </div>
  )
}
