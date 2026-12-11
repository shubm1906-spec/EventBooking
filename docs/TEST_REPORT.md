# Test & Verification Report

## Backend Test Suite (`pytest` + `pytest-django`)

Command:

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Coverage Breakdown (39 Tests)
- **Authentication (`tests/test_auth.py` — 10 tests)**:
  - Successful registration (`201 Created`, PBKDF2 password hashing, forced `user` role)
  - Duplicate email (case-insensitive) and duplicate username rejection (`400 Bad Request`)
  - Invalid registration payload validation (`400 Bad Request`)
  - Login via username and via email (`200 OK`, JWT `access` + `refresh` tokens)
  - Invalid credentials rejection (`401 Unauthorized`)
  - Unauthenticated rejection and authenticated retrieval on `/api/auth/me`
  - Logout refresh-token blacklisting (`POST /api/auth/logout` invalidates `/api/auth/refresh`)
- **Events (`tests/test_events.py` — 10 tests)**:
  - Admin event creation (`201 Created`) and `available_seats` initialization
  - Non-admin (`403`) and unauthenticated (`401`) permission enforcement
  - Duplicate `event_code` rejection (case-insensitive)
  - Negative price, negative seats, and past date validation
  - Upcoming events listing excluding past events
  - Search and filtering (`name`, `venue`, `category`, price range, date range)
  - Admin update preserving booking consistency (rejects lowering `total_seats` below booked count; adjusts `available_seats` when capacity grows)
  - Admin event deletion and seat addition (`POST /api/events/:id/add-seats/`)
- **Bookings & Concurrency (`tests/test_bookings.py` — 19 tests)**:
  - Unauthenticated booking rejection (`401`)
  - Single-ticket and multi-ticket bookings, price snapshot preservation across later event price updates
  - Whole-number & minimum-quantity validation (`0`, `-1`, `-5`, `2.5`, `'2.5'`, `'abc'`, `True` all rejected with `400`)
  - Insufficient seats and past event booking rejection (`400`)
  - `/api/bookings/me/` ownership scoping
  - Cancellation status update and seat restoration
  - Double cancellation rejection (`400`), cross-user cancellation rejection (`403`), and post-start cancellation rejection (`400`)
  - Admin-only `/api/bookings/` listing
  - PostgreSQL `select_for_update()` multi-threaded concurrency test (`10` parallel threads competing for `5` seats: exactly `5` succeed with `201`, `5` fail with `400`, `available_seats == 0`)

## Frontend Test Suite (`Vitest` + `React Testing Library`)

Command:

```powershell
cd frontend
npm test
```

### Coverage Breakdown (10 Tests)
- `src/tests/authAndRouting.test.jsx` (5 tests):
  - Login form validation, API error rendering, and submission
  - Registration form password-match validation and submission
  - `ProtectedRoute` redirect for unauthenticated users
  - Admin route protection & hidden Admin nav link for regular users
  - Visible Admin nav link for admin users
- `src/tests/eventsBookingsAdmin.test.jsx` (5 tests):
  - Event card rendering, sold-out indicators, and category search filtering
  - Whole-number ticket validation, live total price calculation, and booking confirmation
  - Disabled booking UI for sold-out events
  - Booking status rendering and cancellation flow in `MyBookingsPage`
  - Admin dashboard stats and all-bookings tab
