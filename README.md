# Authentication System (Express + MongoDB)

This project implements:
- User registration
- User login
- Password management (change password, forgot password, reset password)

## Features

- JWT access token + rotating refresh token
- Refresh token persistence and revocation
- HTTP-only cookie for refresh token
- Password strength policy enforcement
- Forgot/reset password with expiring reset tokens
- Development mail mock (console output) with SMTP-ready production configuration
- Basic frontend pages to test all auth flows

## Setup

1. Install dependencies:

   npm install

2. Create environment file:

   Copy `.env.example` to `.env` and set values.

3. Start MongoDB locally and update `MONGODB_URI` if needed.

4. Run development server:

   npm run dev

Server runs at `http://localhost:3000` by default.

## API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me` (Bearer access token)
- `POST /api/auth/change-password` (Bearer access token)
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

## Frontend Pages

- `/` landing page
- `/register.html`
- `/login.html`
- `/forgot-password.html`
- `/reset-password.html`
- `/dashboard.html`

## Notes

- In development without SMTP settings, reset emails are printed to the server console.
- Reset links point to `APP_BASE_URL/reset-password.html`.
