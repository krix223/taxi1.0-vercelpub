import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import { getAvailableSlots, createBooking, deleteCalendarEvent, tagEventWithReservation } from './lib/googleCalendar.js';
import { CONFIG } from './lib/config.js';
import { ensureDB, initDB, insertBooking, countsByTimeForDate, countBookingsForSlot, getBookingById, cancelBooking, updateBookingEvent, listBookingsInRange, listDrivers, insertDriver, updateDriver, assignDriver, updateBookingStatus, listHotels, insertHotel, getHotelBySlug, updateHotel, deleteHotel, setBookingConfirmed, getBookingByReservation, getSetting, setSetting } from './lib/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Init DB
initDB();

// Seed default drivers A–O on first run
(function seedDrivers(){
  try {
    const existing = listDrivers();
    if (!existing || existing.length === 0) {
      const names = 'A,B,C,D,E,F,G,H,I,J,K,L,M,N,O'.split(',');
      names.forEach(n => insertDriver({ name: n }));
      console.log('[SEED] Inserted default drivers A–O');
    }
  } catch (e) {
    console.warn('[SEED] Failed to seed drivers:', e?.message || e);
  }
})();

const app = express();
const PORT = process.env.PORT || 3000;

// Basic security and parsing
app.use(express.json());
app.use(cors());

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
// Read admin credentials from environment for security
const ADMIN_USER = process.env.ADMIN_USER || 'taxiadmin';
const ADMIN_PASS = process.env.ADMIN_PASS || '';
const SESSIONS = new Map(); // token -> { exp: number }
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h

// Warn if admin password is not set — this disables admin login until configured
if (!ADMIN_PASS) {
  console.warn('[SECURITY] ADMIN_PASS not set. Admin login will be disabled until you set ADMIN_PASS in your .env');
}

function newSessionToken() {
  const t = crypto.randomBytes(24).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  SESSIONS.set(t, { exp });
  return t;
}
function isValidSession(token) {
  if (!token) return false;
  const s = SESSIONS.get(token);
  if (!s) return false;
  if (s.exp < Date.now()) { SESSIONS.delete(token); return false; }
  return true;
}
function requireAdmin(req, res, next) {
  const token = req.header('X-Admin-Token');
  const okByEnv = ADMIN_TOKEN && token === ADMIN_TOKEN;
  const okBySession = isValidSession(token);
  if (!okByEnv && !okBySession) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

// Admin login route
app.post('/api/admin/login', (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      const token = newSessionToken();
      return res.json({ ok: true, token, expiresIn: SESSION_TTL_MS });
    }
    return res.status(401).json({ error: 'Invalid credentials' });
  } catch (e) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Public config for frontend (allow DB override for price label)
app.get('/api/public-config', (req, res) => {
  try {
    ensureDB();
    const override = getSetting('price_label');
    const priceLabel = override || CONFIG.PRICE_LABEL;
    res.json({ priceLabel, slotMinutes: CONFIG.SLOT_MINUTES, timezone: CONFIG.TIMEZONE });
  } catch (e) {
    res.json({ priceLabel: CONFIG.PRICE_LABEL, slotMinutes: CONFIG.SLOT_MINUTES, timezone: CONFIG.TIMEZONE });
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

    // Filter out past slots (today) and enforce max capacity (8 bookings per slot)
    ensureDB();
    const countsMap = countsByTimeForDate(date); // Map<time, cnt>
    const now = new Date();
    const todayStr = new Date().toISOString().slice(0, 10);
    const filtered = slots.filter(s => {
      const cnt = countsMap.get(s.label) || 0;
      if (cnt >= 8) return false;
      if (date === todayStr) {
        const start = new Date(s.startISO);
        if (start < now) return false;
      }
      return true;
    });

    res.json({ date, slots: filtered });
  } catch (err) {
    console.error('Availability error:', err);
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

// Create a booking (taxi order)
app.post('/api/book', async (req, res) => {
  try {
    const { name, phone, date, time, pickup, dropoff, notes, flightNumber, source } = req.body || {};
    if (!name || !phone || !date || !time || !pickup || !dropoff) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Basic E.164 validation for phone number
    const e164 = /^\+[1-9]\d{6,14}$/;
    if (!e164.test(String(phone))) {
      return res.status(400).json({ error: 'Invalid phone number format. Use international format like +3556xxxxxxx' });
    }

    const involvesAirport = String(pickup).toLowerCase().includes('airport') || String(dropoff).toLowerCase().includes('airport');
    if (involvesAirport && !flightNumber) {
      return res.status(400).json({ error: 'Flight number is required for airport rides' });
    }

    // Compute start/end ISO times in UTC based on SLOT_MINUTES
    const [hh, mm] = String(time).split(':').map(Number);
    const base = new Date(`${date}T00:00:00Z`);
    const start = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hh, mm));
    const end = new Date(start.getTime() + CONFIG.SLOT_MINUTES * 60000);

    // Enforce max capacity per slot (8)
    ensureDB();
    const currentCount = countBookingsForSlot(date, time);
    if (currentCount >= 8) {
      return res.status(409).json({ error: 'Selected time is fully booked. Please choose another time.' });
    }

    // Save locally first
    const cancelToken = crypto.randomBytes(16).toString('hex');
    const bookingRow = {
      name,
      phone,
      pickup,
      dropoff,
      notes: notes || null,
      flightNumber: flightNumber || null,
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

    // Try to create Google Calendar event; if it works, update DB record
    let eventId = null;
    let htmlLink = null;
    try {
      const result = await createBooking({ name, phone, date, time, pickup, dropoff, notes, flightNumber });
      eventId = result.id || null;
      htmlLink = result.htmlLink || null;
      if (eventId || htmlLink) updateBookingEvent(id, { eventId, htmlLink });
    } catch (e) {
      console.warn('Calendar create failed; booking saved locally only:', e.message || e);
    }

    res.json({ ok: true, id, orderId, eventId, htmlLink, cancelToken });
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ error: 'Failed to create booking' });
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

    // Try to cancel calendar event if exists
    if (booking.eventId) {
      try {
        await deleteCalendarEvent(booking.eventId);
      } catch (e) {
        console.warn('Calendar delete failed (continuing with local cancel):', e.message || e);
      }
    }

    const success = cancelBooking(id);
    if (!success) return res.status(409).json({ error: 'Could not cancel (maybe already cancelled)' });
    res.json({ ok: true });
  } catch (err) {
    console.error('Cancel error:', err);
    res.status(500).json({ error: 'Failed to cancel booking' });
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
    res.status(500).json({ error: 'Failed to load hotel' });
  }
});

// Admin Hotels CRUD (protected)
const uploadDir = path.join(__dirname, '../public/images/hotels');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

function validateSlug(slug){ return /^[a-z0-9-]+$/.test(slug); }

app.get('/api/admin/hotels', requireAdmin, (req, res) => {
  try{
    ensureDB();
    const activeOnly = String(req.query.activeOnly || 'false') === 'true';
    const rows = listHotels({ activeOnly });
    res.json({ ok: true, hotels: rows });
  } catch(e){
    res.status(500).json({ error: 'Failed to list hotels' });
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
    res.status(500).json({ error: 'Failed to create hotel' });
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
    res.status(500).json({ error: 'Failed to update hotel' });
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
    res.status(500).json({ error: 'Failed to delete hotel' });
  }
});

app.post('/api/admin/hotels/:id/banner', requireAdmin, upload.single('banner'), (req, res) => {
  try{
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const hotel = listHotels().find(h => h.id === id);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const slug = hotel.slug;
    const filePath = path.join(uploadDir, `${slug}.jpg`);
    fs.writeFileSync(filePath, req.file.buffer);
    const publicUrl = `/images/hotels/${slug}.jpg`;
    updateHotel(id, { bannerUrl: publicUrl });
    res.json({ ok: true, bannerUrl: publicUrl });
  } catch(e){
    console.error('Banner upload failed', e);
    res.status(500).json({ error: 'Failed to upload banner' });
  }
});

// Admin API routes
app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const { from, to } = req.query;
    const today = new Date().toISOString().slice(0,10);
    const fromDate = from || today;
    const toDate = to || today;
    const rows = listBookingsInRange(fromDate, toDate);
    res.json({ ok: true, from: fromDate, to: toDate, bookings: rows });
  } catch (e) {
    console.error('Admin list bookings error', e);
    res.status(500).json({ error: 'Failed to list bookings' });
  }
});

