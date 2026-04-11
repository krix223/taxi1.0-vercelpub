# Flex Taxi - Professional Taxi Booking System

A modern, full-featured taxi booking system for Durres, Albania with real-time availability, driver management, hotel partnerships, and a secure admin panel with 2FA authentication.

## ✨ Features

### Public Booking
- **Modern UI** - Beautiful dark theme with smooth animations, fully responsive
- **Real-time Availability** - Check available time slots based on existing bookings
- **Instant Booking** - Quick booking with automatic sequential order IDs (#00001, #00002, etc.)
- **Hotel Landing Pages** - Custom branded booking pages for partner hotels
- **Hotel-Specific Pricing** - Different pricing per hotel partner
- **Airport Transfers** - Special handling with flight number requirements
- **Booking Cancellation** - Secure cancellation using cancel tokens
- **24/7 Operation** - Configurable business hours (default: 24 hours)

### Admin Panel
- **Secure 2FA Login** - Telegram-based two-factor authentication
- **Calendar View** - Visual month-view calendar with color-coded bookings
- **Driver Management** - Full CRUD for drivers (name, phone, car, plate)
- **Booking Management** - Assign drivers, confirm bookings, update status
- **Reservation Numbers** - Generate human-friendly codes (R-YYMMDD-XXXX)
- **Past Rides** - View completed rides from last 30 days
- **Daily Driver Reports** - Filter and print daily rides per driver
- **WhatsApp Integration** - Contact passengers/drivers with pre-filled messages
- **Settings** - Configure pricing, limits, Telegram notifications

### Security
- **Rate Limiting** - 100 bookings/hour per IP protection
- **Input Validation** - Server-side sanitization and validation
- **CSRF Protection** - Origin/Referer header validation
- **Security Headers** - CSP, X-Frame-Options, X-XSS-Protection
- **IP Lockout** - Automatic lockout after failed login attempts
- **Session Management** - Secure tokens with expiration

### Notifications
- **Telegram Notifications** - Real-time alerts for:
  - New bookings
  - Booking confirmations
  - Driver assignments
  - Status changes
  - 2FA codes
- **Reminder System** - Automatic reminders 2 hours before bookings
- **Super Admin Alerts** - Security monitoring and failed login alerts

## 🛠️ Tech Stack

- **Backend**: Node.js 18+ with Express
- **Database**: SQLite (better-sqlite3) with WAL mode
- **Notifications**: Telegram Bot API
- **Frontend**: Vanilla JavaScript (no build step)
- **Styling**: Modern CSS with CSS variables

## 📋 Requirements

- Node.js 18 or higher
- Telegram account (for notifications and 2FA)
- npm or yarn

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Telegram Bots

**Main Bot** (booking notifications & admin 2FA):
1. Create bot via [@BotFather](https://t.me/botfather)
2. Get bot token
3. Start chat with bot
4. Get chat ID: `https://api.telegram.org/bot<TOKEN>/getUpdates`

**Super Admin Bot** (security alerts & super admin 2FA):
- Create separate bot via [@BotFather]
- Follow same process as above

### 3. Configure Environment

Copy `env-template.txt` to `.env` and fill in:

```env
# Required
ADMIN_USER=taxiadmin
ADMIN_PASS=your_secure_password
ADMIN_TOKEN=your_admin_token
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id

# Optional
SUPERADMIN_BOT_TOKEN=your_superadmin_bot_token
SUPERADMIN_CHAT_ID=your_superadmin_chat_id
ALLOWED_ORIGINS=https://yourdomain.com
```

### 4. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

### 5. Access Application

- **Public Site**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/0/1/admin

## ⚙️ Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ADMIN_USER` | Yes | Admin username |
| `ADMIN_PASS` | Yes | Admin password (disables login if not set) |
| `ADMIN_TOKEN` | Yes | Admin session token |
| `TELEGRAM_BOT_TOKEN` | Yes | Main Telegram bot token |
| `TELEGRAM_CHAT_ID` | Yes | Main Telegram chat ID |
| `SUPERADMIN_BOT_TOKEN` | No | Super admin bot token |
| `SUPERADMIN_CHAT_ID` | No | Super admin chat ID |
| `ALLOWED_ORIGINS` | Production | Comma-separated allowed origins |
| `PORT` | No | Server port (default: 3000) |
| `NODE_ENV` | No | Environment (development/production) |
| `TIMEZONE` | No | Timezone (default: Europe/Tirane) |
| `SLOT_MINUTES` | No | Booking slot duration (default: 30) |
| `BUSINESS_START` | No | Business start time (default: 00:00) |
| `BUSINESS_END` | No | Business end time (default: 23:59) |
| `PRICE_LABEL` | No | Default price label (default: €25 / ride) |

## 📡 API Reference

### Public Endpoints

#### `GET /api/public-config`
Returns public configuration.

**Response:**
```json
{
  "priceLabel": "€25 / ride",
  "slotMinutes": 30,
  "timezone": "Europe/Tirane"
}
```

#### `GET /api/availability?date=YYYY-MM-DD`
Returns available time slots for a date.

**Response:**
```json
{
  "date": "2025-01-27",
  "slots": [
    {
      "label": "10:00",
      "startISO": "2025-01-27T10:00:00Z",
      "endISO": "2025-01-27T10:30:00Z"
    }
  ]
}
```

#### `POST /api/book`
Creates a new booking.

**Request:**
```json
{
  "name": "John Doe",
  "phone": "+35561234567",
  "pickup": "Hotel X",
  "dropoff": "Airport",
  "date": "2025-01-27",
  "time": "10:00",
  "notes": "Please wait at lobby",
  "flightNumber": "FR1234",
  "source": "hotel-x"
}
```

**Response:**
```json
{
  "ok": true,
  "id": 1,
  "orderId": "#00001",
  "cancelToken": "secret_token"
}
```

#### `POST /api/cancel`
Cancels a booking.

**Request:**
```json
{
  "id": 1,
  "cancelToken": "secret_token"
}
```

#### `GET /api/hotels/:slug`
Returns hotel information.

### Admin Endpoints (Protected)

All admin endpoints require authentication via:
1. `POST /api/admin/login` - Step 1: Verify credentials
2. `POST /api/admin/login/verify-2fa` - Step 2: Verify 2FA code
3. Include `X-Admin-Token` header in subsequent requests

#### Bookings

- `GET /api/admin/bookings?from=YYYY-MM-DD&to=YYYY-MM-DD&past=true`
- `PATCH /api/admin/bookings/:id/assign` - Assign driver
- `POST /api/admin/bookings/:id/confirm` - Confirm booking
- `PATCH /api/admin/bookings/:id/status` - Update status
- `DELETE /api/admin/bookings/:id` - Delete booking

#### Drivers

- `GET /api/admin/drivers?activeOnly=true`
- `POST /api/admin/drivers` - Create driver
- `PATCH /api/admin/drivers/:id` - Update driver
- `DELETE /api/admin/drivers/:id` - Delete driver

#### Hotels

- `GET /api/admin/hotels?activeOnly=true`
- `POST /api/admin/hotels` - Create hotel
- `PUT /api/admin/hotels/:id` - Update hotel
- `DELETE /api/admin/hotels/:id` - Delete hotel
- `POST /api/admin/hotels/:id/banner` - Upload banner

#### Settings

- `GET /api/admin/settings`
- `PATCH /api/admin/settings`

#### Super Admin

- `GET /api/admin/superadmin`
- `POST /api/admin/superadmin/request-2fa`
- `POST /api/admin/superadmin/verify-2fa`
- `PATCH /api/admin/superadmin`
- `POST /api/admin/superadmin/test`

#### Database

- `POST /api/admin/database/clear-request` - Request 2FA for clear
- `POST /api/admin/database/clear-verify` - Clear all data (⚠️ destructive)

## 📁 Project Structure

```
Taxi-0.1.2/
├── server/
│   ├── index.js              # Express server & API routes
│   └── lib/
│       ├── config.js         # Configuration loader
│       ├── db.js             # Database operations
│       ├── security.js       # Security utilities
│       ├── simpleCalendar.js # Availability logic
│       └── telegram.js       # Telegram integration
├── public/
│   ├── index.html            # Landing page
│   ├── booking.html          # Booking form
│   ├── hotel.html            # Hotel landing page
│   ├── admin.html            # Admin panel UI
│   ├── thank-you.html        # Booking confirmation
│   ├── styles.css            # All styling
│   ├── app.js                # Public booking logic
│   ├── admin.js              # Admin panel logic
│   ├── hotel.js              # Hotel page logic
│   └── images/
│       └── hotels/           # Hotel banners
├── data/
│   └── app.db                # SQLite database
├── package.json
├── railway.json              # Railway deployment config
├── env-template.txt          # Environment template
├── recover-superadmin.sh     # Recovery utility
└── README.md
```

## 🚀 Deployment

### Railway

1. Connect your Git repository
2. Set environment variables in Railway dashboard
3. Deploy automatically on push

### Production Checklist

- [ ] Set all required environment variables
- [ ] Configure `ALLOWED_ORIGINS` for CORS
- [ ] Set `NODE_ENV=production`
- [ ] Use strong passwords and tokens
- [ ] Enable HTTPS/SSL
- [ ] Set up database backups
- [ ] Configure process manager (PM2 recommended)
- [ ] Set up monitoring/health checks

### PM2 Process Manager

```bash
# Start
npm run pm2:start

# Stop
npm run pm2:stop

# Restart
npm run pm2:restart

# View logs
npm run pm2:logs
```

## 🔐 Security

- **2FA Authentication** - Telegram-based for admin and super admin
- **Rate Limiting** - 100 bookings/hour per IP
- **Input Validation** - Server-side sanitization
- **CSRF Protection** - Origin/Referer validation
- **Security Headers** - CSP, X-Frame-Options, etc.
- **IP Lockout** - Automatic after 5 failed login attempts
- **SQL Injection Protection** - Prepared statements
- **XSS Protection** - Input sanitization and headers

## 🐛 Troubleshooting

### Admin Login Not Working
- Verify `ADMIN_PASS` is set in environment
- Check Telegram bot is configured for 2FA
- Verify admin URL slug is correct

### Telegram Notifications Not Sending
- Verify `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set
- Check bot token is valid
- Ensure you've started a chat with the bot

### Database Errors
- Check `data/` directory has write permissions
- Verify SQLite is installed
- Check database file isn't locked

### CORS Errors
- Set `ALLOWED_ORIGINS` in production
- Include protocol (https://) in origins
- No trailing slashes in origins

## 📝 License

Private project - All rights reserved

---

**Flex Taxi** - Your Reliable Ride in Durres, Albania 🚕
