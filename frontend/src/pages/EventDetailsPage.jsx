import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'

import AlertBanner from '../components/AlertBanner'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../hooks/useAuth'
import { bookingService } from '../services/bookingService'
import { eventService } from '../services/eventService'
import { extractApiErrorMessage } from '../utils/errors'
import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters'

export default function EventDetailsPage() {
  const { id } = useParams()
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ticketInput, setTicketInput] = useState('1')
  const [bookingError, setBookingError] = useState('')
  const [bookingSuccess, setBookingSuccess] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadEvent = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await eventService.getEventById(id)
      setEvent(data)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not load event details.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadEvent()
  }, [loadEvent])

  if (loading) {
    return <LoadingSpinner label="Loading event details..." />
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <AlertBanner type="error" message={error || 'Event not found.'} />
        <Link to="/" className="inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-700">
          ← Back to Events
        </Link>
      </div>
    )
  }

  const isSoldOut = event.available_seats <= 0
  const hasStarted = Boolean(event.has_started)
  const bookingDisabledReason = !isAuthenticated
    ? 'Please sign in to book tickets for this event.'
    : hasStarted
      ? 'This event has already started and bookings are closed.'
      : isSoldOut
        ? 'All seats for this event are currently sold out.'
        : null

  const parsedNumber = Number(ticketInput)
  const isValidWholeNumber =
    /^\d+$/.test(String(ticketInput).trim()) &&
    Number.isInteger(parsedNumber) &&
    parsedNumber >= 1
  const previewTotal = isValidWholeNumber ? parsedNumber * Number(event.ticket_price) : 0

  const handleBook = async (e) => {
    e.preventDefault()
    setBookingError('')
    setBookingSuccess(null)

    const trimmed = String(ticketInput).trim()
    if (!/^\d+$/.test(trimmed)) {
      setBookingError('Ticket quantity must be a whole number.')
      return
    }
    const quantity = Number(trimmed)
    if (quantity < 1) {
      setBookingError('Minimum ticket quantity is 1.')
      return
    }
    if (quantity > event.available_seats) {
      setBookingError(`Only ${event.available_seats} seat(s) available.`)
      return
    }

    setSubmitting(true)
    try {
      const booking = await bookingService.bookEvent(event.id, quantity)
      setBookingSuccess(booking)
      setTicketInput('1')
      const refreshed = await eventService.getEventById(event.id)
      setEvent(refreshed)
    } catch (err) {
      setBookingError(extractApiErrorMessage(err, 'Unable to complete booking.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10">
      <Link to="/" className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-indigo-600 mb-6">
        ← Back to Upcoming Events
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <StatusBadge label={event.category} />
            <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
              {event.event_code}
            </span>
            {hasStarted && <StatusBadge label="Started" variant="cancelled" />}
            {isSoldOut && (
              <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Sold Out
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{event.name}</h1>

          <p className="mt-4 text-slate-600 leading-relaxed whitespace-pre-line">
            {event.description || 'No additional description provided for this event.'}
          </p>

          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200/70 p-5">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Date & Time</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatEventDate(event.event_date)} at {formatEventTime(event.event_time)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Venue</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">{event.venue}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ticket Price</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatCurrency(event.ticket_price)} per ticket
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Seat Availability</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {event.available_seats} of {event.total_seats} seats available
              </dd>
            </div>
          </dl>
        </div>

        <aside className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm h-fit">
          <h2 className="text-lg font-bold text-slate-900">Reserve Tickets</h2>
          <p className="mt-1 text-sm text-slate-500">
            Instant seat lock & confirmation.
          </p>

          <div className="mt-5 space-y-4">
            {bookingSuccess && (
              <AlertBanner
                type="success"
                title="Booking Confirmed!"
                message={`Booking #${bookingSuccess.id} for ${bookingSuccess.tickets} ticket(s) totaling ${formatCurrency(bookingSuccess.total_price)} is confirmed.`}
              />
            )}

            {bookingSuccess && (
              <Link
                to="/my-bookings"
                className="block w-full text-center rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                View in My Bookings →
              </Link>
            )}

            {bookingError && (
              <AlertBanner type="error" message={bookingError} onClose={() => setBookingError('')} />
            )}

            {bookingDisabledReason && (
              <AlertBanner type="warning" message={bookingDisabledReason} />
            )}

            {!isAuthenticated && (
              <Link
                to="/login"
                state={{ from: location }}
                className="block w-full text-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Sign In to Book
              </Link>
            )}

            <form onSubmit={handleBook} className="space-y-4" noValidate>
              <div>
                <label htmlFor="ticket-quantity" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Number of Tickets
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={Boolean(bookingDisabledReason) || parsedNumber <= 1}
                    onClick={() => setTicketInput(String(Math.max(1, (parsedNumber || 1) - 1)))}
                    aria-label="Decrease tickets"
                    className="h-10 w-10 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    id="ticket-quantity"
                    name="tickets"
                    type="text"
                    inputMode="numeric"
                    disabled={Boolean(bookingDisabledReason)}
                    value={ticketInput}
                    onChange={(e) => setTicketInput(e.target.value)}
                    className="w-full text-center rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 disabled:bg-slate-100"
                  />
                  <button
                    type="button"
                    disabled={Boolean(bookingDisabledReason) || parsedNumber >= event.available_seats}
                    onClick={() =>
                      setTicketInput(String(Math.min(event.available_seats, (parsedNumber || 0) + 1)))
                    }
                    aria-label="Increase tickets"
                    className="h-10 w-10 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">Total Price</span>
                <span className="text-xl font-bold text-slate-900" data-testid="total-price">
                  {formatCurrency(previewTotal)}
                </span>
              </div>

              <button
                type="submit"
                disabled={Boolean(bookingDisabledReason) || submitting}
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting ? 'Confirming Booking...' : 'Book Tickets'}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  )
}
