import { Link } from 'react-router-dom'

import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters'
import StatusBadge from './StatusBadge'

export default function EventCard({ event }) {
  const isSoldOut = event.available_seats <= 0
  const isLowSeats = !isSoldOut && event.available_seats <= 10

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <StatusBadge label={event.category} />
          <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
            {event.event_code}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
          {event.name}
        </h3>

        {event.description && (
          <p className="mt-2 text-sm text-slate-600 line-clamp-2">{event.description}</p>
        )}

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-400 font-medium">Date</dt>
            <dd className="font-medium text-slate-800">
              {formatEventDate(event.event_date)} • {formatEventTime(event.event_time)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-400 font-medium">Venue</dt>
            <dd className="font-medium text-slate-800 truncate max-w-[14rem]">{event.venue}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-400 font-medium">Availability</dt>
            <dd>
              {isSoldOut ? (
                <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                  Sold Out
                </span>
              ) : isLowSeats ? (
                <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  Only {event.available_seats} left
                </span>
              ) : (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {event.available_seats} / {event.total_seats} seats
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <span className="block text-xs text-slate-400 uppercase tracking-wide">Ticket Price</span>
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>

        <Link
          to={`/events/${event.id}`}
          className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
            isSoldOut || event.has_started
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
          }`}
        >
          {isSoldOut ? 'View Details' : 'Book Tickets'}
        </Link>
      </div>
    </article>
  )
}
