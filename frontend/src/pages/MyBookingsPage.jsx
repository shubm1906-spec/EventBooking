import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import AlertBanner from '../components/AlertBanner'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import { bookingService } from '../services/bookingService'
import { extractApiErrorMessage } from '../utils/errors'
import {
  formatCurrency,
  formatDateTime,
  formatEventDate,
  formatEventTime,
} from '../utils/formatters'

export default function MyBookingsPage() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  const loadBookings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await bookingService.getMyBookings()
      setBookings(data)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your bookings.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  const handleCancel = async (bookingId) => {
    setError('')
    setSuccessMsg('')
    setCancellingId(bookingId)
    try {
      const updated = await bookingService.cancelBooking(bookingId)
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)))
      setSuccessMsg(`Booking #${bookingId} has been cancelled and seats were restored.`)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to cancel booking.'))
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your reserved tickets, total payments, and cancellations.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse More Events
        </Link>
      </div>

      {successMsg && (
        <div className="mb-6">
          <AlertBanner type="success" message={successMsg} onClose={() => setSuccessMsg('')} />
        </div>
      )}

      {error && (
        <div className="mb-6">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 px-6 text-center">
          <h2 className="text-lg font-semibold text-slate-900">You have no bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and book your first tickets.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Discover Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isOwner = !user?.id || booking.user === user.id
            const canCancel =
              isOwner &&
              booking.status === 'confirmed' &&
              !booking.event?.has_started

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md">
                      Booking #{booking.id}
                    </span>
                    <StatusBadge label={booking.status} />
                    {booking.event?.category && <StatusBadge label={booking.event.category} />}
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    <Link
                      to={`/events/${booking.event?.id}`}
                      className="hover:text-indigo-600 transition-colors"
                    >
                      {booking.event?.name}
                    </Link>
                  </h2>

                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                    <span>
                      Event Date:{' '}
                      <strong className="text-slate-800">
                        {formatEventDate(booking.event?.event_date)} •{' '}
                        {formatEventTime(booking.event?.event_time)}
                      </strong>
                    </span>
                    <span>
                      Venue: <strong className="text-slate-800">{booking.event?.venue}</strong>
                    </span>
                    <span>
                      Booked On:{' '}
                      <strong className="text-slate-800">{formatDateTime(booking.booking_date)}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <p className="text-xs text-slate-500">
                      {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
                    </p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      {booking.status === 'cancelled'
                        ? 'Cancelled'
                        : booking.event?.has_started
                          ? 'Event started'
                          : 'Locked'}
                    </span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