app.patch('/api/admin/bookings/:id/assign', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const { driverId } = req.body || {};
    const did = (driverId === null || driverId === undefined || driverId === '') ? null : parseInt(driverId, 10);
    const ok = assignDriver(id, did);
    if (!ok) return res.status(400).json({ error: 'Invalid driver or booking' });
    res.json({ ok: true });
  } catch (e) {
    console.error('Admin assign error', e);
    res.status(500).json({ error: 'Failed to assign driver' });
  }
});

// Confirm booking: generate reservation number and tag calendar
app.post('/api/admin/bookings/:id/confirm', requireAdmin, async (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const booking = getBookingById(id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Cannot confirm a cancelled booking' });
    if (booking.reservationNumber) {
      return res.json({ ok: true, reservationNumber: booking.reservationNumber, alreadyConfirmed: true });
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

    // Update calendar event with tag (best effort)
    if (booking.eventId) {
      try { await tagEventWithReservation(booking.eventId, code); } catch {}
    }

    res.json({ ok: true, reservationNumber: code });
  } catch (e) {
    console.error('Confirm booking error', e);
    res.status(500).json({ error: 'Failed to confirm booking' });
  }
});

app.patch('/api/admin/bookings/:id/status', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const id = parseInt(req.params.id, 10);
    const { status } = req.body || {};
    const ok = updateBookingStatus(id, status);
    if (!ok) return res.status(400).json({ error: 'Invalid status or booking' });
    res.json({ ok: true });
  } catch (e) {
    console.error('Admin status error', e);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Admin Settings
app.get('/api/admin/settings', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const priceLabel = getSetting('price_label') || CONFIG.PRICE_LABEL;
    res.json({ ok: true, settings: { priceLabel } });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  try {
    ensureDB();
    const { priceLabel } = req.body || {};
    if (priceLabel != null) setSetting('price_label', String(priceLabel));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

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

// Serve admin page
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Serve index.html only for the root path; unknown paths 404 by default
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`Taxi Shuttle Service running on http://localhost:${PORT}`);
});
