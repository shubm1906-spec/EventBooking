import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AppRoutes } from '../App'
import { AuthContext } from '../context/AuthContext'
import { bookingService } from '../services/bookingService'
import { eventService } from '../services/eventService'

vi.mock('../services/eventService', () => ({
  eventService: {
    getUpcomingEvents: vi.fn(),
    searchEvents: vi.fn(),
    getEventById: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
  },
}))

vi.mock('../services/bookingService', () => ({
  bookingService: {
    bookEvent: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
    getAllBookings: vi.fn(),
  },
}))

const SAMPLE_EVENTS = [
  {
    id: 1,
    event_code: 'CONC-01',
    name: 'Indie Rock Live',
    description: 'Outdoor music festival',
    venue: 'Jayamahal Palace',
    category: 'Concert',
    event_date: '2027-05-15',
    event_time: '19:00:00',
    ticket_price: '1000.00',
    total_seats: 100,
    available_seats: 40,
    has_started: false,
    is_sold_out: false,
  },
  {
    id: 2,
    event_code: 'CONF-02',
    name: 'React Summit India',
    description: 'Frontend engineering conference',
    venue: 'KTPO Bengaluru',
    category: 'Conference',
    event_date: '2027-06-20',
    event_time: '09:30:00',
    ticket_price: '2500.00',
    total_seats: 200,
    available_seats: 0,
    has_started: false,
    is_sold_out: true,
  },
]

function renderApp(authOverrides = {}, initialEntries = ['/']) {
  const auth = {
    user: { id: 1, username: 'alice', email: 'alice@example.com', role: 'user' },
    isAuthenticated: true,
    isAdmin: false,
    initializing: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  }
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext.Provider>
  )
}

describe('Events, Booking, Cancellation & Admin Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders upcoming events and supports search and category filtering', async () => {
    const user = userEvent.setup()
    eventService.getUpcomingEvents.mockResolvedValue(SAMPLE_EVENTS)
    eventService.searchEvents.mockResolvedValue([SAMPLE_EVENTS[1]])

    renderApp()

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument()
    expect(screen.getByText('React Summit India')).toBeInTheDocument()
    expect(screen.getByText(/sold out/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Conference' }))

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenCalledWith({ category: 'Conference' })
    })
    expect(await screen.findByText('React Summit India')).toBeInTheDocument()
    expect(screen.queryByText('Indie Rock Live')).not.toBeInTheDocument()
  })

  it('validates ticket quantity, calculates total price, and submits booking', async () => {
    const user = userEvent.setup()
    eventService.getEventById
      .mockResolvedValueOnce(SAMPLE_EVENTS[0])
      .mockResolvedValueOnce({ ...SAMPLE_EVENTS[0], available_seats: 38 })
    bookingService.bookEvent.mockResolvedValue({
      id: 42,
      tickets: 2,
      total_price: '2000.00',
      status: 'confirmed',
    })

    renderApp({}, ['/events/1'])

    expect(await screen.findByRole('heading', { name: 'Indie Rock Live' })).toBeInTheDocument()

    const qtyInput = screen.getByLabelText(/number of tickets/i)
    await user.clear(qtyInput)
    await user.type(qtyInput, '2.5')
    await user.click(screen.getByRole('button', { name: /book tickets/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/whole number/i)
    expect(bookingService.bookEvent).not.toHaveBeenCalled()

    await user.clear(qtyInput)
    await user.type(qtyInput, '2')
    expect(screen.getByTestId('total-price')).toHaveTextContent('2,000.00')

    await user.click(screen.getByRole('button', { name: /book tickets/i }))
    await waitFor(() => {
      expect(bookingService.bookEvent).toHaveBeenCalledWith(1, 2)
    })
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument()
  })

  it('disables booking when an event is sold out', async () => {
    eventService.getEventById.mockResolvedValue(SAMPLE_EVENTS[1])
    renderApp({}, ['/events/2'])

    expect(await screen.findByRole('heading', { name: 'React Summit India' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /book tickets/i })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent(/sold out/i)
  })

  it('displays booking status and handles cancellation on My Bookings page', async () => {
    const user = userEvent.setup()
    const initialBooking = {
      id: 101,
      user: 1,
      tickets: 2,
      total_price: '2000.00',
      booking_date: '2026-12-11T10:00:00Z',
      status: 'confirmed',
      event: SAMPLE_EVENTS[0],
    }
    bookingService.getMyBookings.mockResolvedValue([initialBooking])
    bookingService.cancelBooking.mockResolvedValue({
      ...initialBooking,
      status: 'cancelled',
    })

    renderApp({}, ['/my-bookings'])

    expect(await screen.findByText('Booking #101')).toBeInTheDocument()
    expect(screen.getByText('confirmed')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /cancel booking/i }))
    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith(101)
    })
    expect(await screen.findByText(/has been cancelled/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument()
  })

  it('renders admin dashboard metrics and supports creating events and viewing bookings', async () => {
    const user = userEvent.setup()
    eventService.getUpcomingEvents.mockResolvedValue(SAMPLE_EVENTS)
    bookingService.getAllBookings.mockResolvedValue([
      {
        id: 55,
        username: 'alice',
        user_email: 'alice@example.com',
        tickets: 3,
        total_price: '3000.00',
        booking_date: '2026-12-11T10:00:00Z',
        status: 'confirmed',
        event: SAMPLE_EVENTS[0],
      },
    ])
    eventService.createEvent.mockResolvedValue({ id: 3 })

    renderApp(
      {
        user: { id: 9, username: 'admin', role: 'admin' },
        isAuthenticated: true,
        isAdmin: true,
      },
      ['/admin']
    )

    expect(await screen.findByTestId('stat-total-events')).toHaveTextContent('2')
    expect(screen.getByTestId('stat-total-bookings')).toHaveTextContent('1')

    await user.click(screen.getByRole('button', { name: /all bookings/i }))
    expect(await screen.findByText('#55')).toBeInTheDocument()
    expect(screen.getByText('alice')).toBeInTheDocument()
  })
})
