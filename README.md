# Flex Taxi - Professional Taxi Booking System

A comprehensive, modern taxi booking system for Durres, Albania, featuring Google Calendar integration, real-time availability, driver management, and a full-featured admin panel with 2FA security.

## 🚀 Features

### Public Features
- **Modern, Responsive UI** - Beautiful dark theme with smooth animations and mobile-first design
- **Google Calendar Integration** - Real-time availability checking using Google Calendar FreeBusy API
- **Fixed Pricing** - Transparent, upfront pricing with no hidden charges
- **Instant Booking** - Quick and easy online booking with sequential order IDs (#00001, #00002, etc.)
- **Airport Transfers** - Special handling for airport rides with flight number requirements
- **Hotel Landing Pages** - Custom landing pages for partner hotels with branded booking experience
- **Booking Cancellation** - Customers can cancel bookings using secure cancel tokens
- **Multi-language Support** - Full Albanian translation for admin panel
- **24/7 Availability** - Configurable business hours (default: 24 hours)

### Admin Panel Features
- **Secure 2FA Login** - Two-factor authentication via Telegram for admin access
- **Calendar View** - Month-view calendar displaying all bookings with date boxes
- **Driver Management** - Full CRUD operations for drivers (name, phone, car plate, car model)
- **Booking Management** - View, assign drivers, confirm, update status, and delete bookings
- **Driver Assignment** - Assign drivers to bookings with automatic Telegram notifications
- **Sequential Order IDs** - Automatic generation of sequential order numbers (#00001, #00002, etc.)
- **Reservation Numbers** - Generate human-friendly reservation codes (R-YYMMDD-XXXX)
- **Past Rides View** - View completed rides from the last 30 days with statistics
- **Daily Rides by Driver** - Filter and view daily rides per driver with print functionality
- **WhatsApp Integration** - Contact passengers and drivers via WhatsApp with pre-filled messages
- **Booking Details** - Comprehensive booking information including IP, browser, and geolocation
- **Settings Management** - Configure price labels, Telegram chat IDs, booking limits
- **Database Management** - Clear all database with 2FA protection

### Super Admin Features
- **Super Admin Panel** - Higher-level administration with 2FA via separate Telegram bot
- **Security Monitoring** - Receive alerts for failed login attempts and system health
- **System Health Checks** - Monitor uptime and system status
- **Configuration Management** - Manage Super Admin Telegram settings

### Security Features
- **Rate Limiting** - Protection against booking spam (5 bookings per 15 minutes per IP)
- **2FA Authentication** - Telegram-based two-factor authentication for admin and super admin
- **Secure Headers** - XSS protection, frame options, content type options
- **Input Sanitization** - All user inputs are sanitized and validated
- **SQL Injection Protection** - Using prepared statements with better-sqlite3
- **CORS Configuration** - Configurable allowed origins for production
- **Session Management** - Secure session tokens with expiration
- **Admin Slug Protection** - Configurable admin panel URL (default: `/0/1/admin`)

### Notifications
- **Telegram Notifications** - Real-time notifications for:
  - New bookings
  - Booking confirmations
  - Booking cancellations
  - Status changes
  - Driver assignments
  - 2FA codes
- **Reminder System** - Automatic reminders 2 hours before bookings
- **Super Admin Alerts** - Security alerts for failed logins and system events

## 🛠️ Tech Stack

- **Backend**: Node.js 18+ with Express
- **Database**: SQLite (better-sqlite3) with WAL mode
- **Calendar**: Google Calendar API (googleapis)
- **Notifications**: Telegram Bot API
- **Frontend**: Vanilla JavaScript (no build step required)
- **Styling**: Modern CSS with CSS variables and gradients
- **File Upload**: Multer for hotel banner images

## 📋 Requirements

- Node.js 18 or higher
- A Google account with Google Calendar API enabled
- Telegram account (for notifications and 2FA)
- npm or yarn package manager

## 🔧 Installation

1. **Clone or download the repository**
   ```bash
   cd Taxi-0.1.2
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Google Calendar API**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable "Google Calendar API"
   - Create OAuth 2.0 credentials (Desktop app type recommended)
   - Obtain a refresh token for offline access
   - See [Google Calendar API Setup Guide](GOOGLE_CALENDAR_SETUP.md) for detailed instructions

4. **Set up Telegram Bots**
   - **Main Bot** (for booking notifications and admin 2FA):
     - Create a bot via [@BotFather](https://t.me/botfather) on Telegram
     - Get your bot token
     - Start a chat with your bot
     - Get your chat ID from `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
   - **Super Admin Bot** (for security alerts and super admin 2FA):
     - Create a separate bot via [@BotFather](https://t.me/botfather)
     - Get your bot token and chat ID (same process as above)

5. **Configure environment variables**
   - Copy `env-template.txt` to `.env`
   - Fill in all required values (see Configuration section below)

6. **Start the server**
   ```bash
   npm run dev
   ```
   Or for production:
   ```bash
   npm start
   ```

7. **Access the application**
   - Public site: http://localhost:3000
   - Admin panel: http://localhost:3000/0/1/admin (or your configured `ADMIN_SLUG`)

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration (comma-separated list of allowed origins)
ALLOWED_ORIGINS=

# Admin Authentication
ADMIN_USER=taxiadmin
ADMIN_PASS=your_secure_password_here
ADMIN_TOKEN=your_admin_token_here

# Admin Panel URL (default: /0/1/admin)
ADMIN_SLUG=0/1/admin

# Super Admin Password
SUPERADMIN_PASSWORD=your_superadmin_password

# Telegram - Booking Notifications & Admin 2FA
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_telegram_chat_id

# Telegram - Security Alerts & Super Admin 2FA
SUPERADMIN_BOT_TOKEN=your_superadmin_bot_token
SUPERADMIN_CHAT_ID=your_superadmin_chat_id

# Google Calendar API
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REFRESH_TOKEN=your_refresh_token
GOOGLE_CALENDAR_ID=primary

# Calendar Settings
CALENDAR_ID=primary
TIMEZONE=Europe/Tirane
SLOT_MINUTES=30
BUSINESS_START=00:00
BUSINESS_END=23:59
PRICE_LABEL=€25 / ride
```

### Important Notes

- **ADMIN_PASS**: Required for admin login. If not set, admin login will be disabled.
- **ADMIN_TOKEN**: Alternative authentication method (legacy, still supported).
- **TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID**: Required for booking notifications and admin 2FA. If not set, 2FA will be skipped.
- **SUPERADMIN_BOT_TOKEN & SUPERADMIN_CHAT_ID**: Required for super admin 2FA and security alerts.
- **GOOGLE_CALENDAR_ID**: Usually `primary` or your Gmail address (e.g., `name@gmail.com`).
- **TIMEZONE**: Should match your local timezone (default: Europe/Tirane for Albania).
- **BUSINESS_START & BUSINESS_END**: Set to `00:00` and `23:59` for 24-hour operation.

## 📡 API Reference

### Public APIs

#### GET `/api/public-config`
Returns public configuration (price label, slot duration, timezone).

**Response:**
```json
{
  "priceLabel": "€25 / ride",
  "slotMinutes": 30,
  "timezone": "Europe/Tirane"
}
```

#### GET `/api/availability?date=YYYY-MM-DD`
Returns available time slots for the specified date.

**Response:**
```json
{
  "date": "2025-01-27",
  "slots": [
    { "label": "10:00", "startISO": "2025-01-27T10:00:00Z", "endISO": "2025-01-27T10:30:00Z" },
    { "label": "10:30", "startISO": "2025-01-27T10:30:00Z", "endISO": "2025-01-27T11:00:00Z" }
  ]
}
```

#### POST `/api/book`
Creates a new booking.

**Request Body:**
```json
{
  "name": "John Doe",
  "phone": "+35561234567",
  "pickup": "Hotel X, Durres",
  "dropoff": "TIA Airport",
  "date": "2025-01-27",
  "time": "10:00",
  "notes": "Please wait at hotel lobby",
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
  "eventId": "abc123...",
  "htmlLink": "https://calendar.google.com/...",
  "cancelToken": "secret_token_here"
}
```

**Notes:**
- `flightNumber` is required if pickup or dropoff contains "airport"
- Phone number must be in E.164 format (e.g., +35561234567)
- `orderId` is automatically generated sequentially (#00001, #00002, etc.)

#### POST `/api/cancel`
Cancels a booking.

**Request Body:**
```json
{
  "id": 1,
  "cancelToken": "secret_token_here"
}
```

**Response:**
```json
{
  "ok": true,
  "message": "Booking cancelled"
}
```

#### GET `/api/hotels/:slug`
Returns hotel information for a specific slug.

**Response:**
```json
{
  "ok": true,
  "hotel": {
    "slug": "hotel-x",
    "displayName": "Hotel X",
    "bannerUrl": "/images/hotels/hotel-x.jpg",
    "priceLabel": "1600 ALL / 16 EUR",
    "active": 1
  }
}
```

### Admin APIs (Protected)

All admin APIs require authentication via:
- **2FA Login**: POST `/api/admin/login` → POST `/api/admin/login/verify-2fa`
- **Session Token**: Include in `X-Admin-Token` header

#### Booking Management

- **GET** `/api/admin/bookings?from=YYYY-MM-DD&to=YYYY-MM-DD&past=true`
  - Returns bookings in date range
  - `past=true` returns completed bookings from last 30 days

- **PATCH** `/api/admin/bookings/:id/assign`
  - Assigns a driver to a booking
  - Body: `{ "driverId": 2 }` or `{ "driverId": null }` to unassign
  - Automatically generates `orderId` if missing
  - Sends Telegram notification to driver

- **POST** `/api/admin/bookings/:id/confirm`
  - Confirms a booking and generates reservation number (R-YYMMDD-XXXX)
  - Automatically generates `orderId` if missing
  - Tags Google Calendar event with reservation number

- **PATCH** `/api/admin/bookings/:id/status`
  - Updates booking status
  - Body: `{ "status": "completed" }` (booked | cancelled | completed)

- **DELETE** `/api/admin/bookings/:id`
  - Permanently deletes a booking
  - Also deletes associated Google Calendar event

#### Driver Management

- **GET** `/api/admin/drivers?activeOnly=true`
  - Returns list of drivers

- **POST** `/api/admin/drivers`
  - Creates a new driver
  - Body: `{ "name": "John", "phone": "+35561234567", "carPlate": "AB123CD", "car": "Mercedes E-Class", "active": true }`

- **PATCH** `/api/admin/drivers/:id`
  - Updates driver information
  - Body: `{ "name": "New Name", "phone": "...", "carPlate": "...", "car": "...", "active": true }`

- **DELETE** `/api/admin/drivers/:id`
  - Deletes a driver (only if no active bookings)

#### Hotel Management

- **GET** `/api/admin/hotels?activeOnly=true`
  - Returns list of hotels

- **POST** `/api/admin/hotels`
  - Creates a new hotel
  - Body: `{ "slug": "hotel-x", "displayName": "Hotel X", "bannerUrl": "...", "priceLabel": "...", "active": true }`

- **PUT** `/api/admin/hotels/:id`
  - Updates hotel information

- **DELETE** `/api/admin/hotels/:id`
  - Deletes a hotel

- **POST** `/api/admin/hotels/:id/banner`
  - Uploads hotel banner image (multipart/form-data)
  - Field name: `banner`
  - Max size: 5MB
  - Formats: JPG, PNG

#### Settings

- **GET** `/api/admin/settings`
  - Returns current settings

- **PATCH** `/api/admin/settings`
  - Updates settings
  - Body: `{ "priceLabel": "...", "telegramChatId": "...", "maxPerSlot": 8, "maxPer3Hours": 20 }`

#### Super Admin

- **GET** `/api/admin/superadmin`
  - Returns super admin settings

- **POST** `/api/admin/superadmin/request-2fa`
  - Requests 2FA code for super admin access

- **POST** `/api/admin/superadmin/verify-2fa`
  - Verifies 2FA code for super admin access
  - Body: `{ "sessionId": "...", "code": "123456" }`

- **PATCH** `/api/admin/superadmin`
  - Updates super admin chat ID
  - Body: `{ "chatId": "..." }`

- **POST** `/api/admin/superadmin/test`
  - Sends test message to super admin Telegram

#### Database Management

- **POST** `/api/admin/database/clear-request`
  - Requests 2FA code for database clear operation

- **POST** `/api/admin/database/clear-verify`
  - Verifies 2FA code and clears all database data
  - Body: `{ "sessionId": "...", "code": "123456" }`
  - **WARNING**: This permanently deletes all bookings, drivers, hotels, and settings!

#### System

- **GET** `/api/admin/health`
  - Returns system health information (uptime, failed logins, etc.)

## 🎨 Customization

### Branding
- Update logo and brand name in `public/index.html`
- Modify color scheme in `public/styles.css` (CSS variables in `:root`)
- Update email addresses throughout the codebase

### Styling
- All colors are defined as CSS variables in `public/styles.css`
- Modern gradient system with accent colors
- Fully responsive design with mobile-first approach
- Smooth animations and transitions

### Business Logic
- **Slot Duration**: Change `SLOT_MINUTES` in `.env`
- **Business Hours**: Modify `BUSINESS_START` and `BUSINESS_END` in `.env`
- **Price Label**: Update `PRICE_LABEL` in `.env` or via admin settings
- **Booking Limits**: Configure `max_per_slot` and `max_per_3hours` via admin settings

## 📁 Project Structure

```
Taxi-0.1.2/
├── server/
│   ├── index.js              # Express server, all API routes
│   └── lib/
│       ├── config.js         # Environment configuration
│       ├── db.js             # Database operations (SQLite)
│       ├── googleCalendar.js # Google Calendar API integration
│       └── telegram.js       # Telegram bot integration
├── public/
│   ├── index.html            # Main landing page
│   ├── booking.html          # Booking form page
│   ├── hotel.html            # Hotel landing page template
│   ├── admin.html            # Admin panel UI
│   ├── styles.css            # All styling (modern dark theme)
│   ├── app.js                # Public booking logic
│   ├── admin.js              # Admin panel logic
│   ├── hotel.js              # Hotel page logic
│   └── images/
│       └── hotels/           # Hotel banner images
├── data/
│   └── app.db                # SQLite database (auto-created)
├── package.json
├── env-template.txt          # Environment variables template
└── README.md
```

## 🔐 Security Features

- **2FA Authentication**: Telegram-based two-factor authentication for admin and super admin
- **Rate Limiting**: 5 bookings per 15 minutes per IP address
- **Input Validation**: All inputs are sanitized and validated
- **SQL Injection Protection**: Prepared statements with parameterized queries
- **XSS Protection**: Security headers and input sanitization
- **CORS**: Configurable allowed origins
- **Secure Headers**: X-Frame-Options, X-Content-Type-Options, X-XSS-Protection
- **Session Management**: Secure session tokens with expiration
- **Admin Slug**: Configurable admin panel URL for obscurity
- **Password Security**: Passwords stored in environment variables, not in database

## 🚀 Deployment

### Production Checklist

1. **Environment Variables**
   - Set all required environment variables
   - Use strong passwords and tokens
   - Configure `ALLOWED_ORIGINS` for CORS

2. **HTTPS**
   - Deploy behind reverse proxy (nginx, Apache)
   - Enable HTTPS/SSL certificates
   - Update HSTS headers

3. **Database**
   - Database is automatically created in `data/app.db`
   - Ensure write permissions for the `data/` directory
   - Consider database backups

4. **Process Management**
   - Use PM2 for process management:
     ```bash
     npm run pm2:start
     ```
   - Or use systemd, supervisor, or similar

5. **Monitoring**
   - Set up health check monitoring
   - Monitor failed login attempts via Super Admin alerts
   - Regular database backups

### Deployment Platforms

- **VPS**: Direct Node.js deployment with PM2
- **Render**: Set environment variables in dashboard
- **Railway**: Automatic deployment from Git
- **Fly.io**: Container-based deployment
- **Heroku**: Traditional PaaS deployment

## 📝 Database Schema

### Tables

- **bookings**: All booking records with order IDs, reservation numbers, driver assignments
- **drivers**: Driver information (name, phone, car details)
- **hotels**: Hotel landing pages configuration
- **settings**: Key-value settings storage

### Key Fields

- **orderId**: Sequential order number (#00001, #00002, etc.)
- **reservationNumber**: Human-friendly code (R-YYMMDD-XXXX)
- **status**: booked | cancelled | completed
- **driverId**: Foreign key to drivers table

## 🐛 Troubleshooting

### Common Issues

1. **Admin login not working**
   - Ensure `ADMIN_PASS` is set in `.env`
   - Check that Telegram bot is configured for 2FA
   - Verify admin slug URL is correct

2. **Telegram notifications not sending**
   - Verify `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set
   - Check bot token is valid
   - Ensure chat ID is correct (must start chat with bot first)

3. **Google Calendar not syncing**
   - Verify Google OAuth credentials are correct
   - Check refresh token is valid
   - Ensure Calendar API is enabled in Google Cloud Console

4. **Database errors**
   - Check `data/` directory has write permissions
   - Verify SQLite is installed
   - Check database file isn't locked

## 📄 License

Private project - All rights reserved

## 👥 Support

For issues, questions, or contributions, please contact the development team.

---

**Flex Taxi** - Your Reliable Ride in Durres, Albania 🚕
