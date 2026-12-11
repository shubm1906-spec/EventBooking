import { Outlet } from 'react-router-dom'

import Navbar from '../components/Navbar'

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4">
          TicketFlow • Event Ticket Booking System • Built for Incubyte Assessment
        </div>
      </footer>
    </div>
  )
}
