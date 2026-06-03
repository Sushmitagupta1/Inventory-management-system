import { useQuery } from '@tanstack/react-query'
import { Package, AlertTriangle, TrendingUp, ShoppingCart, ArrowUp, ArrowDown } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../lib/api'
import type { Stock, OutletOrder } from '../types'

function StatCard({ icon: Icon, label, value, color, trend }: {
  icon: React.ElementType; label: string; value: string | number; color: string; trend?: { dir: 'up' | 'down'; text: string }
}) {
  return (
    <div className="card p-5 hover:shadow-md transition-shadow duration-200 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className="text-2xl font-bold mt-1 text-slate-900">{value}</p>
          {trend && (
            <p className={`text-xs mt-1 flex items-center gap-1 ${trend.dir === 'up' ? 'text-emerald-600' : 'text-red-600'}`}>
              {trend.dir === 'up' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
              {trend.text}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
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

  const { data: ordersData } = useQuery({
    queryKey: ['recent-orders'],
    queryFn: async () => {
      const { data } = await api.get('/outlet-orders/?page_size=10&ordering=-created_at')
      return data as { count: number; results: OutletOrder[] }
    },
  })

  const chartData = (ordersData?.results || []).map((o) => ({
    name: o.order_number?.slice(-6) || '',
    total: o.items.reduce((s, i) => s + parseFloat(i.unit_price) * i.quantity, 0),
  }))

  const totalRevenue = chartData.reduce((s, d) => s + d.total, 0)

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of your inventory system</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label="Total Products" value={productData ?? '...'} color="bg-blue-600" />
        <StatCard icon={AlertTriangle} label="Low Stock Items" value={alertData?.count ?? '...'} color="bg-amber-500" trend={{ dir: 'up', text: `${alertData?.count || 0} items below reorder` }} />
        <StatCard icon={ShoppingCart} label="Outlet Orders" value={ordersData?.count ?? '...'} color="bg-emerald-600" />
        <StatCard icon={TrendingUp} label="Order Value" value={`$${totalRevenue.toFixed(2)}`} color="bg-violet-600" trend={{ dir: 'up', text: 'From recent orders' }} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Orders Trend</h2>
          </div>
          <div className="card-body">
            <div className="h-72">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                  <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                    No order data yet
                  </div>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="font-semibold text-slate-900">Low Stock Alerts</h2>
          </div>
          <div className="card-body p-0">
            {alertData?.results?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="text-left px-6 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider">Product</th>
                      <th className="text-left px-6 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider">Source</th>
                      <th className="text-left px-6 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider">Qty</th>
                      <th className="text-left px-6 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider">Reorder</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alertData.results.slice(0, 5).map((item) => (
                      <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-3 font-medium text-slate-900">{item.product_name}</td>
                        <td className="px-6 py-3 text-slate-600">{item.source_name}</td>
                        <td className="px-6 py-3">
                          <span className="badge-red">{item.quantity}</span>
                        </td>
                        <td className="px-6 py-3 text-slate-600">{item.reorder_level}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400 text-sm">No low stock items</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
