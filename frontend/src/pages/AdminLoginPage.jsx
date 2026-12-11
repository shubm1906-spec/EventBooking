import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import AlertBanner from '../components/AlertBanner'
import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/errors'

export default function AdminLoginPage() {
  const { loginAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/admin'

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!identifier.trim() || !password) {
      setError('Please enter your admin username/email and password.')
      return
    }

    setSubmitting(true)
    try {
      await loginAdmin({ identifier: identifier.trim(), password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(
        extractApiErrorMessage(err, 'Admin authentication failed. Please check your credentials.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6">
          <span className="inline-flex items-center rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
            Admin Portal
          </span>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Administrator Sign In</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your administrator credentials to manage events, seats, and bookings.
          </p>
        </div>

        {error && (
          <div className="mb-5">
            <AlertBanner type="error" message={error} onClose={() => setError('')} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="admin-identifier" className="block text-sm font-medium text-slate-700 mb-1">
              Admin Email or Username
            </label>
            <input
              id="admin-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@example.com or admin username"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Verifying Admin...' : 'Sign In as Admin'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Booking tickets as a customer?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            User Login
          </Link>
        </p>
      </div>
    </div>
  )
}
