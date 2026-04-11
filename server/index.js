import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import { getAvailableSlots } from './lib/simpleCalendar.js';
import { sendTelegramNotification, sendReminderNotification, sendTelegramText, deleteTelegramMessage, getTelegramCredentials } from './lib/telegram.js';
import { CONFIG } from './lib/config.js';
import { ensureDB, initDB, insertBooking, countsByTimeForDate, countBookingsForSlot, getBookingById, cancelBooking, listBookingsInRange, listDrivers, insertDriver, updateDriver, assignDriver, updateBookingStatus, listHotels, insertHotel, getHotelBySlug, updateHotel, deleteHotel, setBookingConfirmed, getBookingByReservation, getSetting, setSetting, deleteDriver, hasActiveBookings, autoCompletePastBookings, getBookingsNeedingReminder, markReminderSent, countBookingsIn3HourWindow, clearAllData, nextOrderId, deleteBooking, createSession, getSession, deleteSession, isValidSession, cleanExpiredSessions, getRateLimit, setRateLimit, cleanRateLimits, recordFailedLoginAttempt, getFailedLoginAttempts, clearFailedLoginAttempts, lockIP, isIPLocked, getIPLockRemainingTime, cleanExpiredIPLocks, create2FASession, get2FASession, delete2FASession, cleanExpired2FASessions } from './lib/db.js';
import { sanitizeString, validatePhone, validateDate, validateTime, escapeHtml, validateOrigin, calculatePrice, logSecurityEvent } from './lib/security.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NODE_ENV = process.env.NODE_ENV || 'development';

// Production-safe logger - only logs in development, keeps errors in production
const logger = {
  log: (...args) => NODE_ENV === 'development' && console.log(...args),
  warn: (...args) => NODE_ENV === 'development' && console.warn(...args),
  error: (...args) => console.error(...args), // Always log errors
  info: (...args) => NODE_ENV === 'development' && console.info(...args)
};

// Init DB with error handling
try {
  initDB();
  logger.log('[Startup] Database initialized successfully');
} catch (error) {
  logger.error('[Startup] Failed to initialize database:', error);
  // In production, try to continue (might be a temporary issue)
  if (NODE_ENV === 'production') {
    logger.warn('[Startup] Continuing despite database error - will retry on first request');
  } else {
    process.exit(1);
  }
}

// Seed default drivers A–O on first run
(function seedDrivers(){
  try {
    const existing = listDrivers();
    if (!existing || existing.length === 0) {
      const names = 'A,B,C,D,E,F,G,H,I,J,K,L,M,N,O'.split(',');
      names.forEach(n => insertDriver({ name: n }));
      logger.log('[SEED] Inserted default drivers A–O');
    }
  } catch (e) {
    logger.warn('[SEED] Failed to seed drivers:', e?.message || e);
  }
})();

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers middleware
function securityHeaders(req, res, next) {
  // Content Security Policy
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com https://cdnjs.cloudflare.com https://challenges.cloudflare.com; " +
    "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://unpkg.com; " +
    "img-src 'self' data: https: blob:; " +
    "font-src 'self' https://cdnjs.cloudflare.com; " +
    "connect-src 'self' https://api.telegram.org https://challenges.cloudflare.com; " +
    "frame-src https://challenges.cloudflare.com;"
  );

  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // XSS Protection
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Referrer policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  next();
}

// Apply security headers to all routes
app.use(securityHeaders);

// Helper function for safe error responses (don't expose internal details in production)
function safeErrorResponse(res, statusCode, message, internalError = null) {
  if (internalError) {
    logger.error(`[Error ${statusCode}]`, internalError);
  }
  // In production, use generic message; in development, include details
  const errorMessage = NODE_ENV === 'production'
    ? message
    : (internalError ? `${message}: ${internalError.message || internalError}` : message);
  return res.status(statusCode).json({ error: errorMessage });
}

// Security: Rate limiting for API endpoints (database-backed)
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_BOOKING = 100; // Max 100 bookings per hour per IP
const RATE_LIMIT_MAX_API = 60; // Max 60 requests per minute per IP for other endpoints
const RATE_LIMIT_API_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_ADMIN_LOGIN = 5; // Max 5 admin login attempts per minute per IP
const RATE_LIMIT_ADMIN_LOGIN_WINDOW = 60 * 1000; // 1 minute

function rateLimitMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();
  const path = req.path;

  // Helper function to check rate limit using database
  function checkRateLimit(key, windowMs, maxRequests) {
    const record = getRateLimit(key);
    let requests = record ? record.requests : [];

    // Filter out old requests
    requests = requests.filter(time => now - time < windowMs);

    if (requests.length >= maxRequests) {
      return { allowed: false, count: requests.length };
    }

    // Add current request
    requests.push(now);
    setRateLimit(key, requests);

    // Periodically clean up old rate limit entries
    if (Math.random() < 0.01) {
      cleanRateLimits(windowMs);
    }

    return { allowed: true, count: requests.length };
  }

  // Booking endpoint: stricter limits
  if (path === '/api/book') {
    const key = `rate_booking_${ip}`;
    const result = checkRateLimit(key, RATE_LIMIT_WINDOW, RATE_LIMIT_MAX_BOOKING);

    if (!result.allowed) {
      logSecurityEvent(req, 'rate_limit_exceeded', { endpoint: '/api/book', attempts: result.count });
      return res.status(429).json({
        error: 'Too many booking requests. Please wait before booking again.'
      });
    }
  }
  // Admin login endpoint: strict rate limiting to prevent brute force
  else if (path === '/api/admin/login') {
    const key = `rate_admin_login_${ip}`;
    const result = checkRateLimit(key, RATE_LIMIT_ADMIN_LOGIN_WINDOW, RATE_LIMIT_ADMIN_LOGIN);

    if (!result.allowed) {
      logSecurityEvent(req, 'admin_login_rate_limit', { attempts: result.count });
      return res.status(429).json({
        error: 'Too many login attempts. Please wait before trying again.'
      });
    }
  }
  // Other public API endpoints: general rate limiting
  else if (path.startsWith('/api/') && !path.startsWith('/api/admin/')) {
    const key = `rate_api_${ip}`;
    const result = checkRateLimit(key, RATE_LIMIT_API_WINDOW, RATE_LIMIT_MAX_API);

    if (!result.allowed) {
      return res.status(429).json({
        error: 'Too many requests. Please slow down.'
      });
    }
  }

  next();
}

// Basic security and parsing
app.use(express.json({ limit: '10mb' })); // Limit JSON payload size
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS configuration - secure for production
// SECURITY: In production, ALLOWED_ORIGINS MUST be set, otherwise ALL origins are BLOCKED
let allowedOrigins;
if (process.env.ALLOWED_ORIGINS) {
  allowedOrigins = process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(o => o.length > 0);
} else if (NODE_ENV === 'production') {
  // CRITICAL: In production without ALLOWED_ORIGINS, we default to blocking ALL cross-origin requests
  // This is the secure default - only same-origin requests allowed
  console.error('[SECURITY] ALLOWED_ORIGINS is not set in production! CORS will block all cross-origin requests.');
  console.error('[SECURITY] Set ALLOWED_ORIGINS environment variable (e.g., ALLOWED_ORIGINS=https://example.com,https://api.example.com)');
  allowedOrigins = []; // Empty = block all cross-origin requests
} else {
  // In development, allow all origins for convenience
  allowedOrigins = null; // null means allow all
}

