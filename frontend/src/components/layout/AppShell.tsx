import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

export default function AppShell() {
  const token = localStorage.getItem('access_token')
  const claims = token ? decodeToken(token) : null
  const isOutlet = claims?.is_outlet === true

  if (isOutlet) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Outlet />
      </div>
    )
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
        <Outlet />
      </main>
    </div>
  )
}
