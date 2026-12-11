import { useCallback, useEffect, useState } from 'react'

import AlertBanner from '../components/AlertBanner'
import EventCard from '../components/EventCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { eventService } from '../services/eventService'
import { extractApiErrorMessage } from '../utils/errors'

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre', 'Other']

const INITIAL_FILTERS = {
  q: '',
  venue: '',
  category: 'All',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
}

export default function HomePage() {
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchEvents = useCallback(async (activeFilters) => {
    setLoading(true)
    setError('')
    try {
      const rawQuery = {
        ...activeFilters,
        category: activeFilters.category === 'All' ? '' : activeFilters.category,
      }
      const cleanQuery = Object.fromEntries(
        Object.entries(rawQuery).filter(([, val]) => val !== '')
      )
      const data =
        Object.keys(cleanQuery).length > 0
          ? await eventService.searchEvents(cleanQuery)
          : await eventService.getUpcomingEvents()
      setEvents(data)
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load upcoming events.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchEvents(INITIAL_FILTERS)
  }, [fetchEvents])

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters((prev) => ({ ...prev, [name]: value }))
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchEvents(filters)
  }

  const handleCategorySelect = (category) => {
    const updated = { ...filters, category }
    setFilters(updated)
    fetchEvents(updated)
  }

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS)
    fetchEvents(INITIAL_FILTERS)
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              Live Ticketing Platform
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              Discover unforgettable live events & book seats in seconds.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              Browse concerts, tech conferences, sports championships, and theatre shows with real-time seat availability and instant booking confirmation.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3 sm:p-4"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label htmlFor="event-search-input" className="sr-only">
                  Search events by name or venue
                </label>
                <input
                  id="event-search-input"
                  name="q"
                  type="text"
                  value={filters.q}
                  onChange={handleFilterChange}
                  placeholder="Search events by name, venue, or event code..."
                  className="w-full rounded-xl bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400 transition-colors cursor-pointer"
              >
                Search Events
              </button>
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="rounded-xl border border-white/25 px-4 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                {showAdvanced ? 'Hide Filters' : 'More Filters'}
              </button>
            </div>

            {showAdvanced && (
              <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="filter-venue" className="block text-xs font-medium text-indigo-100 mb-1">
                    Venue
                  </label>
                  <input
                    id="filter-venue"
                    name="venue"
                    type="text"
                    value={filters.venue}
                    onChange={handleFilterChange}
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="filter-start-date" className="block text-xs font-medium text-indigo-100 mb-1">
                    From Date
                  </label>
                  <input
                    id="filter-start-date"
                    name="start_date"
                    type="date"
                    value={filters.start_date}
                    onChange={handleFilterChange}
                    className="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="filter-end-date" className="block text-xs font-medium text-indigo-100 mb-1">
                    To Date
                  </label>
                  <input
                    id="filter-end-date"
                    name="end_date"
                    type="date"
                    value={filters.end_date}
                    onChange={handleFilterChange}
                    className="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="filter-min-price" className="block text-xs font-medium text-indigo-100 mb-1">
                    Min Price (₹)
                  </label>
                  <input
                    id="filter-min-price"
                    name="min_price"
                    type="number"
                    min="0"
                    value={filters.min_price}
                    onChange={handleFilterChange}
                    placeholder="0"
                    className="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="filter-max-price" className="block text-xs font-medium text-indigo-100 mb-1">
                    Max Price (₹)
                  </label>
                  <input
                    id="filter-max-price"
                    name="max_price"
                    type="number"
                    min="0"
                    value={filters.max_price}
                    onChange={handleFilterChange}
                    placeholder="5000"
                    className="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            )}
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filters">
            {CATEGORIES.map((category) => {
              const active = filters.category === category
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategorySelect(category)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {category}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span>
              {loading ? 'Updating...' : `${events.length} upcoming event${events.length === 1 ? '' : 's'}`}
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6">
            <AlertBanner type="error" message={error} onClose={() => setError('')} />
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading upcoming events..." />
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 px-6 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No upcoming events match your search</h2>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search keywords, date range, or category filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Show All Upcoming Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
