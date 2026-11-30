# Sweety – Blood Glucose Tracker

Sweety is a small web app where a diabetes patient records up to four blood glucose readings per day and views daily, month-to-date and previous-month reports.

Built for the Kenpath full-stack assignment with a React frontend, a Node.js + Express API and a PostgreSQL database.

## Features

- Register and log in (passwords hashed with bcrypt, sessions via JWT)
- Add, view, edit and delete readings (4 time slots per day: Morning (fasting), After breakfast, After lunch, After dinner)
- Validation on the server (and clear error messages in the UI) for value range, duplicate slot, four readings per day and future dates
- Reports: daily, month-to-date and previous month, each showing highest, lowest, average (1 decimal) and count, with a friendly empty state
- A user can only ever see and change their own data
- Responsive layout for desktop and mobile

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Axios, plain CSS |
| Backend | Node.js, Express, node-postgres (`pg`), bcrypt, jsonwebtoken, dotenv, cors |
| Database | PostgreSQL |
| Tests | Jest, Supertest |

## Project structure

```
sweety-glucose-tracker/
├── client/                 React app (Vite)
│   └── src/
│       ├── components/     Reusable UI (forms, tables, report panel, route guards)
│       ├── pages/          Login, Register, Dashboard, Readings, Reports
│       ├── services/       Axios instance and API functions
│       ├── context/        Authentication state
│       ├── hooks/          useAuth, useReport
│       └── styles/
├── server/
│   ├── src/
│   │   ├── config/         Database pool and schema.sql
│   │   ├── controllers/    Request/response handling
│   │   ├── routes/
│   │   ├── middleware/     JWT authentication
│   │   ├── services/       Business logic and SQL
│   │   ├── validators/
│   │   ├── utils/
│   │   └── app.js
│   ├── scripts/            initDb.js, seed.js
│   ├── tests/              Jest + Supertest
│   └── server.js
├── .env.example
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- PostgreSQL 13 or newer (the schema uses `gen_random_uuid()`)
- Git

## Installation

```bash
git clone https://github.com/<your-username>/sweety-glucose-tracker.git
cd sweety-glucose-tracker

cd server && npm install
cd ../client && npm install
```

## Database setup

1. Create two databases, one for development and one for tests:

   ```bash
   psql -U postgres -c "CREATE DATABASE sweety_db;"
   psql -U postgres -c "CREATE DATABASE sweety_test_db;"
   ```

   (You can also create them in pgAdmin.)

2. Configure the environment (next section), then create the tables:

   ```bash
   cd server
   npm run db:init         # development database
   npm run db:init:test    # test database
   ```

`npm run db:reset` drops and recreates the development tables (this deletes all data).

## Environment variables

Copy the example file to `server/.env` and edit it:

```bash
# from the project root
cp .env.example server/.env          # macOS / Linux
Copy-Item .env.example server\.env   # Windows PowerShell
```

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `DATABASE_URL` | PostgreSQL connection string for development |
| `TEST_DATABASE_URL` | Connection string for the **separate** test database (must differ from `DATABASE_URL`) |
| `JWT_SECRET` | Long random string used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `CLIENT_URL` | Allowed CORS origin (the frontend URL) |
| `NODE_ENV` | `development` |

If your database password contains special characters, URL-encode them in the connection string (for example `@` becomes `%40`).

The frontend needs no configuration. It calls `http://localhost:5000/api` by default; to change that, create `client/.env` with `VITE_API_URL=<your API url>`.

## Running the app

```bash
# Terminal 1 - API on http://localhost:5000
cd server
npm run dev

# Terminal 2 - frontend on http://localhost:5173
cd client
npm run dev
```

Health checks: `GET /api/health` and `GET /api/health/db`.

## Demo credentials and seed script

```bash
cd server
npm run seed
```

This creates a demo user and fills the previous month plus the current month up to today with sample readings (several time slots per day), so all three reports have data. Running it again resets the demo user's data.

| | |
|---|---|
| Email | `demo@sweety.app` |
| Password | `Demo@1234` |

## Running the tests

```bash
cd server
npm run db:init:test    # once
npm test
```

Tests use the separate test database (`TEST_DATABASE_URL`), and the code refuses to run against the development database. They cover registration, login, authorization, every reading validation rule, updates and deletes, access to another user's data, simultaneous requests, and all three reports (including empty reports, the January to December transition and leap years).

## API documentation

