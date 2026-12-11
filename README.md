# Event Ticket Booking System

A full-stack Event Ticket Booking System built using React and Django REST Framework. The application allows users to explore upcoming events, book tickets, manage their reservations, and provides administrative functionality for managing events.

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Running the Application](#running-the-application)
- [Application Screenshots](#application-screenshots)
- [API Overview](#api-overview)
- [Business Rules](#business-rules)
- [Testing](#testing)
- [Test Reports](#test-reports)
- [Test-Driven Development](#test-driven-development)
- [My AI Usage](#my-ai-usage)

---

## Project Overview

The Event Ticket Booking System is a web-based application developed to simplify event discovery and ticket reservations.

Users can create accounts, log in, browse upcoming events, search and filter events, book tickets, and manage their bookings. The application also provides administrative functionality for managing events and ticket availability.

The project follows a full-stack architecture, with a React frontend communicating with a Django REST Framework backend through REST APIs.

## Features

### User Authentication

- User registration.
- User login and authentication.
- Protected operations for authenticated users.

### Event Management

- Display upcoming events.
- Search and filter events.
- View event details and ticket availability.
- Create, update, and delete events through administrative functionality.
- Manage event seat availability.

### Ticket Booking

- Book one or multiple tickets.
- Validate ticket quantities.
- Check available seats before confirming a booking.
- Prevent bookings for events that have already started.
- Maintain individual booking records for users.

### Booking Management

- View personal booking history.
- Cancel eligible bookings.
- Restore ticket availability after successful cancellation.
- Prevent duplicate cancellations.
- Restrict users from accessing other users' bookings.

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React |
| Programming Language | JavaScript |
| Styling | HTML5, CSS3, Tailwind CSS |
| Frontend Build Tool | Vite |
| Backend | Python, Django |
| REST API | Django REST Framework |
| Authentication | Token-based authentication |
| Backend Testing | pytest |
| Frontend Testing | Vitest, React Testing Library |
| Version Control | Git and GitHub |

## Project Structure

```text
event-ticket-booking/
│
├── backend/
│   ├── tests/
│   ├── manage.py
│   ├── requirements.txt
│   └── ...
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── docs/
│   └── screenshots/
│
├── .gitignore
└── README.md
```

### Directory Description

- **backend/** – Contains the Django application, REST APIs, models, authentication, business logic, and backend tests.
- **frontend/** – Contains the React application, UI components, pages, and frontend tests.
- **docs/screenshots/** – Contains screenshots demonstrating the application.
- **README.md** – Contains project documentation and setup instructions.

## Prerequisites

Make sure the following software is installed:

- Python
- Node.js
- npm
- Git
- Visual Studio Code or another code editor

## Installation and Setup

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
```

Navigate to the project directory:

```bash
cd event-ticket-booking
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Apply database migrations:

```bash
python manage.py migrate
```

Create an administrator account:

```bash
python manage.py createsuperuser
```

Start the backend development server:

```bash
python manage.py runserver
```

The backend server will be available at:

```text
http://127.0.0.1:8000/
```

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the required dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will be available at the local URL displayed by Vite, normally:

```text
http://localhost:5173/
```

## Running the Application

To run the complete application:

1. Start the Django backend server.
2. Start the React frontend server in a separate terminal.
3. Open the frontend URL in your browser.
4. Register a new account or log in.
5. Browse available events.
6. Select an event and book tickets.
7. Visit the My Bookings section to manage reservations.

Both frontend and backend servers must be running for the application to work correctly.

## Application Screenshots

The following screenshots demonstrate the main application interfaces and workflows.

### 1. Login Page

![Login Page](docs/screenshots/01-login.png)

### 2. Registration Page

![Registration Page](docs/screenshots/02-register.png)

### 3. Events Dashboard

![Events Dashboard](docs/screenshots/03-events-dashboard.png)

### 4. Event Details and Ticket Booking

![Event Details and Ticket Booking](docs/screenshots/04-event-details.png)

### 5. My Bookings

![My Bookings](docs/screenshots/05-my-bookings.png)

### 6. Admin Dashboard

![Admin Dashboard](docs/screenshots/06-admin-dashboard.png)

## API Overview

The backend provides RESTful APIs for the following modules:

| Module | Description |
|---|---|
| Authentication | User registration and login |
| Events | Retrieve and browse events |
| Event Management | Create, update, and delete events |
| Bookings | Create and retrieve ticket bookings |
| Cancellation | Cancel eligible bookings and restore available seats |

The APIs handle request validation, authentication, authorization, and business logic.

## Business Rules

The application implements the following core business rules:

1. Every event must have a unique event code.
2. Ticket quantity must be a valid positive integer.
3. Users cannot book tickets for events that have already started.
4. A booking cannot exceed the available seat count.
5. Every booking is associated with the authenticated user.
6. Users can access their own booking records.
7. Users cannot cancel bookings belonging to other users.
8. A booking cannot be cancelled more than once.
9. Successful cancellation restores the booked tickets to the event's available seat count.
10. Booking cancellation is restricted according to the event start time.

## Testing

Testing is an important part of this project. Automated tests are used to validate application functionality, business rules, and expected behaviour.

### Backend Testing

The backend test suite was executed using pytest.

Run the backend tests from the `backend` directory:

```bash
python -m pytest -v
```

**Backend Test Result: 44 tests passed.**

The backend tests cover:

- Authentication.
- Event operations.
- Booking creation.
- Ticket quantity validation.
- Seat availability.
- Booking cancellation.
- User authorization.
- Concurrent booking scenarios.

### Frontend Testing

The frontend test suite uses Vitest and React Testing Library.

Run frontend tests from the `frontend` directory:

```bash
npm run test
```

For verbose test output:

```bash
npm run test -- --reporter=verbose
```

### Frontend Linting

Run the following command to check code quality:

```bash
npm run lint
```

### Production Build

To generate the frontend production build:

```bash
npm run build
```

## Test Reports

Test execution reports are maintained in the project repository.

- **Backend:** `backend/test-report.txt`
- **Frontend:** `frontend/test-report.txt`

These reports contain the recorded output of the respective test executions.

## Test-Driven Development

The project follows the Test-Driven Development (TDD) approach, particularly for backend business logic.

The development process is based on the Red-Green-Refactor cycle:

### Red

Write a test case describing the expected behaviour and verify that it fails when the functionality is not implemented correctly.

### Green

Implement the minimum code required to make the test pass.

### Refactor

Improve code structure, readability, and maintainability while ensuring that all tests continue to pass.

This approach helps identify errors early and ensures that important business rules are covered by automated tests.

## My AI Usage

AI tools were used as development assistants throughout this assessment. They helped with understanding requirements, exploring implementation approaches, frontend development, debugging, and testing.

### ChatGPT

ChatGPT was used for:

- Understanding the assessment requirements.
- Breaking down project requirements into manageable development tasks.
- Understanding backend and frontend concepts.
- Exploring implementation approaches for different features.
- Discussing API workflows and application architecture.
- Understanding test cases and debugging errors.
- Reviewing technical approaches and clarifying development concepts.

### Google Antigravity

Google Antigravity was used for:

- Assisting with React frontend development.
- Creating and refining user interface components.
- Implementing frontend functionality.
- Debugging frontend and backend integration issues.
- Assisting with test development and resolving development errors.

### Reflection

AI tools helped improve development efficiency and made it easier to understand unfamiliar concepts, investigate errors, and explore different implementation approaches.

However, AI-generated suggestions were treated as assistance rather than automatically accepted solutions. The code and suggestions were reviewed, adjusted, and tested to verify their correctness.

Using these tools also helped improve my understanding of full-stack development, debugging, testing, and problem-solving.

---

**Developed as part of the Incubyte Software Craftsperson Apprentice assessment.**