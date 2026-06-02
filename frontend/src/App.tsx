import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Categories from './pages/Categories'
import Warehouses from './pages/Warehouses'
import Stock from './pages/Stock'
import Vendors from './pages/Vendors'
import Purchases from './pages/Purchases'
import GRNList from './pages/GRNList'
import StockBatches from './pages/StockBatches'
import StockMovements from './pages/StockMovements'
import Sales from './pages/Sales'
import Barcodes from './pages/Barcodes'
import Reports from './pages/Reports'
import Factories from './pages/Factories'
import Outlets from './pages/Outlets'
import Transfers from './pages/Transfers'
import Challans from './pages/Challans'
import WastagePage from './pages/Wastage'
import OutletOrders from './pages/OutletOrders'
import OutletDashboard from './pages/OutletDashboard'

function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('access_token')
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function DashboardRouter() {
  const token = localStorage.getItem('access_token')
  const claims = token ? decodeToken(token) : null
  if (claims?.is_outlet) return <OutletDashboard />
  return <Dashboard />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardRouter />} />
          <Route path="/products" element={<Products />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/warehouses" element={<Warehouses />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/purchases" element={<Purchases />} />
          <Route path="/grn" element={<GRNList />} />
          <Route path="/stock-batches" element={<StockBatches />} />
          <Route path="/stock-movements" element={<StockMovements />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/barcodes" element={<Barcodes />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/factories" element={<Factories />} />
          <Route path="/outlets" element={<Outlets />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/challans" element={<Challans />} />
          <Route path="/outlet-orders" element={<OutletOrders />} />
          <Route path="/wastage" element={<WastagePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
