# Taxi Shuttle Service

Minimalistic taxi shuttle website with Google Calendar availability. Customers select a date, see only free time slots (from your Google Calendar), and place an order.

## Features
- Minimal, clean UI (HTML/CSS/JS) with a prominent price label and "Order Taxi" button
- Availability fetched from Google Calendar FreeBusy for the chosen day
- Slot duration and business hours configurable
- Booking creates an event in your Google Calendar

## Tech
- Node.js + Express server
- Google Calendar API (`googleapis`)
- Vanilla JS frontend, no build step

## Setup

1) Requirements
- Node.js 18+
- A Google account with a calendar to accept bookings

2) Create OAuth credentials + refresh token
- In Google Cloud Console, enable the "Google Calendar API" for your project
- Create OAuth 2.0 credentials (type: Web app or Desktop). Add test users if app is in testing.
- Obtain a refresh token for offline access for your account that owns the target calendar.
  - For Desktop app: authorize once with `access_type=offline` to get a refresh token
  - Alternatively, use your own method/script to obtain a refresh token

3) Configure environment
- Copy `.env.example` to `.env` and fill values:
```
PORT=3000
TIMEZONE=Europe/Tirane
PRICE_LABEL=€25 / ride
SLOT_MINUTES=30
BUSINESS_START=08:00
BUSINESS_END=20:00
CALENDAR_ID=your_calendar_id@example.com
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REFRESH_TOKEN=...
```
Notes:
- `CALENDAR_ID` is often your Gmail (e.g., `name@gmail.com`) or a specific calendar's ID.
- `TIMEZONE` should match your local zone.
- Business hours and slot duration drive the availability generation.

4) Install & run
```
npm install
npm run dev
```
Open http://localhost:3000

## API
- GET `/api/public-config` → public settings for UI (price, slot, timezone)
- GET `/api/availability?date=YYYY-MM-DD` → list of free slots for that date
- POST `/api/book` JSON body:
```
{
  "name": "John Doe",
  "phone": "+355 6x xxx xxxx",
  "pickup": "Address A",
  "dropoff": "Address B",
  "notes": "optional",
  "flightNumber": "optional, required if pickup or dropoff contains 'airport'",
  "date": "2025-11-01",
  "time": "10:00"
}
```
Creates a booking saved locally in SQLite and attempts to create a Google Calendar event for `SLOT_MINUTES` starting at `time` in `TIMEZONE`.
Response example:
```
{ "ok": true, "id": 1, "orderId": "#00001", "eventId": "...optional...", "htmlLink": "...optional...", "cancelToken": "<keep this secret>" }
```
Notes:
- `orderId` is a short, sequential code like `#00001` generated at booking time. Share this with the customer as their reference.
- Admins can later generate a more formal `reservationNumber` by confirming the booking in the Admin panel (the two can coexist).

- POST `/api/cancel` JSON body:
```
{ "id": 1, "cancelToken": "<the token returned when booking>" }
```
Marks the booking as cancelled locally and tries to delete the calendar event if it exists.

## Customization
- Change palette/branding in `public/styles.css`
- Update price label via `PRICE_LABEL` env var
- Adjust business hours and slot length via env

## Deployment
- Any Node host (Render, Railway, Fly.io, Heroku, VPS)
- Set your environment variables in the host
- Behind a reverse proxy/HTTPS for production

## Notes & Caveats
- Timezone handling uses your configured `TIMEZONE`. Ensure the calendar uses the same zone.
- We use OAuth2 refresh token for server-to-server access as your user. Consider a Service Account with domain-wide delegation if suitable.
- No authentication on the public booking endpoint; consider adding rate limiting or captcha in production.

## Project Structure
```
server/
  index.js                # Express server, routes
  lib/
    config.js             # Env and config
    googleCalendar.js     # FreeBusy + event creation
public/
  index.html              # Minimal UI
  styles.css
  app.js                  # UI logic
.env.example
```


## Admin Panel
An admin page is available at `/admin` to view all bookings in a calendar ("acalendar") layout, see pickup/dropoff, and assign a driver to each ride.

### Setup
- Set an admin token in your `.env`:
```
ADMIN_TOKEN=change_me_strong_token
```
- Restart the server and open http://localhost:3000/admin
- Enter the same token into the input box at the top-right and click "Use token".

### Admin APIs (protected by `X-Admin-Token` header)
- GET `/api/admin/bookings?from=YYYY-MM-DD&to=YYYY-MM-DD`
  - Returns bookings in the date range with optional driver info.
- PATCH `/api/admin/bookings/:id/assign` JSON body:
```
{ "driverId": 2 }   // or null to unassign
```
- PATCH `/api/admin/bookings/:id/status` JSON body:
```
{ "status": "completed" }   // one of: booked | cancelled | completed
```
- GET `/api/admin/drivers?activeOnly=true`
- POST `/api/admin/drivers` JSON body:
```
{ "name": "Jane", "phone": "+355..." }
```
- PATCH `/api/admin/drivers/:id` JSON body (any fields optional):
```
{ "name": "New name", "phone": "...", "active": true }
```

### Admin UI features
- Weekly calendar grid with business hours rows (08:00–20:00 by default)
- Each booking shows time, pickup → dropoff, and assigned driver
- Click a booking to open details and assign/unassign a driver
- Mark a booking as completed; cancelled bookings are dimmed and cannot be changed

