import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Package, Warehouse, Truck, ShoppingCart,
  ShoppingBag, Barcode, FileText, ArrowUpDown,
  Factory, Store, ArrowRightLeft, ClipboardList, Trash2,
} from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: Package },
  { to: '/factories', label: 'Factories', icon: Factory },
  { to: '/outlets', label: 'Outlets', icon: Store },
  { to: '/outlet-orders', label: 'Outlet Orders', icon: ClipboardList },
  { to: '/warehouses', label: 'Warehouses', icon: Warehouse },
  { to: '/stock', label: 'Stock', icon: Package },
  { to: '/vendors', label: 'Vendors', icon: Truck },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart },
  { to: '/grn', label: 'GRN', icon: Package },
  { to: '/transfers', label: 'Transfers', icon: ArrowRightLeft },
  { to: '/challans', label: 'Challans', icon: ClipboardList },
  { to: '/wastage', label: 'Wastage', icon: Trash2 },
  { to: '/stock-batches', label: 'Batches', icon: Package },
  { to: '/stock-movements', label: 'Movements', icon: ArrowUpDown },
  { to: '/sales', label: 'Sales', icon: ShoppingBag },
  { to: '/barcodes', label: 'Barcodes', icon: Barcode },
  { to: '/reports', label: 'Reports', icon: FileText },
]

export default function Sidebar() {
  return (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col h-screen">
      <div className="h-14 flex items-center gap-2 px-5 border-b border-slate-800">
        <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
          I
        </div>
        <span className="font-semibold text-sm tracking-wide">Inventory</span>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                isActive
                  ? 'bg-blue-600/20 text-blue-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`
            }
          >
            <link.icon className="h-4 w-4 shrink-0" />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
