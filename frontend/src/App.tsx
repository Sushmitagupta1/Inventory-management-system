import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import AppShell from './components/layout/AppShell'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Categories from './pages/Categories'
import Stock from './pages/Stock'
import Barcodes from './pages/Barcodes'
import Reports from './pages/Reports'
import Sources from './pages/Sources'
import Outlets from './pages/Outlets'
import Challans from './pages/Challans'
import WastagePage from './pages/Wastage'
import OutletOrders from './pages/OutletOrders'
import OutletDashboard from './pages/OutletDashboard'
import api from './lib/api'

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  )
}

export default function App() {
  const [auth, setAuth] = useState<{ role: 'admin' | 'outlet' } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = sessionStorage.getItem('access_token')
    if (!token) {
      setLoading(false)
      return
    }
    api.get('/auth/me/')
      .then(({ data }) => setAuth(data))
      .catch(() => {
        sessionStorage.removeItem('access_token')
        sessionStorage.removeItem('refresh_token')
        setAuth(null)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading />

  if (!auth) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<Login />} />
        </Routes>
      </BrowserRouter>
    )
  }

  if (auth.role === 'outlet') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<OutletDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/barcodes" element={<Barcodes />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/sources" element={<Sources />} />
          <Route path="/outlets" element={<Outlets />} />
          <Route path="/challans" element={<Challans />} />
          <Route path="/outlet-orders" element={<OutletOrders />} />
          <Route path="/wastage" element={<WastagePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