All responses are JSON: `{ "success": true, "data": ... }` on success, and `{ "success": false, "message": "...", "errors": { field: message } }` on failure (`errors` appears for validation failures). Protected routes need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register (`name`, `email`, `password`) |
| POST | `/api/auth/login` | No | Log in (`email`, `password`); returns `token` and `user` |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/readings` | Yes | Your readings; optional `?date=YYYY-MM-DD` |
| POST | `/api/readings` | Yes | Add a reading (`reading_date`, `time_slot`, `value`) |
| PUT | `/api/readings/:id` | Yes | Replace a reading (all three fields required) |
| DELETE | `/api/readings/:id` | Yes | Delete a reading |
| GET | `/api/reports/daily` | Yes | Stats and readings for `?date=` |
| GET | `/api/reports/month-to-date` | Yes | 1st of the month through `?date=` |
| GET | `/api/reports/monthly` | Yes | The whole month before the month of `?date=` |

`time_slot` is one of `morning`, `after_breakfast`, `after_lunch`, `after_dinner`. For reports, `date` defaults to today.

**Add a reading**

```http
POST /api/readings
{ "reading_date": "2026-10-15", "time_slot": "morning", "value": 110 }

201 Created
{ "success": true, "message": "Reading added successfully.",
  "data": { "reading": { "id": "<uuid>", "reading_date": "2026-10-15", "time_slot": "morning", "value": 110, "created_at": "...", "updated_at": "..." } } }
```

**Month-to-date report**

```http
GET /api/reports/month-to-date?date=2026-10-15

200 OK
{ "success": true,
  "data": { "report": { "type": "month_to_date", "selected_date": "2026-10-15",
    "start_date": "2026-10-01", "end_date": "2026-10-15",
    "highest": 170, "lowest": 90, "average": 122.5, "total_readings": 4, "is_empty": false } } }
```

With no readings, a report returns `200` with `is_empty: true`, `null` values, `total_readings: 0` and the message "No readings recorded for this period."

### Validation rules and messages

| Rule | Message | Status |
|---|---|---|
| Value missing | Please enter a glucose value. | 400 |
| Not a whole number from 40 to 600 | Value must be between 40 and 600 mg/dl. | 400 |
| Date in the future | Date cannot be in the future. | 400 |
| Same slot twice on one date | You already have an After lunch reading for this date. | 409 |
| More than four readings in a day | You can add only 4 readings per day. | 409 |

## Screenshots

| | |
|---|---|
| Login | ![Login](docs/screenshots/01-login.png) |
| Register (validation) | ![Register](docs/screenshots/02-register.png) |
| Dashboard | ![Dashboard](docs/screenshots/03-dashboard.png) |
| Readings and validation | ![Readings](docs/screenshots/04-readings.png) |
| Edit reading | ![Edit](docs/screenshots/05-edit.png) |
| Reports | ![Reports](docs/screenshots/06-reports.png) |
| Empty state | ![Empty](docs/screenshots/07-empty-state.png) |
| Mobile view | ![Mobile](docs/screenshots/08-mobile.png) |

## Notes

### Assumptions

- Slot names are shown as "Morning (fasting)", "After breakfast", "After lunch" and "After dinner". Messages use these labels.
- Reading dates are plain calendar dates (no time zone). "Future" is judged against the server's local date.
- The monthly report covers the whole calendar month before the month of the selected date (selected 15 Oct gives 1 to 30 Sep).
- Reports accept any date; future dates simply return the empty state.
- When a day already has four readings, adding another gives the "4 per day" message. The duplicate-slot message appears only when the day is not full.
- `PUT` replaces the whole reading, and the final state is validated. The reading being edited is not counted against the daily limit.
- Another user's reading returns 404 (not 403), so IDs can't be probed. Emails are stored in lowercase, and passwords must be 8 to 72 characters.

### How the limits are enforced

Input rules are checked on the server, and the database also has constraints: a unique key on (user, date, slot), a check on the value range, and a check on the slot names. Because only four slots exist, the database can never hold more than four readings for a day. Each create or update also runs in a transaction that locks the user's row, so simultaneous requests are processed one at a time and always return the correct message.

### Security notes and limitations

- The JWT is kept in `localStorage`, which is simple but is **not** the most secure option for production: any XSS bug could read it. A production app should use an `HttpOnly`, `Secure`, `SameSite` cookie (with CSRF protection), short-lived access tokens with refresh tokens, and a strict Content-Security-Policy.
- Logging out only clears the token in the browser. There is no server-side token revocation, so a token stays valid until it expires.
- There is no rate limiting on login, no email verification and no password reset.
- `GET /api/readings` returns all of a user's readings (no pagination).
- Only the backend has automated tests. The frontend was tested manually.

### What I would improve with more time

- Pagination for readings and a monthly line chart (Recharts)
- Docker Compose for PostgreSQL and the app
- Frontend tests with React Testing Library
- Rate limiting and security headers (helmet), and httpOnly cookie sessions
- Password reset, CSV export, and an optional doctor role that can view assigned patients' reports