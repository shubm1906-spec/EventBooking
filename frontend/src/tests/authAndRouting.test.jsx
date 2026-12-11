import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AppRoutes } from '../App'
import { AuthContext } from '../context/AuthContext'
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

function renderWithAuth(authOverrides = {}, initialEntries = ['/']) {
  const defaultAuth = {
    user: null,
    isAuthenticated: false,
    isAdmin: false,
    initializing: false,
    login: vi.fn(),
    loginAdmin: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  }

  return {
    auth: defaultAuth,
    ...render(
      <AuthContext.Provider value={defaultAuth}>
        <MemoryRouter initialEntries={initialEntries}>
          <AppRoutes />
        </MemoryRouter>
      </AuthContext.Provider>
    ),
  }
}

describe('Authentication, Protected Routes & Role-based UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    eventService.getUpcomingEvents.mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
  })

  it('validates and submits the login form and displays API errors', async () => {
    const user = userEvent.setup()
    const loginMock = vi
      .fn()
      .mockRejectedValueOnce({ response: { data: { detail: 'Invalid username/email or password.' } } })
      .mockResolvedValueOnce({ id: 1, username: 'alice', role: 'user' })

    renderWithAuth({ login: loginMock }, ['/login'])

    await user.click(screen.getByRole('button', { name: /sign in/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/please enter both/i)

    await user.type(screen.getByLabelText(/email or username/i), 'alice@example.com')
    await user.type(screen.getByLabelText(/password/i), 'wrongpass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid username\/email or password/i)

    await user.clear(screen.getByLabelText(/password/i))
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenLastCalledWith({
        identifier: 'alice@example.com',
        password: 'StrongPass123!',
      })
    })
  })

  it('validates password matching and submits the registration form', async () => {
    const user = userEvent.setup()
    const registerMock = vi.fn().mockResolvedValue({ id: 2, username: 'newuser', role: 'user' })

    renderWithAuth({ register: registerMock }, ['/register'])

    await user.type(screen.getByLabelText(/^username/i), 'newuser')
    await user.type(screen.getByLabelText(/email address/i), 'new@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!')
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123!')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(/passwords do not match/i)
    expect(registerMock).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText(/confirm password/i))
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass123!')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        username: 'newuser',
        email: 'new@example.com',
        password: 'StrongPass123!',
        confirm_password: 'StrongPass123!',
      })
    })
  })

  it('redirects unauthenticated users from protected routes to login', async () => {
    renderWithAuth({ isAuthenticated: false }, ['/my-bookings'])
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument()
  })

  it('hides Admin Dashboard link and redirects non-admin users from /admin to /admin/login', async () => {
    renderWithAuth(
      {
        user: { id: 1, username: 'alice', role: 'user' },
        isAuthenticated: true,
        isAdmin: false,
      },
      ['/admin']
    )

    expect(screen.queryByRole('link', { name: /admin dashboard/i })).not.toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: /administrator sign in/i })
    ).toBeInTheDocument()
  })

  it('submits separate admin login form via loginAdmin', async () => {
    const user = userEvent.setup()
    const loginAdminMock = vi.fn().mockResolvedValue({ id: 9, username: 'admin', role: 'admin' })

    renderWithAuth({ loginAdmin: loginAdminMock }, ['/admin/login'])

    await user.type(screen.getByLabelText(/admin email or username/i), 'admin@example.com')
    await user.type(screen.getByLabelText(/password/i), 'MyAdminSecret123!')
    await user.click(screen.getByRole('button', { name: /sign in as admin/i }))

    await waitFor(() => {
      expect(loginAdminMock).toHaveBeenCalledWith({
        identifier: 'admin@example.com',
        password: 'MyAdminSecret123!',
      })
    })
  })

  it('shows Admin Dashboard link only for admin users', async () => {
    renderWithAuth(
      {
        user: { id: 9, username: 'admin', role: 'admin' },
        isAuthenticated: true,
        isAdmin: true,
      },
      ['/']
    )

    expect(await screen.findByRole('link', { name: /admin dashboard/i })).toBeInTheDocument()
  })
})