// Log CORS configuration on startup
logger.log('[CORS] Configuration:', {
  NODE_ENV,
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '(not set)',
  allowedOrigins: allowedOrigins === null ? 'ALL (development mode)' : allowedOrigins.length === 0 ? 'NONE (secure - will block cross-origin requests)' : allowedOrigins
});

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, VPN, same-origin requests, etc.)
    // SECURITY: This is safe because these requests can't be made from a malicious webpage
    if (!origin) return callback(null, true);

    // In development mode (allowedOrigins === null), allow all origins
    if (allowedOrigins === null) {
      return callback(null, true);
    }

    // In production, only allow explicitly listed origins
    // SECURITY: Empty array means NO origins allowed (secure default when misconfigured)
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`[CORS] Blocked origin: ${origin}`);
      logger.warn(`[CORS] Allowed origins:`, allowedOrigins);
      if (NODE_ENV === 'production' && allowedOrigins.length === 0) {
        console.error(`[SECURITY] ALLOWED_ORIGINS is not configured! Set it to allow cross-origin requests.`);
      }
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Token'],
}));

// Security headers
app.use((req, res, next) => {
  // Remove X-Powered-By header
  res.removeHeader('X-Powered-By');
  
  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), microphone=(), camera=()');
  
  // Content Security Policy
  // Allow Font Awesome from CDN, Cloudflare Turnstile, reCAPTCHA, and Leaflet/OpenStreetMap
  const csp = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://challenges.cloudflare.com https://www.google.com https://www.gstatic.com https://unpkg.com https://nominatim.openstreetmap.org; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://unpkg.com; img-src 'self' data: https: blob:; font-src 'self' data: https://cdnjs.cloudflare.com https://use.fontawesome.com; connect-src 'self' https://challenges.cloudflare.com https://www.google.com https://nominatim.openstreetmap.org https://*.tile.openstreetmap.org https://unpkg.com; frame-src https://challenges.cloudflare.com https://www.google.com; frame-ancestors 'none';";
  res.setHeader('Content-Security-Policy', csp);
  
  // Only set HSTS in production with HTTPS
  if (NODE_ENV === 'production' && req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  next();
});

// Apply rate limiting
app.use(rateLimitMiddleware);

// Serve static frontend
app.use(express.static(path.join(__dirname, '../public')));

// Hotel landing pages: only serve if the hotel exists and is active
app.get('/hotels/:hid', (req, res) => {
  try {
    ensureDB();
    const slug = String(req.params.hid || '').toLowerCase();
    const row = getHotelBySlug(slug);
    if (!row || row.active !== 1) {
      return res.status(404).send('Hotel not found');
    }
    res.sendFile(path.join(__dirname, '../public/hotel.html'));
  } catch (e) {
    res.status(500).send('Failed to load hotel');
  }
});

// Admin auth middleware and simple session login
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
// Read admin credentials from environment for security - NO DEFAULTS for production
const ADMIN_USER = process.env.ADMIN_USER || '';
const ADMIN_PASS = process.env.ADMIN_PASS || '';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h

// Warn if admin credentials are not set — this disables admin login until configured
if (!ADMIN_USER || !ADMIN_PASS) {
  logger.warn('[SECURITY] ADMIN_USER and/or ADMIN_PASS not set. Admin login will be disabled until you set both in your .env');
}
if (!ADMIN_TOKEN) {
  logger.warn('[SECURITY] ADMIN_TOKEN not set. Token-based admin access will be disabled.');
}

// Create a new session token (database-backed)
function newSessionToken(ip, userAgent) {
  const t = crypto.randomBytes(24).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  createSession(t, exp, ip, userAgent);
  return t;
}

// Check if session is valid (database-backed)
function checkValidSession(token) {
  if (!token) return false;
  return isValidSession(token);
}

