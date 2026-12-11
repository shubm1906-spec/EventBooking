<<<<<<< HEAD
# TicketFlow — Event Ticket Booking System

Incubyte Software Craftsperson Apprentice Assessment

## 1. Project Introduction

TicketFlow is a full-stack Event Ticket Booking System built with **Django REST Framework**, **PostgreSQL**, and **React (Vite + Tailwind CSS)**. It allows users to discover upcoming events, search and filter by multiple criteria, book tickets with real-time seat locking, and cancel upcoming bookings, while giving administrators dedicated controls to manage events, seat capacity, and platform bookings.

## 2. Project Objectives

- Build a clean, modular, test-driven full-stack web application with separated backend API and React SPA frontend.
- Enforce strict business rules on the backend (unique event codes, price snapshots at booking time, whole-number ticket validation, ownership checks, and pre-start cancellation rules).
- Prevent seat overselling under concurrent booking requests using PostgreSQL row-level locking (`select_for_update()`) inside atomic database transactions (`transaction.atomic()`).
- Follow Test-Driven Development (RED–GREEN–REFACTOR) across backend and frontend suites.

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Python 3.15, Django 6.1.4, Django REST Framework 3.18.3, Simple JWT 5.5.1, django-cors-headers 4.9.0, python-dotenv 1.2.4, psycopg 3.3.10 |
| **Database** | PostgreSQL 19 |
| **Frontend** | React 19, Vite 8.4 (JavaScript), Tailwind CSS 4.3, React Router DOM 7, Axios |
| **Testing** | pytest, pytest-django, DRF `APIClient`, Vitest, React Testing Library, jsdom |
| **Version Control** | Git |

## 4. Features

- **JWT Authentication & Roles**: Registration, login via email or username, token refresh, logout refresh-token blacklisting, and role-based access (`admin` / `user`).
- **Event Discovery & Search**: Browse upcoming events, search by keyword (`name`, `venue`, `event_code`, `description`), and filter by category (`Concert`, `Conference`, `Sports`, `Theatre`, `Other`), venue, date range, and price range.
- **Transactional Ticket Booking**: Live total price calculation, whole-number seat validation, atomic seat decrement under `SELECT ... FOR UPDATE`, and booking-time ticket price snapshotting.
- **My Bookings & Cancellation**: View booking history, status badges, and cancel confirmed upcoming bookings with automatic seat restoration.
- **Admin Dashboard**: Overview metrics, create/edit/delete events with booking consistency protection, add seats (`POST /api/events/:id/add-seats/`), and view all platform bookings.

## 5. Project Architecture

```text
event-ticket-booking-system/
├── backend/
│   ├── config/              # Django settings, root URLs, ASGI/WSGI
│   ├── apps/
│   │   ├── accounts/        # Custom User model, JWT auth services, permissions, views
│   │   ├── events/          # Event model, search/filter & seat consistency services
│   │   └── bookings/        # Booking model, atomic locking services, cancellation
│   ├── tests/               # pytest + pytest-django integration & concurrency suite
│   ├── manage.py
│   ├── pytest.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/      # Navbar, EventCard, ProtectedRoute, AlertBanner, StatusBadge
│   │   ├── context/         # AuthContext (JWT session & role state)
│   │   ├── hooks/           # useAuth
│   │   ├── layouts/         # MainLayout
│   │   ├── pages/           # HomePage, LoginPage, RegisterPage, EventDetailsPage, MyBookingsPage, AdminDashboardPage
│   │   ├── services/        # Axios instance + authService, eventService, bookingService
│   │   ├── tests/           # Vitest + React Testing Library test suites
│   │   ├── utils/           # Currency/date formatters & DRF error parser
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── docs/
├── prompts/                 # Raw AI conversation exports
├── .gitignore
└── README.md
```

## 6. Database Schema Explanation

### `users` (`apps.accounts.User`)
- Custom `AbstractUser` configured via `AUTH_USER_MODEL = 'accounts.User'` prior to initial migrations.
- Fields: `id`, `username`, `email` (unique, normalized lowercase), `password` (Django PBKDF2 hash), `role` (`admin` / `user`), `date_joined`.

### `events` (`apps.events.Event`)
- Fields: `id`, `event_code` (unique), `name`, `description`, `venue`, `category`, `event_date`, `event_time`, `ticket_price` (`DecimalField(10, 2)`), `total_seats`, `available_seats`, `created_at`, `updated_at`.
- Database constraints: `ticket_price >= 0`, `total_seats >= 0`, `available_seats >= 0`, `available_seats <= total_seats`.

