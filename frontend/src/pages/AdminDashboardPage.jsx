import { useCallback, useEffect, useState } from 'react'

import AlertBanner from '../components/AlertBanner'
import LoadingSpinner from '../components/LoadingSpinner'
import StatusBadge from '../components/StatusBadge'
import { bookingService } from '../services/bookingService'
import { eventService } from '../services/eventService'
import { extractApiErrorMessage } from '../utils/errors'
import {
  formatCurrency,
  formatDateTime,
  formatEventDate,
  formatEventTime,
} from '../utils/formatters'

const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre', 'Other']

const EMPTY_EVENT_FORM = {
  event_code: '',
  name: '',
  description: '',
  venue: '',
  category: 'Concert',
  event_date: '',
  event_time: '19:00',
  ticket_price: '',
  total_seats: '',
}

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('events')
  const [events, setEvents] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const [showEventModal, setShowEventModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM)
  const [savingEvent, setSavingEvent] = useState(false)

  const [seatModalEvent, setSeatModalEvent] = useState(null)
  const [seatsToAdd, setSeatsToAdd] = useState('25')
  const [addingSeats, setAddingSeats] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadDashboardData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [eventsData, bookingsData] = await Promise.all([
        eventService.getUpcomingEvents({ include_past: true }),
        bookingService.getAllBookings(),
      ])
      setEvents(eventsData)
      setBookings(bookingsData)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load admin dashboard data.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  const openCreateModal = () => {
    setEditingEvent(null)
    setEventForm(EMPTY_EVENT_FORM)
    setShowEventModal(true)
    setError('')
  }

  const openEditModal = (ev) => {
    setEditingEvent(ev)
    setEventForm({
      event_code: ev.event_code,
      name: ev.name,
      description: ev.description || '',
      venue: ev.venue,
      category: ev.category,
      event_date: ev.event_date,
      event_time: ev.event_time?.slice(0, 5) || '19:00',
      ticket_price: String(ev.ticket_price),
      total_seats: String(ev.total_seats),
    })
    setShowEventModal(true)
    setError('')
  }

  const handleEventSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setSavingEvent(true)

    const payload = {
      event_code: eventForm.event_code.trim(),
      name: eventForm.name.trim(),
      description: eventForm.description.trim(),
      venue: eventForm.venue.trim(),
      category: eventForm.category,
      event_date: eventForm.event_date,
      event_time: eventForm.event_time.length === 5 ? `${eventForm.event_time}:00` : eventForm.event_time,
      ticket_price: eventForm.ticket_price,
      total_seats: Number(eventForm.total_seats),
    }

    try {
      if (editingEvent) {
        await eventService.updateEvent(editingEvent.id, payload)
        setSuccessMsg(`Updated event "${payload.name}".`)
      } else {
        await eventService.createEvent(payload)
        setSuccessMsg(`Created event "${payload.name}".`)
      }
      setShowEventModal(false)
      await loadDashboardData()
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save event.'))
    } finally {
      setSavingEvent(false)
    }
  }

  const handleAddSeatsSubmit = async (e) => {
    e.preventDefault()
    if (!seatModalEvent) return
    setError('')
    setSuccessMsg('')
    setAddingSeats(true)
    try {
      await eventService.addSeats(seatModalEvent.id, Number(seatsToAdd))
      setSuccessMsg(`Added ${seatsToAdd} seat(s) to "${seatModalEvent.name}".`)
      setSeatModalEvent(null)
      await loadDashboardData()
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to add seats.'))
    } finally {
      setAddingSeats(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setError('')
    setSuccessMsg('')
    setDeleting(true)
    try {
      await eventService.deleteEvent(deleteTarget.id)
      setSuccessMsg(`Deleted event "${deleteTarget.name}".`)
      setDeleteTarget(null)
      await loadDashboardData()
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to delete event.'))
    } finally {
      setDeleting(false)
    }
  }

  const confirmedBookingsCount = bookings.filter((b) => b.status === 'confirmed').length
  const totalAvailableSeats = events.reduce((acc, ev) => acc + (ev.available_seats || 0), 0)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage events, seat inventory, and customer bookings.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
        >
          + Create Event
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Events</p>
          <p className="mt-2 text-3xl font-bold text-slate-900" data-testid="stat-total-events">
            {events.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Bookings</p>
          <p className="mt-2 text-3xl font-bold text-slate-900" data-testid="stat-total-bookings">
            {bookings.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Confirmed Bookings</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{confirmedBookingsCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Available Seats</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{totalAvailableSeats}</p>
        </div>
      </div>

      {successMsg && (
        <AlertBanner type="success" message={successMsg} onClose={() => setSuccessMsg('')} />
      )}
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'events'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Manage Events ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'bookings'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          All Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading dashboard records..." />
      ) : activeTab === 'events' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date & Venue</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No events found. Click &quot;+ Create Event&quot; to add one.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{ev.name}</p>
                      <p className="font-mono text-xs text-slate-500">{ev.event_code}</p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge label={ev.category} />
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <p>
                        {formatEventDate(ev.event_date)} • {formatEventTime(ev.event_time)}
                      </p>
                      <p className="text-xs text-slate-500">{ev.venue}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {formatCurrency(ev.ticket_price)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {ev.available_seats} / {ev.total_seats}
                    </td>
                    <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatModalEvent(ev)
                          setSeatsToAdd('25')
                        }}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                      >
                        Add Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ev)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Booking ID</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Tickets</th>
                <th className="px-5 py-3.5">Total Price</th>
                <th className="px-5 py-3.5">Booked On</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No bookings recorded yet.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-600">
                      #{b.id}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{b.username}</p>
                      <p className="text-xs text-slate-500">{b.user_email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{b.event?.name}</p>
                      <p className="font-mono text-xs text-slate-500">{b.event?.event_code}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800">{b.tickets}</td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {formatCurrency(b.total_price)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">{formatDateTime(b.booking_date)}</td>
                    <td className="px-5 py-4">
                      <StatusBadge label={b.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              {editingEvent ? 'Edit Event' : 'Create New Event'}
            </h2>
            <form onSubmit={handleEventSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-code" className="block text-xs font-semibold text-slate-700 mb-1">
                    Event Code
                  </label>
                  <input
                    id="ev-code"
                    required
                    value={eventForm.event_code}
                    onChange={(e) => setEventForm({ ...eventForm, event_code: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="CONC-2027-01"
                  />
                </div>
                <div>
                  <label htmlFor="ev-category" className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    id="ev-category"
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ev-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Event Name
                </label>
                <input
                  id="ev-name"
                  required
                  value={eventForm.name}
                  onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="ev-venue" className="block text-xs font-semibold text-slate-700 mb-1">
                  Venue
                </label>
                <input
                  id="ev-venue"
                  required
                  value={eventForm.venue}
                  onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="ev-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="ev-desc"
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-date" className="block text-xs font-semibold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    required
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ev-time" className="block text-xs font-semibold text-slate-700 mb-1">
                    Time
                  </label>
                  <input
                    id="ev-time"
                    type="time"
                    required
                    value={eventForm.event_time}
                    onChange={(e) => setEventForm({ ...eventForm, event_time: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-price" className="block text-xs font-semibold text-slate-700 mb-1">
                    Ticket Price (₹)
                  </label>
                  <input
                    id="ev-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={eventForm.ticket_price}
                    onChange={(e) => setEventForm({ ...eventForm, ticket_price: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ev-seats" className="block text-xs font-semibold text-slate-700 mb-1">
                    Total Seats
                  </label>
                  <input
                    id="ev-seats"
                    type="number"
                    min="0"
                    required
                    value={eventForm.total_seats}
                    onChange={(e) => setEventForm({ ...eventForm, total_seats: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  {savingEvent ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {seatModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Add Seats</h2>
            <p className="mt-1 text-sm text-slate-600">
              Increase seat capacity for <strong>{seatModalEvent.name}</strong>.
            </p>
            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="add-seats-input" className="block text-xs font-semibold text-slate-700 mb-1">
                  Seats to Add
                </label>
                <input
                  id="add-seats-input"
                  type="number"
                  min="1"
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatModalEvent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {addingSeats ? 'Adding...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Delete Event?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete <strong>{deleteTarget.name}</strong> ({deleteTarget.event_code})? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