function requireAdmin(req, res, next) {
  const token = req.header('X-Admin-Token');
  const okByEnv = ADMIN_TOKEN && token === ADMIN_TOKEN;
  const okBySession = checkValidSession(token);
  if (!okByEnv && !okBySession) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

// Track failed login attempts per IP (constants only - logic moved to database)
const FAILED_LOGIN_RETENTION = 24 * 60 * 60 * 1000; // 24 hours
const MAX_FAILED_ATTEMPTS = 5; // Lock after 5 failed attempts
const IP_LOCKOUT_DURATION = 10 * 60 * 1000; // 10 minutes

// Record failed login attempt (database-backed)
async function recordFailedLogin(ip, username) {
  recordFailedLoginAttempt(ip, username);

  // Check if we've reached the threshold
  const attemptCount = getFailedLoginAttempts(ip, FAILED_LOGIN_RETENTION);

  if (attemptCount >= MAX_FAILED_ATTEMPTS) {
    // Lock this IP for 10 minutes
    lockIP(ip, IP_LOCKOUT_DURATION, attemptCount);

    // Send alert to super admin only when threshold is reached
    sendSuperAdminAlert('failed_login', {
      ip,
      username,
      timestamp: new Date().toISOString(),
      attemptCount,
      locked: true
    });
  }
}

// Note: isIPLocked is now imported from db.js and uses database-backed storage

// Get total failed login count (database-backed)
function getFailedLoginCount() {
  // This function is now limited - we'd need to scan all IPs which is expensive
  // For now, return 0 and rely on per-IP tracking
  return 0;
}

// Get failed login count for a specific IP (database-backed)
function getFailedLoginCountForIP(ip) {
  return getFailedLoginAttempts(ip, FAILED_LOGIN_RETENTION);
}

// Get remaining lock time for an IP (database-backed)
function getRemainingLockTime(ip) {
  return getIPLockRemainingTime(ip);
}

// Send Super Admin alert via Telegram
async function sendSuperAdminAlert(type, data) {
  try {
    ensureDB();
    const botToken = CONFIG.SUPERADMIN.BOT_TOKEN;
    const chatId = getSetting('superadmin_chat_id') || CONFIG.SUPERADMIN.CHAT_ID || '';
    
    if (!botToken || !chatId) {
      return; // Silently skip if not configured
    }
    
    const telegramApiUrl = `https://api.telegram.org/bot${botToken}`;
    let message = '';
    let disableNotification = false; // Default: show notification
    
    if (type === 'failed_login') {
      message = `🚨 <b>Multiple Failed Login Attempts</b>\n\n`;
      message += `Username: ${data.username || 'unknown'}\n`;
      message += `IP: ${data.ip || 'unknown'}\n`;
      message += `Failed Attempts: ${data.attemptCount || 0}\n`;
      if (data.locked) {
        message += `⚠️ IP has been locked for 10 minutes\n`;
      }
      message += `Time: ${data.timestamp || new Date().toISOString()}\n`;
      disableNotification = false; // Alert for security issues
    } else if (type === 'successful_login') {
      message = `✅ <b>Successful Admin Login</b>\n\n`;
      message += `Username: ${data.username || 'unknown'}\n`;
      message += `IP: ${data.ip || 'unknown'}\n`;
      message += `Time: ${data.timestamp || new Date().toISOString()}\n`;
      disableNotification = true; // Muted for successful logins
    } else if (type === 'server_startup') {
      message = `🚀 <b>Server Started</b>\n\n`;
      message += `Environment: ${data.environment || 'unknown'}\n`;
      message += `Port: ${data.port || 'unknown'}\n`;
      message += `Time: ${data.timestamp || new Date().toISOString()}\n`;
      if (data.host) {
        message += `Host: ${data.host}\n`;
      }
      disableNotification = false; // Alert for server startup
    }
    // Health check messages disabled - removed as per requirements
    
    if (message) {
      await fetch(`${telegramApiUrl}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
          disable_notification: disableNotification, // Muted for successful logins
        }),
      });
    }
  } catch (e) {
    logger.warn('[SuperAdmin] Failed to send alert:', e.message);
  }
}

// 2FA code configuration
const TWO_FA_CODE_TTL = 5 * 60 * 1000; // 5 minutes
const TWO_FA_CODE_LENGTH = 6;

function generate2FACode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Admin login route - Step 1: Verify credentials and send 2FA code
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    
    // Check if IP is locked (before processing login)
    if (isIPLocked(ip)) {
      const remainingMinutes = getRemainingLockTime(ip);
      return res.status(429).json({ 
        error: `Too many failed login attempts. IP locked for ${remainingMinutes} more minute(s). Please try again later.` 
      });
    }
    
    // Verify credentials
    if (username !== ADMIN_USER || password !== ADMIN_PASS) {
      // Record failed attempt
      recordFailedLogin(ip, username || 'unknown');
      
      // Check if IP is now locked (after recording the attempt)
      if (isIPLocked(ip)) {
        const remainingMinutes = getRemainingLockTime(ip);
        return res.status(429).json({ 
          error: `Too many failed login attempts. IP locked for ${remainingMinutes} more minute(s). Please try again later.` 
        });
      }
      
      // If not locked yet, show remaining attempts
      const attemptCount = getFailedLoginCountForIP(ip);
      const remainingAttempts = MAX_FAILED_ATTEMPTS - attemptCount;
      return res.status(401).json({ 
        error: `Invalid credentials. ${remainingAttempts > 0 ? remainingAttempts + ' attempt(s) remaining before IP lockout.' : 'IP has been locked.'}` 
      });
    }
    
    // Check if Telegram is configured for 2FA
    const { botToken, chatId } = getTelegramCredentials();
    if (!botToken || !chatId) {
      // SECURITY: 2FA is required - no fallback bypass
      console.error('[SECURITY] Admin login rejected: Telegram 2FA not configured');
      return res.status(503).json({ 
        error: 'Admin login is disabled. Please configure Telegram 2FA (TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID) before attempting to login.' 
      });
    }
    
    // Generate 2FA code and session
    const code = generate2FACode();
    const sessionId = crypto.randomBytes(16).toString('hex');
    const expiresAt = Date.now() + TWO_FA_CODE_TTL;

    // Send 2FA code via Telegram
    const messageText = `🔐 Admin Login Verification Code\n\nYour code is: <b>${code}</b>\n\nThis code expires in 5 minutes.`;
    const messageId = await sendTelegramText(messageText);

    // Store session in database
    create2FASession(sessionId, code, expiresAt, messageId, username, ip, 'admin_login');

    // Clean up expired sessions
    cleanExpired2FASessions();

    return res.json({
      ok: true,
      requires2FA: true,
      sessionId,
      message: 'Verification code sent to your Telegram'
    });
  } catch (e) {
    console.error('[Login Error]', e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Admin login route - Step 2: Verify 2FA code
app.post('/api/admin/login/verify-2fa', async (req, res) => {
  try {
    const { sessionId, code } = req.body || {};

    if (!sessionId || !code) {
      return res.status(400).json({ error: 'Session ID and code required' });
    }

    const session = get2FASession(sessionId);
    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    // Check expiration
    if (session.expiresAt < Date.now()) {
      delete2FASession(sessionId);
      return res.status(401).json({ error: 'Verification code expired' });
    }

    // Verify code
    if (session.code !== String(code).trim()) {
      return res.status(401).json({ error: 'Invalid verification code' });
    }
    
    // Code verified - create session token
    const token = newSessionToken(session.ip, req.get('user-agent'));

    // Delete Telegram message with 2FA code
    if (session.messageId) {
      try {
        await deleteTelegramMessage(session.messageId);
      } catch (e) {
        logger.warn('[2FA] Failed to delete Telegram message:', e.message);
      }
    }

    // Send muted notification for successful login
    sendSuperAdminAlert('successful_login', {
      username: session.username,
      ip: session.ip,
      timestamp: new Date().toISOString()
    });

    // Clean up 2FA session
    delete2FASession(sessionId);

    return res.json({
      ok: true,
      token,
      expiresIn: SESSION_TTL_MS
    });
  } catch (e) {
    console.error('[2FA Verification Error]', e);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({ 
    ok: true, 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: NODE_ENV 
  });
});

// Trust proxy (important for rate limiting and security headers behind reverse proxy)
app.set('trust proxy', 1);

// Public config for frontend (allow DB override for price label and banner)
app.get('/api/public-config', (req, res) => {
  try {
    ensureDB();
    const override = getSetting('price_label');
    const priceLabel = override || CONFIG.PRICE_LABEL;
    // Get banner URL from settings, fallback to default if not set
    const siteBannerUrl = getSetting('site_banner_url') || '/banner.jpg'; // Default fallback matches CSS
    res.json({ priceLabel, slotMinutes: CONFIG.SLOT_MINUTES, timezone: CONFIG.TIMEZONE, siteBannerUrl });
  } catch (e) {
    res.json({ priceLabel: CONFIG.PRICE_LABEL, slotMinutes: CONFIG.SLOT_MINUTES, timezone: CONFIG.TIMEZONE, siteBannerUrl: '/banner.jpg' });
  }
});

// Get available time slots for a given date
// Query: ?date=YYYY-MM-DD
app.get('/api/availability', async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'Missing date (YYYY-MM-DD)' });

    // Generate 24h schedule in SLOT_MINUTES increments
    const slotMinutes = CONFIG.SLOT_MINUTES;
    const base = new Date(`${date}T00:00:00Z`);
    const startOfDay = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 0, 0));
    const endOfDay = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + 1, 0, 0)); // next day 00:00
    const slots = [];
    for (let t = new Date(startOfDay); t < endOfDay; t = new Date(t.getTime() + slotMinutes * 60000)) {
      const end = new Date(t.getTime() + slotMinutes * 60000);
      if (end > endOfDay) break;
      const h = String(t.getUTCHours()).padStart(2, '0');
      const m = String(t.getUTCMinutes()).padStart(2, '0');
      slots.push({ startISO: t.toISOString(), endISO: end.toISOString(), label: `${h}:${m}` });
    }

    // Filter out past slots (today) and enforce max capacity
    ensureDB();
    const countsMap = countsByTimeForDate(date); // Map<time, cnt>
    const maxPerSlot = parseInt(getSetting('max_per_slot') || '8', 10);
    const maxPer3Hours = parseInt(getSetting('max_per_3hours') || '999', 10); // Default to high number if not set
    
    const now = new Date();
    const todayStr = new Date().toISOString().slice(0, 10);
    const filtered = slots.filter(s => {
      const cnt = countsMap.get(s.label) || 0;
      // Check per-slot limit
      if (cnt >= maxPerSlot) return false;
      
      // Check 3-hour window limit
      if (maxPer3Hours < 999) {
        const windowCount = countBookingsIn3HourWindow(date, s.label);
        if (windowCount >= maxPer3Hours) return false;
      }
      
      if (date === todayStr) {
        const start = new Date(s.startISO);
        if (start < now) return false;
      }
      return true;
    });

    res.json({ date, slots: filtered });
  } catch (err) {
    safeErrorResponse(res, 500, 'Failed to fetch availability', err);
  }
});

// Create a booking (taxi order)
// CSRF protection middleware for booking endpoint
function csrfProtection(req, res, next) {
  // Skip CSRF in development for testing
  if (NODE_ENV === 'development') {
    return next();
  }
  
  // Validate Origin/Referer
  if (allowedOrigins && allowedOrigins.length > 0 && allowedOrigins !== null) {
    if (!validateOrigin(req, allowedOrigins)) {
      logSecurityEvent(req, 'csrf_validation_failed', { origin: req.get('origin'), referer: req.get('referer') });
      return res.status(403).json({ error: 'Request origin validation failed' });
    }
  }
  
  next();
}

// CAPTCHA verification (Cloudflare Turnstile or reCAPTCHA)
async function verifyCaptcha(captchaToken, captchaType = 'turnstile') {
  if (!captchaToken) return false;
  
  // If CAPTCHA is not configured, allow in development
  const captchaSecret = process.env.CAPTCHA_SECRET_KEY;
  if (!captchaSecret && NODE_ENV === 'development') {
    return true; // Skip in dev if not configured
  }
  if (!captchaSecret) {
    return false;
  }
  
  try {
    if (captchaType === 'turnstile') {
      // Cloudflare Turnstile verification
      const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: captchaSecret,
          response: captchaToken,
        }),
      });
      const data = await response.json();
      return data.success === true;
    } else if (captchaType === 'recaptcha') {
      // Google reCAPTCHA v3 verification
      const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `secret=${captchaSecret}&response=${captchaToken}`,
      });
      const data = await response.json();
      return data.success === true && data.score > 0.5; // Require score > 0.5
    }
  } catch (e) {
    console.error('[CAPTCHA] Verification failed:', e.message);
    return false;
  }
  
  return false;
}

app.post('/api/book', csrfProtection, async (req, res) => {
  try {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';
    
    // Log booking attempt
    logSecurityEvent(req, 'booking_attempt', {});
    
    // Extract and validate CAPTCHA token
    const { name, phone, date, time, pickup, dropoff, notes, flightNumber, source, captchaToken, captchaType } = req.body || {};
    
    // SECURITY: CAPTCHA is mandatory in production
    if (NODE_ENV === 'production') {
      if (!process.env.CAPTCHA_SECRET_KEY) {
        console.error('[SECURITY] CAPTCHA_SECRET_KEY not set in production - rejecting booking');
        return res.status(503).json({ error: 'Service temporarily unavailable. Please try again later.' });
      }
      if (!captchaToken) {
        logSecurityEvent(req, 'captcha_verification_failed', { reason: 'missing_token' });
        return res.status(400).json({ error: 'CAPTCHA token is required. Please complete the CAPTCHA verification.' });
      }
      const captchaValid = await verifyCaptcha(captchaToken, captchaType || 'turnstile');
      if (!captchaValid) {
        logSecurityEvent(req, 'captcha_verification_failed', {});
        return res.status(400).json({ error: 'CAPTCHA verification failed. Please try again.' });
      }
    } else {
      // In development, CAPTCHA is optional but recommended
      if (process.env.CAPTCHA_SECRET_KEY && captchaToken) {
        const captchaValid = await verifyCaptcha(captchaToken, captchaType || 'turnstile');
        if (!captchaValid) {
          logSecurityEvent(req, 'captcha_verification_failed', {});
          return res.status(400).json({ error: 'CAPTCHA verification failed. Please try again.' });
        }
      }
    }
    
    // Input validation - check required fields
    if (!name || !phone || !date || !time || !pickup || !dropoff) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'missing_fields' });
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Sanitize and validate all inputs
    const sanitizedName = sanitizeString(name, 100);
    const sanitizedPickup = sanitizeString(pickup, 200);
    const sanitizedDropoff = sanitizeString(dropoff, 200);
    const sanitizedNotes = notes ? sanitizeString(notes, 300) : null; // Max 300 chars for notes
    const sanitizedFlight = flightNumber ? sanitizeString(flightNumber, 20) : null;
    
    // Validate sanitized inputs
    if (!sanitizedName || sanitizedName.length < 2) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'invalid_name' });
      return res.status(400).json({ error: 'Invalid name (must be at least 2 characters)' });
    }
    
    if (!sanitizedPickup || sanitizedPickup.length < 3) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'invalid_pickup' });
      return res.status(400).json({ error: 'Invalid pickup location' });
    }
    
    if (!sanitizedDropoff || sanitizedDropoff.length < 3) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'invalid_dropoff' });
      return res.status(400).json({ error: 'Invalid dropoff location' });
    }
    
    // Validate phone number
    if (!validatePhone(phone)) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'invalid_phone' });
      return res.status(400).json({ error: 'Invalid phone number format. Use international format like +3556xxxxxxx' });
    }
    
    // Validate date
    if (!validateDate(date)) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'invalid_date' });
      return res.status(400).json({ error: 'Invalid date format' });
    }
    
    // Validate time
    if (!validateTime(time)) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'invalid_time' });
      return res.status(400).json({ error: 'Invalid time format' });
    }
    
    // Check if date is in the past
    const bookingDate = new Date(date + 'T00:00:00Z');
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (bookingDate < today) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'past_date' });
      return res.status(400).json({ error: 'Cannot book for past dates' });
    }

    // Airport validation
    const involvesAirport = sanitizedPickup.toLowerCase().includes('airport') || sanitizedDropoff.toLowerCase().includes('airport');
    if (involvesAirport && !sanitizedFlight) {
      logSecurityEvent(req, 'booking_validation_failed', { reason: 'missing_flight' });
      return res.status(400).json({ error: 'Flight number is required for airport rides' });
    }
    
    // Calculate price server-side (NEVER trust client input)
    // Extract hotel slug from source field (format: "hotel:x1" or just "x1")
    let hotelSlug = null;
    if (source) {
      // Remove "hotel:" prefix if present
      hotelSlug = source.startsWith('hotel:') ? source.substring(6) : source;
      // Sanitize hotel slug (only allow alphanumeric and hyphens)
      hotelSlug = hotelSlug.replace(/[^a-z0-9-]/gi, '').toLowerCase();
      if (hotelSlug.length === 0) hotelSlug = null;
    }
    
    // Use hotel-specific price if hotel slug is provided
    const calculatedPrice = calculatePrice(
      sanitizedPickup, 
      sanitizedDropoff, 
      CONFIG.PRICE_LABEL,
      hotelSlug,
      getHotelBySlug // Pass the function to get hotel by slug
    );

    // Compute start/end ISO times in UTC based on SLOT_MINUTES
    const [hh, mm] = String(time).split(':').map(Number);
    const base = new Date(`${date}T00:00:00Z`);
    const start = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hh, mm));
    const end = new Date(start.getTime() + CONFIG.SLOT_MINUTES * 60000);

    // Enforce max capacity per slot and 3-hour window
    ensureDB();
    const maxPerSlot = parseInt(getSetting('max_per_slot') || '8', 10);
    const maxPer3Hours = parseInt(getSetting('max_per_3hours') || '999', 10);
    
    const currentCount = countBookingsForSlot(date, time);
    if (currentCount >= maxPerSlot) {
      return res.status(409).json({ error: `Selected time is fully booked (max ${maxPerSlot} per time slot). Please choose another time.` });
    }
    
    // Check 3-hour window limit
    if (maxPer3Hours < 999) {
      const windowCount = countBookingsIn3HourWindow(date, time);
      if (windowCount >= maxPer3Hours) {
        return res.status(409).json({ error: `Maximum bookings reached for this 3-hour window (max ${maxPer3Hours}). Please choose another time.` });
      }
    }

    // Save locally first
    const cancelToken = crypto.randomBytes(16).toString('hex');
    const bookingRow = {
      name: sanitizedName,
      phone,
      pickup: sanitizedPickup,
      dropoff: sanitizedDropoff,
      notes: sanitizedNotes,
      flightNumber: sanitizedFlight,
      date,
      time,
      startISO: start.toISOString(),
      endISO: end.toISOString(),
      cancelToken,
      status: 'booked',
      source: source || null,
    };
    const id = insertBooking(bookingRow);
    const justCreated = getBookingById(id);
    const orderId = justCreated?.orderId || null;

    // Send Telegram notification for new booking
    try {
      await sendTelegramNotification({
        type: 'new_booking',
        booking: justCreated,
        orderId,
        eventId: null, // Calendar event ID (not used currently)
      });
    } catch (e) {
      logger.warn('Telegram notification failed:', e.message || e);
    }
    
    // Log successful booking
    logSecurityEvent(req, 'booking_success', {
      bookingId: id,
      orderId,
      name: sanitizedName,
      phone: phone.substring(0, 4) + '***', // Partially mask phone for privacy
      pickup: sanitizedPickup,
      dropoff: sanitizedDropoff,
      calculatedPrice,
    });

    // TODO: Implement booking confirmation verification via WhatsApp/SMS
    // For now, booking is immediately confirmed
    // In production, you should:
    // 1. Send verification code to phone via SMS/WhatsApp
    // 2. Require user to confirm before booking is finalized
    // 3. Set booking status to 'pending_confirmation' initially
    
    res.json({ 
      ok: true, 
      id, 
      orderId, 
      eventId: null, // Calendar event ID (not used currently)
      htmlLink: null, // Calendar HTML link (not used currently)
      cancelToken,
      price: calculatedPrice, // Return calculated price
      message: 'Booking created successfully. Confirmation will be sent shortly.' 
    });
  } catch (err) {
    logSecurityEvent(req, 'booking_error', { error: err.message });
    safeErrorResponse(res, 500, 'Failed to create booking', err);
  }
});

// Cancel a booking
app.post('/api/cancel', async (req, res) => {
  try {
    const { id, cancelToken } = req.body || {};
    if (!id || !cancelToken) return res.status(400).json({ error: 'Missing id or cancelToken' });

    ensureDB();
    const booking = getBookingById(id);
    if (!booking) return res.status(404).json({ error: 'Not found' });
    if (booking.cancelToken !== cancelToken) return res.status(403).json({ error: 'Invalid token' });
    if (booking.status === 'cancelled') return res.json({ ok: true, alreadyCancelled: true });


    const success = cancelBooking(id);
    if (!success) return res.status(409).json({ error: 'Could not cancel (maybe already cancelled)' });

    // Send Telegram notification for cancelled booking
    try {
      await sendTelegramNotification({
        type: 'cancelled',
        booking: { ...booking, status: 'cancelled' },
        orderId: booking.orderId,
        reservationNumber: booking.reservationNumber,
      });
    } catch (e) {
      logger.warn('Telegram notification failed:', e.message || e);
    }

    res.json({ ok: true });
  } catch (err) {
    safeErrorResponse(res, 500, 'Failed to cancel booking', err);
  }
});

// Public Hotels API
app.get('/api/hotels/:slug', (req, res) => {
  try {
    ensureDB();
    const slug = String(req.params.slug || '').toLowerCase();
    const row = getHotelBySlug(slug);
    if (!row || row.active !== 1) return res.status(404).json({ error: 'Not found' });
    const { id, slug: s, displayName, bannerUrl, priceLabel, active } = row;
    res.json({ ok: true, hotel: { slug: s, displayName, bannerUrl, priceLabel, active } });
  } catch (e) {
    safeErrorResponse(res, 500, 'Failed to load hotel', e);
  }
});

// Admin Hotels CRUD (protected)
const uploadDir = path.join(__dirname, '../public/images/hotels');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
// Main site banner upload directory
const bannerDir = path.join(__dirname, '../public/images');
if (!fs.existsSync(bannerDir)) fs.mkdirSync(bannerDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

function validateSlug(slug){ return /^[a-z0-9-]+$/.test(slug); }

app.get('/api/admin/hotels', requireAdmin, (req, res) => {
  try{
    ensureDB();
    const activeOnly = String(req.query.activeOnly || 'false') === 'true';
    const rows = listHotels({ activeOnly });
    res.json({ ok: true, hotels: rows });
  } catch(e){
    safeErrorResponse(res, 500, 'Failed to list hotels', e);
  }
});

app.post('/api/admin/hotels', requireAdmin, (req, res) => {
  try{
    ensureDB();
    const { slug, displayName, bannerUrl, priceLabel, active } = req.body || {};
    if (!slug || !displayName) return res.status(400).json({ error: 'Missing slug or displayName' });
    const norm = String(slug).toLowerCase();
    if (!validateSlug(norm)) return res.status(400).json({ error: 'Invalid slug. Use lowercase letters, numbers, and dashes only.' });
    const existing = getHotelBySlug(norm);
    if (existing) return res.status(409).json({ error: 'Slug already exists' });
    const id = insertHotel({ slug: norm, displayName, bannerUrl, priceLabel, active: active ? 1 : 0 });
    res.json({ ok: true, id });
  } catch(e){
    safeErrorResponse(res, 500, 'Failed to create hotel', e);
  }
});

app.put('/api/admin/hotels/:id', requireAdmin, (req, res) => {
  try{
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const { slug, displayName, bannerUrl, priceLabel, active } = req.body || {};
    if (slug && !validateSlug(String(slug))) return res.status(400).json({ error: 'Invalid slug format' });
    const ok = updateHotel(id, { slug: slug ? String(slug).toLowerCase() : undefined, displayName, bannerUrl, priceLabel, active: typeof active === 'number' ? active : undefined });
    if (!ok) return res.status(404).json({ error: 'Hotel not found' });
    res.json({ ok: true });
  } catch(e){
    safeErrorResponse(res, 500, 'Failed to update hotel', e);
  }
});

app.delete('/api/admin/hotels/:id', requireAdmin, (req, res) => {
  try{
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const ok = deleteHotel(id);
    if (!ok) return res.status(404).json({ error: 'Hotel not found' });
    res.json({ ok: true });
  } catch(e){
    safeErrorResponse(res, 500, 'Failed to delete hotel', e);
  }
});

// Validate image file by checking MIME type and magic bytes (file signature)
function validateImageFile(file) {
  if (!file || !file.buffer) {
    return { valid: false, error: 'No file provided' };
  }
  
  // Allowed MIME types
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedMimes.includes(file.mimetype)) {
    return { valid: false, error: 'Invalid file type. Only JPEG, PNG, and WebP images are allowed.' };
  }
  
  // Check magic bytes (file signature) to verify actual file type
  const buffer = file.buffer;
  if (buffer.length < 4) {
    return { valid: false, error: 'File too small or corrupted' };
  }
  
  // JPEG: FF D8 FF
  const isJPEG = buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
  // PNG: 89 50 4E 47
  const isPNG = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
  // WebP: Check for "RIFF" at start and "WEBP" at offset 8
  const isWebP = buffer.length >= 12 && 
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
  
  if (!isJPEG && !isPNG && !isWebP) {
    return { valid: false, error: 'File content does not match declared type. Only valid image files are allowed.' };
  }
  
  // Verify MIME type matches file signature
  if ((isJPEG && !file.mimetype.includes('jpeg') && !file.mimetype.includes('jpg')) ||
      (isPNG && !file.mimetype.includes('png')) ||
      (isWebP && !file.mimetype.includes('webp'))) {
    return { valid: false, error: 'File MIME type does not match actual file content.' };
  }
  
  return { valid: true };
}

app.post('/api/admin/hotels/:id/banner', requireAdmin, upload.single('banner'), (req, res) => {
  try{
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const hotel = listHotels().find(h => h.id === id);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    // Validate file
    const validation = validateImageFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }
    
    const slug = hotel.slug;
    // Sanitize slug to prevent path traversal (should already be validated, but double-check)
    if (!validateSlug(slug)) {
      return res.status(400).json({ error: 'Invalid hotel slug' });
    }
    
    const filePath = path.join(uploadDir, `${slug}.jpg`);
    // Ensure we're writing to the intended directory (prevent path traversal)
    const resolvedPath = path.resolve(filePath);
    const resolvedDir = path.resolve(uploadDir);
    if (!resolvedPath.startsWith(resolvedDir)) {
      return res.status(400).json({ error: 'Invalid file path' });
    }
    
    fs.writeFileSync(resolvedPath, req.file.buffer);
    const publicUrl = `/images/hotels/${slug}.jpg`;
    updateHotel(id, { bannerUrl: publicUrl });
    res.json({ ok: true, bannerUrl: publicUrl });
  } catch(e){
    console.error('Banner upload failed', e);
    // Don't expose internal error details in production
    const errorMsg = NODE_ENV === 'production' 
      ? 'Failed to upload banner' 
      : `Failed to upload banner: ${e.message}`;
    res.status(500).json({ error: errorMsg });
  }
});

// Admin API routes
app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const { from, to, past } = req.query;
    const today = new Date().toISOString().slice(0,10);

    // If requesting past bookings, show completed ones from last 30 days
    if (past === 'true') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 30);
      const fromPast = thirtyDaysAgo.toISOString().slice(0,10);
      const rows = listBookingsInRange(fromPast, today, true);
      
      // Filter to show only completed bookings for past view
      const completedRows = rows.filter(b => b.status === 'completed');
      return res.json({ ok: true, from: fromPast, to: today, bookings: completedRows });
    }

    // Regular booking list (active ones)
    const fromDate = from || today;
    const toDate = to || today;
    const rows = listBookingsInRange(fromDate, toDate, false);
    res.json({ ok: true, from: fromDate, to: toDate, bookings: rows });
  } catch (e) {
    console.error('Admin list bookings error', e);
    res.status(500).json({ error: 'Failed to list bookings' });
  }
});

app.patch('/api/admin/bookings/:id/assign', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const { driverId } = req.body || {};
    const did = (driverId === null || driverId === undefined || driverId === '') ? null : parseInt(driverId, 10);
    const ok = assignDriver(id, did);
    if (!ok) return res.status(400).json({ error: 'Invalid driver or booking' });
    
    // Get updated booking with driver info
    const booking = getBookingById(id);
    if (booking && did) {
      const driver = listDrivers().find(d => d.id === did);
      const bookingWithDriver = { ...booking, driverName: driver?.name || null };
      
      // Send Telegram notification when driver is assigned
      try {
        await sendTelegramNotification({
          type: 'driver_assigned',
          booking: bookingWithDriver,
          orderId: booking.orderId,
          reservationNumber: booking.reservationNumber,
          driverName: driver?.name,
        });
      } catch (e) {
        logger.warn('Telegram notification failed:', e.message || e);
      }
    }
    
    res.json({ ok: true, orderId: booking?.orderId || null });
  } catch (e) {
    console.error('Admin assign error', e);
    res.status(500).json({ error: 'Failed to assign driver' });
  }
});

// Confirm booking: generate reservation number
app.post('/api/admin/bookings/:id/confirm', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const booking = getBookingById(id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Cannot confirm a cancelled booking' });
    if (booking.reservationNumber) {
      return res.json({ ok: true, reservationNumber: booking.reservationNumber, orderId: booking.orderId, alreadyConfirmed: true });
    }

    // Ensure orderId exists (generate sequentially if missing)
    let orderId = booking.orderId;
    if (!orderId) {
      orderId = nextOrderId();
      const now = new Date().toISOString();
      const db = ensureDB();
      db.prepare(`UPDATE bookings SET orderId=@orderId, updatedAt=@now WHERE id=@id`).run({ id, orderId, now });
    }

    // Generate unique reservation number: R-YYMMDD-XXXX (base36)
    function makeCode() {
      const d = booking.date || new Date().toISOString().slice(2,10).replace(/-/g,''); // YYMMDD with 20 prefix trimmed
      const yymmdd = d.slice(2); // prefer YYMMDD
      const rand = Math.floor(Math.random() * 1679616) // 36^4
        .toString(36).toUpperCase().padStart(4, '0');
      return `R-${yymmdd}-${rand}`;
    }
    let code = makeCode();
    let attempts = 0;
    while (getBookingByReservation(code) && attempts < 5) {
      code = makeCode();
      attempts++;
    }

    const saved = setBookingConfirmed(id, code);
    if (!saved) return res.status(409).json({ error: 'Could not confirm booking' });

    // Update booking with reservation tag (best effort)
    if (booking.eventId) {
    }

    // Send Telegram notification for confirmed booking
    try {
      const updatedBooking = getBookingById(id);
      await sendTelegramNotification({
        type: 'confirmed',
        booking: updatedBooking,
        orderId: updatedBooking?.orderId,
        reservationNumber: code,
      });
    } catch (e) {
      logger.warn('Telegram notification failed:', e.message || e);
    }

    res.json({ ok: true, reservationNumber: code });
  } catch (e) {
    console.error('Confirm booking error', e);
    res.status(500).json({ error: 'Failed to confirm booking' });
  }
});

app.patch('/api/admin/bookings/:id/status', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const { status } = req.body || {};
    const ok = updateBookingStatus(id, status);
    if (!ok) return res.status(400).json({ error: 'Invalid status or booking' });

    // Send Telegram notification for status change
    try {
      const booking = getBookingById(id);
      if (booking) {
        await sendTelegramNotification({
          type: 'status_changed',
          booking: { ...booking, status },
          orderId: booking.orderId,
          reservationNumber: booking.reservationNumber,
        });
      }
    } catch (e) {
      logger.warn('Telegram notification failed:', e.message || e);
    }

    res.json({ ok: true });
  } catch (e) {
    console.error('Admin status error', e);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Delete booking permanently
app.delete('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const booking = getBookingById(id);
    
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    // Delete from database
    const result = deleteBooking(id);
    
    if (!result.success) {
      return res.status(500).json({ error: 'Failed to delete booking' });
    }
    
    
    res.json({ ok: true, message: 'Booking deleted permanently' });
  } catch (e) {
    console.error('Delete booking error', e);
    res.status(500).json({ error: 'Failed to delete booking' });
  }
});

// Admin Settings
app.get('/api/admin/settings', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const priceLabel = getSetting('price_label') || CONFIG.PRICE_LABEL;
    // Telegram bot token is now in env, only return chat ID
    const telegramChatId = getSetting('telegram_chat_id') || CONFIG.TELEGRAM.CHAT_ID || '';
    const maxPerSlot = getSetting('max_per_slot') || '8';
    const maxPer3Hours = getSetting('max_per_3hours') || '';
    const siteBannerUrl = getSetting('site_banner_url') || '';
    res.json({ ok: true, settings: { priceLabel, telegramChatId, maxPerSlot, maxPer3Hours, siteBannerUrl } });
  } catch (e) {
    safeErrorResponse(res, 500, 'Failed to load settings', e);
  }
});

app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const { priceLabel, telegramChatId, maxPerSlot, maxPer3Hours, siteBannerUrl } = req.body || {};
    if (priceLabel != null) setSetting('price_label', String(priceLabel));
    // Telegram bot token is now in env, only save chat ID
    if (telegramChatId != null) setSetting('telegram_chat_id', String(telegramChatId));
    if (maxPerSlot != null) {
      const val = parseInt(String(maxPerSlot), 10);
      if (val > 0) setSetting('max_per_slot', String(val));
    }
    if (maxPer3Hours != null) {
      const val = String(maxPer3Hours).trim();
      if (val === '' || val === '0') {
        // Remove setting to disable 3-hour limit
        ensureDB();
        const db = initDB();
        db.prepare('DELETE FROM settings WHERE key = ?').run('max_per_3hours');
      } else {
        const numVal = parseInt(val, 10);
        if (numVal > 0) setSetting('max_per_3hours', String(numVal));
      }
    }
    if (siteBannerUrl != null) setSetting('site_banner_url', String(siteBannerUrl));
    res.json({ ok: true });
  } catch (e) {
    safeErrorResponse(res, 500, 'Failed to save settings', e);
  }
});

// Upload main site banner
app.post('/api/admin/settings/banner', requireAdmin, upload.single('banner'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    // Validate file
    const validation = validateImageFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }
    
    // Save banner as banner.jpg in public root (to match CSS default)
    // Also save to images directory for organization
    const bannerPublicPath = path.join(__dirname, '../public/banner.jpg');
    const bannerImagesPath = path.join(bannerDir, 'banner.jpg');
    
    // Save to both locations for compatibility
    fs.writeFileSync(bannerPublicPath, req.file.buffer);
    fs.writeFileSync(bannerImagesPath, req.file.buffer);
    
    const publicUrl = '/banner.jpg'; // Match CSS default
    
    // Save URL to settings
    ensureDB();
    setSetting('site_banner_url', publicUrl);
    
    res.json({ ok: true, bannerUrl: publicUrl });
  } catch (e) {
    console.error('Banner upload failed', e);
    const errorMsg = NODE_ENV === 'production' 
      ? 'Failed to upload banner' 
      : `Failed to upload banner: ${e.message}`;
    res.status(500).json({ error: errorMsg });
  }
});

// Super Admin endpoints
app.get('/api/admin/superadmin', requireAdmin, (req, res) => {
  try {
    ensureDB();
    // Bot token is now in env, only return chat ID
    const chatId = getSetting('superadmin_chat_id') || CONFIG.SUPERADMIN.CHAT_ID || '';
    res.json({ ok: true, settings: { chatId } });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load superadmin settings' });
  }
});

// Request 2FA for Super Admin access
app.post('/api/admin/superadmin/request-2fa', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const botToken = CONFIG.SUPERADMIN.BOT_TOKEN;
    const chatId = getSetting('superadmin_chat_id') || CONFIG.SUPERADMIN.CHAT_ID || '';
    
    if (!botToken || !chatId) {
      return res.status(400).json({ error: 'Super Admin Telegram bot must be configured for 2FA' });
    }
    
    // Generate 2FA code and session
    const code = generate2FACode();
    const sessionId = crypto.randomBytes(16).toString('hex');
    const expiresAt = Date.now() + TWO_FA_CODE_TTL;
    
    // Send 2FA code via Super Admin Telegram bot
    const telegramApiUrl = `https://api.telegram.org/bot${botToken}`;
    const messageText = `🔐 <b>Super Admin Access Request</b>\n\nYour verification code is: <b>${code}</b>\n\nThis code expires in 5 minutes.\n\nIP: ${req.ip || req.connection.remoteAddress || 'unknown'}`;
    
    let messageId = null;
    try {
      const response = await fetch(`${telegramApiUrl}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: messageText,
          parse_mode: 'HTML',
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        messageId = data.result?.message_id || null;
      }
    } catch (e) {
      logger.warn('[Super Admin 2FA] Failed to send Telegram message:', e.message);
      return res.status(500).json({ error: 'Failed to send verification code' });
    }
    
    // Store session in database
    create2FASession(sessionId, code, expiresAt, messageId, null, req.ip || req.connection.remoteAddress || 'unknown', 'superadmin_access');

    // Clean up expired sessions
    cleanExpired2FASessions();

    return res.json({
      ok: true,
      requires2FA: true,
      sessionId,
      message: 'Verification code sent to your Super Admin Telegram'
    });
  } catch (e) {
    console.error('[Super Admin 2FA Request Error]', e);
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// Verify Super Admin 2FA code
app.post('/api/admin/superadmin/verify-2fa', requireAdmin, async (req, res) => {
  try {
    const { sessionId, code } = req.body || {};

    if (!sessionId || !code) {
      return res.status(400).json({ error: 'Session ID and code required' });
    }

    const session = get2FASession(sessionId);
    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    // Check if this is for super admin access
    if (session.action !== 'superadmin_access') {
      return res.status(400).json({ error: 'Invalid session action' });
    }

    // Check expiration
    if (session.expiresAt < Date.now()) {
      delete2FASession(sessionId);
      return res.status(401).json({ error: 'Verification code expired' });
    }

    // Verify code
    if (session.code !== String(code).trim()) {
      return res.status(401).json({ error: 'Invalid verification code' });
    }

    // Code verified - delete Telegram message
    if (session.messageId) {
      try {
        const botToken = CONFIG.SUPERADMIN.BOT_TOKEN;
        const telegramApiUrl = `https://api.telegram.org/bot${botToken}`;
        await fetch(`${telegramApiUrl}/deleteMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: getSetting('superadmin_chat_id') || CONFIG.SUPERADMIN.CHAT_ID || '',
            message_id: session.messageId,
          }),
        });
      } catch (e) {
        logger.warn('[Super Admin 2FA] Failed to delete Telegram message:', e.message);
      }
    }

    // Clean up 2FA session
    delete2FASession(sessionId);

    return res.json({ ok: true });
  } catch (e) {
    console.error('[Super Admin 2FA Verification Error]', e);
    res.status(500).json({ error: 'Verification failed' });
  }
});

app.patch('/api/admin/superadmin', requireAdmin, (req, res) => {
  try {
    ensureDB();
    // Bot token is now in env, only save chat ID
    const { chatId } = req.body || {};
    if (chatId != null) setSetting('superadmin_chat_id', String(chatId));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to save superadmin settings' });
  }
});

// Super admin password is now only in env, removed from API

app.post('/api/admin/superadmin/test', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const botToken = CONFIG.SUPERADMIN.BOT_TOKEN;
    const chatId = getSetting('superadmin_chat_id') || CONFIG.SUPERADMIN.CHAT_ID || '';
    
    if (!botToken || !chatId) {
      return res.status(400).json({ error: 'Super Admin bot token and chat ID must be configured first' });
    }
    
    const telegramApiUrl = `https://api.telegram.org/bot${botToken}`;
    const testMessage = `🔐 <b>Super Admin Test</b>\n\nThis is a test message from your Flex Taxi.\n\nIf you receive this, your Super Admin bot is configured correctly! ✅`;
    
    const response = await fetch(`${telegramApiUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: testMessage,
        parse_mode: 'HTML',
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.description || 'Failed to send test message');
    }
    
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Failed to send test message' });
  }
});

// Health check endpoint for admin
app.get('/api/admin/health', requireAdmin, (req, res) => {
  try {
    const uptime = process.uptime();
    const failedLogins = getFailedLoginCount();
    const healthy = true; // Can add more checks here
    
    res.json({
      ok: true,
      healthy,
      uptime,
      failedLogins,
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to get health status' });
  }
});

// CORS debug endpoint - requires admin auth in production
app.get('/api/debug/cors', requireAdmin, (req, res) => {
  // Always require admin auth - no public access
  try {
    const origin = req.get('origin') || req.get('referer') || 'none';
    res.json({
      ok: true,
      NODE_ENV,
      ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '(not set)',
      allowedOrigins: allowedOrigins === null ? 'ALL (development mode)' : allowedOrigins,
      currentOrigin: origin,
      isAllowed: allowedOrigins === null || allowedOrigins.length === 0 || allowedOrigins.includes(origin),
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to get CORS debug info' });
  }
});

// Debug endpoint to check environment variables - requires admin auth
// SECURITY: Only exposes whether env vars are set (not values), but still requires admin auth
app.get('/api/debug/env', requireAdmin, (req, res) => {
  try {
    // Don't expose sensitive values, just check if they're set
    res.json({
      ok: true,
      NODE_ENV: process.env.NODE_ENV || '(not set)',
      PORT: process.env.PORT || '(not set)',
      ADMIN_USER: process.env.ADMIN_USER ? `Set (length: ${process.env.ADMIN_USER.length})` : '(not set)',
      ADMIN_PASS: process.env.ADMIN_PASS ? `Set (length: ${process.env.ADMIN_PASS.length})` : '(not set) ⚠️ LOGIN WILL FAIL!',
      ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '(not set)',
      TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ? `Set (length: ${process.env.TELEGRAM_BOT_TOKEN.length})` : '(not set)',
      TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || '(not set)',
      SUPERADMIN_BOT_TOKEN: process.env.SUPERADMIN_BOT_TOKEN ? `Set (length: ${process.env.SUPERADMIN_BOT_TOKEN.length})` : '(not set)',
      SUPERADMIN_CHAT_ID: process.env.SUPERADMIN_CHAT_ID || '(not set)',
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to get env debug info' });
  }
});

// Request 2FA for database clear
app.post('/api/admin/database/clear-request', requireAdmin, async (req, res) => {
  try {
    const { botToken, chatId } = getTelegramCredentials();
    if (!botToken || !chatId) {
      return res.status(400).json({ error: 'Telegram must be configured for 2FA' });
    }
    
    // Generate 2FA code and session
    const code = generate2FACode();
    const sessionId = crypto.randomBytes(16).toString('hex');
    const expiresAt = Date.now() + TWO_FA_CODE_TTL;

    // Send 2FA code via Telegram
    const messageText = `⚠️ <b>DATABASE CLEAR REQUEST</b>\n\nYour verification code is: <b>${code}</b>\n\nThis code expires in 5 minutes.\n\n⚠️ <b>WARNING:</b> This will delete ALL data from the database!`;
    const messageId = await sendTelegramText(messageText);

    // Store session in database
    create2FASession(sessionId, code, expiresAt, messageId, null, req.ip || req.connection.remoteAddress || 'unknown', 'clear_database');

    // Clean up expired sessions
    cleanExpired2FASessions();

    return res.json({
      ok: true,
      requires2FA: true,
      sessionId,
      message: 'Verification code sent to your Telegram'
    });
  } catch (e) {
    console.error('[Clear DB Request Error]', e);
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// Verify 2FA and clear database
app.post('/api/admin/database/clear-verify', requireAdmin, async (req, res) => {
  try {
    const { sessionId, code } = req.body || {};

    if (!sessionId || !code) {
      return res.status(400).json({ error: 'Session ID and code required' });
    }

    const session = get2FASession(sessionId);
    if (!session) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    // Check if this is for database clear
    if (session.action !== 'clear_database') {
      return res.status(400).json({ error: 'Invalid session action' });
    }

    // Check expiration
    if (session.expiresAt < Date.now()) {
      delete2FASession(sessionId);
      return res.status(401).json({ error: 'Verification code expired' });
    }

    // Verify code
    if (session.code !== String(code).trim()) {
      return res.status(401).json({ error: 'Invalid verification code' });
    }

    // Code verified - clear database
    ensureDB();
    const success = clearAllData();

    if (!success) {
      return res.status(500).json({ error: 'Failed to clear database' });
    }

    // Delete Telegram message with 2FA code
    if (session.messageId) {
      try {
        await deleteTelegramMessage(session.messageId);
      } catch (e) {
        logger.warn('[2FA] Failed to delete Telegram message:', e.message);
      }
    }

    // Clean up 2FA session
    delete2FASession(sessionId);

    // Send notification
    try {
      const { botToken, chatId } = getTelegramCredentials();
      if (botToken && chatId) {
        await sendTelegramText(`✅ <b>Database Cleared</b>\n\nAll data has been cleared from the database.\n\nTime: ${new Date().toISOString()}\nIP: ${session.ip}`);
      }
    } catch (e) {
      logger.warn('[Notification] Failed to send clear notification:', e.message);
    }

    return res.json({
      ok: true,
      message: 'Database cleared successfully'
    });
  } catch (e) {
    console.error('[Clear DB Verify Error]', e);
    res.status(500).json({ error: 'Failed to clear database' });
  }
});

// Health check disabled - no longer sending periodic messages
// setInterval removed as per requirements

app.get('/api/admin/drivers', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const activeOnly = String(req.query.activeOnly || 'true') === 'true';
    const drivers = listDrivers({ activeOnly });
    res.json({ ok: true, drivers });
  } catch (e) {
    console.error('Admin list drivers error', e);
    res.status(500).json({ error: 'Failed to list drivers' });
  }
});

app.post('/api/admin/drivers', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const { name, phone, carPlate, car, active } = req.body || {};
    if (!name) return res.status(400).json({ error: 'Missing name' });
    const id = insertDriver({ name: String(name).trim(), phone: phone ? String(phone).trim() : null, carPlate: carPlate ? String(carPlate).trim() : null, car: car ? String(car).trim() : null, active: typeof active === 'boolean' ? (active ? 1 : 0) : (typeof active === 'number' ? active : 1) });
    res.json({ ok: true, id });
  } catch (e) {
    console.error('Admin create driver error', e);
    res.status(500).json({ error: 'Failed to create driver' });
  }
});

app.patch('/api/admin/drivers/:id', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const { name, phone, carPlate, car, active } = req.body || {};
    const ok = updateDriver(id, {
      name: name !== undefined ? String(name).trim() : undefined,
      phone: phone !== undefined ? String(phone).trim() : undefined,
      carPlate: carPlate !== undefined ? String(carPlate).trim() : undefined,
      car: car !== undefined ? String(car).trim() : undefined,
      active: typeof active === 'boolean' ? (active ? 1 : 0) : active
    });
    if (!ok) return res.status(404).json({ error: 'Driver not found' });
    res.json({ ok: true });
  } catch (e) {
    console.error('Admin update driver error', e);
    res.status(500).json({ error: 'Failed to update driver' });
  }
});

// Delete driver
app.delete('/api/admin/drivers/:id', requireAdmin, async (req, res) => {
  try {
    const db = ensureDB();
    const id = parseInt(req.params.id, 10);
    
    // First check if driver exists
    const driver = db.prepare('SELECT id, name FROM drivers WHERE id = ?').get(id);
    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    
    // Check for active bookings and get details
    const bookings = db.prepare(`
      SELECT id, date, time, pickup, dropoff, status 
      FROM bookings 
      WHERE driverId = ? AND status = 'booked'
    `).all(id);
    
    if (bookings && bookings.length > 0) {
      const details = bookings.map(b => `${b.date} ${b.time}: ${b.pickup} → ${b.dropoff}`).join('\n');
      return res.status(409).json({ 
        error: `Cannot delete driver "${driver.name}". They have ${bookings.length} active booking(s):\n${details}\n\nPlease reassign or complete these bookings first.`
      });
    }
    
    // Delete the driver
    const result = db.prepare('DELETE FROM drivers WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    
    res.json({ ok: true });
  } catch (e) {
    console.error('Admin delete driver error:', e);
    res.status(500).json({ error: 'Failed to delete driver' });
  }
});

// Serve admin page
app.get('/0/1/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Serve index.html only for the root path; unknown paths 404 by default
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Reminder checker - runs every 5 minutes to check for bookings 2 hours away
async function checkAndSendReminders() {
  try {
    ensureDB();
    const bookings = getBookingsNeedingReminder();
    
    for (const booking of bookings) {
      try {
        await sendReminderNotification({
          booking,
          orderId: booking.orderId,
          driverName: booking.driverName,
        });
        markReminderSent(booking.id);
        logger.log(`[Reminder] Sent reminder for booking #${booking.id} (${booking.orderId || 'N/A'})`);
      } catch (e) {
        console.error(`[Reminder] Failed to send reminder for booking #${booking.id}:`, e.message || e);
      }
    }
  } catch (e) {
    console.error('[Reminder] Error checking reminders:', e.message || e);
  }
}

// Start reminder checker - runs every 5 minutes
setInterval(checkAndSendReminders, 5 * 60 * 1000); // 5 minutes
// Also run immediately on startup (after a short delay to let server initialize)
setTimeout(checkAndSendReminders, 10000); // 10 seconds after startup

// Listen on 0.0.0.0 to accept connections from Railway/external hosts
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, async () => {
  logger.log(`\n🚕 Flex Taxi`);
  logger.log(`   Environment: ${NODE_ENV}`);
  logger.log(`   Server running on http://${HOST}:${PORT}`);
  logger.log(`   Health check: http://${HOST}:${PORT}/api/health`);
  if (NODE_ENV === 'production') {
    logger.log(`   ⚠️  Production mode - ensure HTTPS and proper security settings`);
  }
  logger.log(`\n[Reminder] Reminder checker started - will check every 5 minutes for bookings 2 hours away\n`);
  
  // Send startup notification to super admin
  try {
    await sendSuperAdminAlert('server_startup', {
      environment: NODE_ENV,
      port: PORT,
      host: HOST,
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    // Don't fail startup if notification fails
    logger.warn('[Startup] Failed to send startup notification:', e.message);
  }
});

// Handle uncaught errors to prevent crashes
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  // Don't exit in production, let Railway handle restarts
  if (NODE_ENV !== 'production') {
    process.exit(1);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit in production, let Railway handle restarts
  if (NODE_ENV !== 'production') {
    process.exit(1);
  }
});