### `bookings` (`apps.bookings.Booking`)
- Fields: `id`, `user` (FK → `users`), `event` (FK → `events`), `tickets`, `ticket_price_at_booking` (`DecimalField(10, 2)`), `total_price` (`DecimalField(12, 2)`), `booking_date`, `status` (`confirmed` / `cancelled`).
- Database constraints: `tickets >= 1`, `ticket_price_at_booking >= 0`, `total_price >= 0`.

## 7. API Documentation

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new standard user and issue JWT tokens |
| `POST` | `/api/auth/login` | Public | Regular user login (`username` or `email` + `password`; alias `/api/auth/user/login`) |
| `POST` | `/api/auth/admin/login` | Public | Separate administrator login portal (`role='admin'` required) |
| `POST` | `/api/auth/refresh` | Public | Obtain a new access token from a valid refresh token |
| `POST` | `/api/auth/logout` | Authenticated | Blacklist the refresh token |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |

### Events
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events/` | Public | List all upcoming events (admins may pass `?include_past=true`) |
| `GET` | `/api/events/search/` | Public | Filter by `q`, `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price` |
| `GET` | `/api/events/:id/` | Public | Retrieve event details |
| `POST` | `/api/events/` | Admin | Create a new event |
| `PUT` / `PATCH` | `/api/events/:id/` | Admin | Update event while preserving booked-seat consistency |
| `DELETE` | `/api/events/:id/` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats/` | Admin | Increment `total_seats` and `available_seats` (`{"seats": 50}`) |

### Bookings
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book/` | Authenticated | Book whole-number `tickets` inside `transaction.atomic()` + `select_for_update()` |
| `GET` | `/api/bookings/me/` | Authenticated | List bookings belonging to the authenticated user |
| `POST` | `/api/bookings/:id/cancel/` | Booking Owner | Cancel a confirmed upcoming booking and restore seats |
| `GET` | `/api/bookings/` | Admin | List all platform bookings |

## 8. Environment Configuration

Copy `backend/.env.example` to `backend/.env` and update values for your PostgreSQL instance:

```env
SECRET_KEY=replace-with-a-secure-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=event_booking_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Optionally copy `frontend/.env.example` to `frontend/.env` if customizing `VITE_API_BASE_URL` (defaults to `http://localhost:8000/api`).

## 9. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
```

To create an admin account for testing the Admin Dashboard:

```powershell
python manage.py createsuperuser
```

## 10. Frontend Setup

```powershell
cd frontend
npm install
```

## 11. How to Run the Application

**Start Backend (Terminal 1):**

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python manage.py runserver
```

**Start Frontend (Terminal 2):**

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

## 12. How to Run Backend Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pytest -v
```

Includes `39` tests covering authentication, event CRUD/search/permissions, booking validation, cancellation rules, and PostgreSQL multi-threaded concurrent booking safety.

## 13. How to Run Frontend Tests

```powershell
cd frontend
npm test
```

Includes `10` tests covering login/registration forms, route protection, role-based UI, event listing/filtering, ticket quantity validation, booking flow, cancellation flow, and admin dashboard.

## 14. Screenshots

- *(Screenshots of the running Home discovery page, Event Details booking view, My Bookings page, and Admin Dashboard can be captured from `http://localhost:5173` and placed under `docs/screenshots/` before final submission.)*

## 15. My AI Usage

- **AI Tools Used**: Antigravity AI coding assistant.
- **How AI Was Used**: Assisted with environment inspection and setup, scaffolding the Django (`accounts`, `events`, `bookings`) and React (`pages`, `components`, `services`, `context`) architecture, following RED–GREEN–REFACTOR TDD cycles, writing `pytest` and `Vitest` test suites, and verifying live PostgreSQL/CORS integration.
- **Development Tasks Assisted**:
  - Backend models, database constraints, DRF serializers, Simple JWT auth, atomic `select_for_update()` booking/cancellation services, and `pytest` tests.
  - Frontend Tailwind UI, Axios token-refresh interceptors, React Router protected routes, and Vitest + React Testing Library tests.
- **What I Reviewed and Modified**:
  - Reviewed system prerequisites, approved PostgreSQL schema reset for the custom `User` model, supplied local database configuration, and verified requirement alignment against the Incubyte assessment specification.
- **Reflection on AI-Assisted Development**:
  - Pairing strict TDD (writing failing tests first and verifying failures before implementation) with modular service layers caught edge cases early—such as DRF multi-field validation ordering on event creation, whole-number ticket coercion edge cases (`2.5`, `True`), and query parameter cleanup in frontend search filters.
  - Raw AI conversation exports should be placed unaltered inside the `prompts/` directory prior to final submission.
=======
# EventBooking
An Event Ticket Booking System that allows users to explore events, book tickets, and manage their reservations through a user-friendly platform. Built to simplify event discovery and ticket management with a seamless booking experience.
>>>>>>> 84895b1688ba5bb88d67b890750cb4163ffb778f
