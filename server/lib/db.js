import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

// Use fileURLToPath for proper path resolution in all environments (including Docker)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'app.db');

let db;

export function initDB() {
  try {
    // Ensure data directory exists
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      console.log(`[DB] Created data directory: ${DATA_DIR}`);
    }
    
    // Initialize database
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    migrate();
    console.log(`[DB] Database initialized at: ${DB_PATH}`);
    return db;
  } catch (error) {
    console.error('[DB] Failed to initialize database:', error);
    throw error;
  }
}

function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      pickup TEXT NOT NULL,
      dropoff TEXT NOT NULL,
      notes TEXT,
      flightNumber TEXT,
      date TEXT NOT NULL,             -- YYYY-MM-DD
      time TEXT NOT NULL,             -- HH:mm
      startISO TEXT NOT NULL,
      endISO TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'booked', -- booked|cancelled|completed
      cancelToken TEXT NOT NULL,
      eventId TEXT,
      htmlLink TEXT,
      source TEXT,                    -- hotel or site source identifier
      orderId TEXT UNIQUE,            -- short public order identifier like #00001
      reservationNumber TEXT UNIQUE,  -- human-friendly confirmation code (admin confirm)
      confirmedAt TEXT,               -- ISO timestamp when confirmed
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
    CREATE INDEX IF NOT EXISTS idx_bookings_start ON bookings(startISO);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_bookings_resno ON bookings(reservationNumber);
    CREATE INDEX IF NOT EXISTS idx_bookings_orderid ON bookings(orderId);
  `);
  // Add missing columns if needed
  try {
    const cols = db.prepare(`PRAGMA table_info(bookings)`).all();
    const colNames = new Set(cols.map(c => c.name));
    if (!colNames.has('driverId')) {
      db.exec(`ALTER TABLE bookings ADD COLUMN driverId INTEGER`);
    }
    if (!colNames.has('source')) {
      db.exec(`ALTER TABLE bookings ADD COLUMN source TEXT`);
    }
    if (!colNames.has('reservationNumber')) {
      db.exec(`ALTER TABLE bookings ADD COLUMN reservationNumber TEXT`);
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_resno ON bookings(reservationNumber)`);
    }
    if (!colNames.has('confirmedAt')) {
      db.exec(`ALTER TABLE bookings ADD COLUMN confirmedAt TEXT`);
    }
    if (!colNames.has('orderId')) {
      db.exec(`ALTER TABLE bookings ADD COLUMN orderId TEXT`);
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_orderid ON bookings(orderId)`);
      // Backfill orderId for existing rows
      try {
        const get = db.prepare(`SELECT id FROM bookings WHERE orderId IS NULL ORDER BY id ASC`);
        const rows = get.all();
        if (rows && rows.length) {
          const set = db.prepare(`UPDATE bookings SET orderId=@orderId WHERE id=@id`);
          const tx = db.transaction((rows) => {
            // Ensure sequence initialized
            let seqRow = db.prepare(`SELECT value FROM settings WHERE key='order_seq'`).get();
            let seq = seqRow ? parseInt(seqRow.value,10) : 0;
            const upsert = db.prepare(`INSERT INTO settings(key,value) VALUES('order_seq', @v)
              ON CONFLICT(key) DO UPDATE SET value=excluded.value`);
            for (const r of rows) {
              seq += 1;
              upsert.run({ v: String(seq) });
              const code = '#' + String(seq).padStart(5, '0');
              set.run({ id: r.id, orderId: code });
            }
          });
          tx(rows);
        }
      } catch {}
    }
    if (!colNames.has('reminderSent')) {
      db.exec(`ALTER TABLE bookings ADD COLUMN reminderSent INTEGER DEFAULT 0`);
    }
  } catch (e) {
    // ignore
  }
  // Drivers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      carPlate TEXT,
      car TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_drivers_active ON drivers(active);
  `);
  // Add missing driver columns if needed
  try {
    const dcols = db.prepare(`PRAGMA table_info(drivers)`).all();
    const dnames = new Set(dcols.map(c => c.name));
    if (!dnames.has('carPlate')) {
      db.exec(`ALTER TABLE drivers ADD COLUMN carPlate TEXT`);
    }
    if (!dnames.has('car')) {
      db.exec(`ALTER TABLE drivers ADD COLUMN car TEXT`);
    }
  } catch {}
  // Hotels table
  db.exec(`
    CREATE TABLE IF NOT EXISTS hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,      -- e.g., x1, plaza-tirana
      displayName TEXT NOT NULL,      -- e.g., Hotel X1
      bannerUrl TEXT,                 -- optional full URL for hero image
      priceLabel TEXT,                -- optional override for price label
      active INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_hotels_active ON hotels(active);
    CREATE INDEX IF NOT EXISTS idx_hotels_slug ON hotels(slug);
  `);
  // Settings table (key/value)
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Sessions table for persistent session storage
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      exp INTEGER NOT NULL,
      createdAt INTEGER NOT NULL,
      ip TEXT,
      userAgent TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(exp);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
  `);

  // Rate limits table for persistent rate limiting
  db.exec(`
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      requests TEXT NOT NULL,
      lastRequest INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rate_limits_key ON rate_limits(key);
  `);

  // Failed login attempts table for tracking brute force attempts
  db.exec(`
    CREATE TABLE IF NOT EXISTS failed_login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ip TEXT NOT NULL,
      username TEXT,
      timestamp INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_failed_logins_ip ON failed_login_attempts(ip);
    CREATE INDEX IF NOT EXISTS idx_failed_logins_timestamp ON failed_login_attempts(timestamp);
  `);

  // Locked IPs table for IP lockout tracking
  db.exec(`
    CREATE TABLE IF NOT EXISTS locked_ips (
      ip TEXT PRIMARY KEY,
      lockedUntil INTEGER NOT NULL,
      attemptCount INTEGER NOT NULL,
      lockedAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_locked_ips_exp ON locked_ips(lockedUntil);
  `);

  // 2FA sessions table for verification codes
  db.exec(`
    CREATE TABLE IF NOT EXISTS two_fa_sessions (
      sessionId TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expiresAt INTEGER NOT NULL,
      messageId TEXT,
      username TEXT,
      ip TEXT,
      action TEXT,
      createdAt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_2fa_sessions_exp ON two_fa_sessions(expiresAt);
  `);
}

export function insertBooking(row) {
  const now = new Date().toISOString();
  const orderId = row.orderId || nextOrderId();
  const stmt = db.prepare(`
    INSERT INTO bookings (name, phone, pickup, dropoff, notes, flightNumber, date, time, startISO, endISO, status, cancelToken, eventId, htmlLink, source, orderId, createdAt, updatedAt)
    VALUES (@name, @phone, @pickup, @dropoff, @notes, @flightNumber, @date, @time, @startISO, @endISO, @status, @cancelToken, @eventId, @htmlLink, @source, @orderId, @createdAt, @updatedAt)
  `);
  const info = stmt.run({ ...row, orderId, status: row.status || 'booked', eventId: row.eventId || null, htmlLink: row.htmlLink || null, source: row.source || null, createdAt: now, updatedAt: now });
  return info.lastInsertRowid;
}

export function nextOrderId(){
  const tx = db.transaction(() => {
    const row = db.prepare(`SELECT value FROM settings WHERE key='order_seq'`).get();
    let seq = row ? parseInt(row.value, 10) : 0;
    seq = isNaN(seq) ? 0 : seq;
    const next = seq + 1;
    db.prepare(`INSERT INTO settings(key, value) VALUES('order_seq', @v)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value`).run({ v: String(next) });
    const code = '#' + String(next).padStart(5, '0');
    return code;
  });
  return tx();
}

export function updateBookingEvent(id, { eventId, htmlLink }) {
  const now = new Date().toISOString();
  db.prepare(`UPDATE bookings SET eventId=@eventId, htmlLink=@htmlLink, updatedAt=@now WHERE id=@id`).run({ id, eventId, htmlLink, now });
}

export function setBookingConfirmed(id, reservationNumber) {
  const now = new Date().toISOString();
  const res = db.prepare(`UPDATE bookings SET reservationNumber=@reservationNumber, confirmedAt=@now, updatedAt=@now WHERE id=@id AND status != 'cancelled'`).run({ id, reservationNumber, now });
  return res.changes > 0;
}

export function getBookingByReservation(reservationNumber) {
  return db.prepare(`SELECT * FROM bookings WHERE reservationNumber = ?`).get(reservationNumber);
}

export function getBookingById(id) {
  return db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id);
}

export function getBookedTimesForDate(date) {
  // returns array of times HH:mm for non-cancelled bookings on a date
  const rows = db.prepare(`SELECT time FROM bookings WHERE date = ? AND status = 'booked'`).all(date);
  return rows.map(r => r.time);
}

export function countBookingsForSlot(date, time) {
  const row = db.prepare(`SELECT COUNT(*) AS cnt FROM bookings WHERE date = ? AND time = ? AND status = 'booked'`).get(date, time);
  return row?.cnt || 0;
}

// Count bookings in a 3-hour window starting from a given time
export function countBookingsIn3HourWindow(date, startTime) {
  const [startH, startM] = startTime.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = startMinutes + (3 * 60); // 3 hours = 180 minutes
  
  // Get all bookings for the date
  const bookings = db.prepare(`
    SELECT time FROM bookings 
    WHERE date = ? AND status = 'booked'
  `).all(date);
  
  let count = 0;
  for (const booking of bookings) {
    const [h, m] = booking.time.split(':').map(Number);
    const bookingMinutes = h * 60 + m;
    
    // Check if booking time falls within the 3-hour window
    // Window can be up to 24:00 (1440 minutes), so we handle overflow
    if (endMinutes <= 1440) {
      // Normal case: window doesn't cross midnight
      if (bookingMinutes >= startMinutes && bookingMinutes < endMinutes) {
        count++;
      }
    } else {
      // Window crosses midnight (e.g., 23:00 to 02:00)
      const endMinutesNormalized = endMinutes - 1440;
      if (bookingMinutes >= startMinutes || bookingMinutes < endMinutesNormalized) {
        count++;
      }
    }
  }
  
  return count;
}

export function countsByTimeForDate(date) {
  const rows = db.prepare(`SELECT time, COUNT(*) AS cnt FROM bookings WHERE date = ? AND status = 'booked' GROUP BY time`).all(date);
  const m = new Map();
  rows.forEach(r => m.set(r.time, r.cnt));
  return m;
}

export function cancelBooking(id) {
  const now = new Date().toISOString();
  const res = db.prepare(`UPDATE bookings SET status='cancelled', updatedAt=@now WHERE id=@id AND status='booked'`).run({ id, now });
  return res.changes > 0;
}

export function deleteBooking(id) {
  try {
    // Get booking info before deletion for calendar cleanup
    const booking = db.prepare(`SELECT eventId FROM bookings WHERE id = ?`).get(id);
    const res = db.prepare(`DELETE FROM bookings WHERE id = ?`).run(id);
    return { success: res.changes > 0, eventId: booking?.eventId || null };
  } catch (e) {
    console.error('[Delete Booking Error]', e);
    return { success: false, eventId: null };
  }
}

export function ensureDB() {
  if (!db) initDB();
  return db;
}

// Settings helpers
export function getSetting(key) {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(key);
  return row ? row.value : null;
}

export function setSetting(key, value) {
  db.prepare(`INSERT INTO settings(key, value) VALUES(@key, @value)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value`).run({ key, value: String(value) });
}

// Admin-related DB helpers
export function insertDriver({ name, phone, carPlate, car, active = 1 }) {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO drivers (name, phone, carPlate, car, active, createdAt, updatedAt)
    VALUES (@name, @phone, @carPlate, @car, @active, @now, @now)
  `);
  const info = stmt.run({ name, phone: phone || null, carPlate: carPlate || null, car: car || null, active, now });
  return info.lastInsertRowid;
}

export function listDrivers({ activeOnly = false } = {}) {
  const sql = activeOnly ? `SELECT * FROM drivers WHERE active = 1 ORDER BY name` : `SELECT * FROM drivers ORDER BY active DESC, name`;
  return db.prepare(sql).all();
}

export function updateDriver(id, { name, phone, carPlate, car, active }) {
  const now = new Date().toISOString();
  const current = db.prepare(`SELECT * FROM drivers WHERE id = ?`).get(id);
  if (!current) return false;
  const newRow = {
    id,
    name: name ?? current.name,
    phone: phone === undefined ? current.phone : (phone || null),
    carPlate: carPlate === undefined ? current.carPlate : (carPlate || null),
    car: car === undefined ? current.car : (car || null),
    active: typeof active === 'number' ? active : current.active,
    now,
  };
  db.prepare(`UPDATE drivers SET name=@name, phone=@phone, carPlate=@carPlate, car=@car, active=@active, updatedAt=@now WHERE id=@id`).run(newRow);
  return true;
}

export function listBookingsInRange(fromDate, toDate, includePastBookings = false) {
  // First auto-complete past bookings
  const now = new Date();
  const today = now.toISOString().slice(0,10);
  const currentTime = now.getUTCHours().toString().padStart(2,'0') + ':' + now.getUTCMinutes().toString().padStart(2,'0');

  // Mark past dates and times as completed
  db.prepare(`
    UPDATE bookings 
    SET status = 'completed', updatedAt = @now
    WHERE status = 'booked' AND (
      date < @today OR 
      (date = @today AND time < @currentTime)
    )
  `).run({ now: now.toISOString(), today, currentTime });

  // Get bookings for the date range
  const rows = db.prepare(`
    SELECT b.*, d.name AS driverName, d.phone AS driverPhone, d.car AS driverCar, d.carPlate AS driverCarPlate
    FROM bookings b
    LEFT JOIN drivers d ON d.id = b.driverId
    WHERE b.date >= @fromDate AND b.date <= @toDate
    ${!includePastBookings ? "AND (b.status = 'booked' OR (b.date = @today AND b.status = 'completed' AND b.time >= @currentTime))" : ""}
    ORDER BY b.date ASC, b.time ASC
  `).all({ fromDate, toDate, today, currentTime });

  return rows;
}

export function assignDriver(bookingId, driverId) {
  const now = new Date().toISOString();
  if (driverId != null) {
    const driver = db.prepare(`SELECT id, active FROM drivers WHERE id = ?`).get(driverId);
    if (!driver || driver.active !== 1) return false;
  }
  
  // Ensure orderId exists (generate sequentially if missing)
  const booking = db.prepare(`SELECT orderId FROM bookings WHERE id = ?`).get(bookingId);
  let orderId = booking?.orderId;
  if (!orderId) {
    orderId = nextOrderId();
    db.prepare(`UPDATE bookings SET orderId=@orderId WHERE id=@id`).run({ id: bookingId, orderId });
  }
  
  const res = db.prepare(`UPDATE bookings SET driverId=@driverId, updatedAt=@now WHERE id=@id`).run({ id: bookingId, driverId, now });
  return res.changes > 0;
}

export function updateBookingStatus(id, status) {
  const allowed = new Set(['booked', 'cancelled', 'completed']);
  if (!allowed.has(status)) return false;
  const now = new Date().toISOString();
  const res = db.prepare(`UPDATE bookings SET status=@status, updatedAt=@now WHERE id=@id`).run({ id, status, now });
  return res.changes > 0;
}

// Auto-complete past bookings
export function autoCompletePastBookings() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const currentTime = now.getUTCHours().toString().padStart(2, '0') + ':' + now.getUTCMinutes().toString().padStart(2, '0');
  
  // Mark past dates as completed
  const pastDates = db.prepare(`
    UPDATE bookings 
    SET status='completed', updatedAt=@now 
    WHERE status='booked' 
    AND date < @today
  `).run({ now: now.toISOString(), today });

  // Mark past times of today as completed
  const pastTimes = db.prepare(`
    UPDATE bookings 
    SET status='completed', updatedAt=@now 
    WHERE status='booked' 
    AND date = @today 
    AND time < @currentTime
  `).run({ now: now.toISOString(), today, currentTime });

  return pastDates.changes + pastTimes.changes;
}

// Hotels helpers
export function insertHotel({ slug, displayName, bannerUrl, priceLabel, active = 1 }) {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO hotels (slug, displayName, bannerUrl, priceLabel, active, createdAt, updatedAt)
    VALUES (@slug, @displayName, @bannerUrl, @priceLabel, @active, @now, @now)
  `);
  const info = stmt.run({ slug, displayName, bannerUrl: bannerUrl || null, priceLabel: priceLabel || null, active: active ? 1 : 0, now });
  return info.lastInsertRowid;
}

export function listHotels({ activeOnly = false } = {}) {
  const sql = activeOnly ? `SELECT * FROM hotels WHERE active = 1 ORDER BY displayName COLLATE NOCASE` : `SELECT * FROM hotels ORDER BY active DESC, displayName COLLATE NOCASE`;
  return db.prepare(sql).all();
}

export function getHotelBySlug(slug) {
  return db.prepare(`SELECT * FROM hotels WHERE slug = ?`).get(slug);
}

export function updateHotel(id, { slug, displayName, bannerUrl, priceLabel, active }) {
  const now = new Date().toISOString();
  const current = db.prepare(`SELECT * FROM hotels WHERE id = ?`).get(id);
  if (!current) return false;
  const newRow = {
    id,
    slug: slug ?? current.slug,
    displayName: displayName ?? current.displayName,
    bannerUrl: bannerUrl === undefined ? current.bannerUrl : (bannerUrl || null),
    priceLabel: priceLabel === undefined ? current.priceLabel : (priceLabel || null),
    active: typeof active === 'number' ? active : current.active,
    now,
  };
  db.prepare(`UPDATE hotels SET slug=@slug, displayName=@displayName, bannerUrl=@bannerUrl, priceLabel=@priceLabel, active=@active, updatedAt=@now WHERE id=@id`).run(newRow);
  return true;
}

export function deleteHotel(id) {
  const res = db.prepare(`DELETE FROM hotels WHERE id = ?`).run(id);
  return res.changes > 0;
}

export function deleteDriver(id) {
  const res = db.prepare(`DELETE FROM drivers WHERE id = ?`).run(id);
  return res.changes > 0;
}

export function hasActiveBookings(driverId) {
  const row = db.prepare(`
    SELECT COUNT(*) as count 
    FROM bookings 
    WHERE driverId = ? AND status = 'booked'
  `).get(driverId);
  return row.count > 0;
}

// Get bookings that need reminders (2 hours before pickup time)
export function getBookingsNeedingReminder() {
  const now = new Date();
  const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours in milliseconds
  const twoHoursFromNowPlus5Min = new Date(twoHoursFromNow.getTime() + 5 * 60 * 1000); // 5 minute window
  
  // Get bookings that:
  // - Are in 'booked' status
  // - Start time is approximately 2 hours from now (within 5 minute window)
  // - Haven't had reminder sent yet
  const rows = db.prepare(`
    SELECT b.*, d.name AS driverName
    FROM bookings b
    LEFT JOIN drivers d ON d.id = b.driverId
    WHERE b.status = 'booked'
      AND b.reminderSent = 0
      AND b.startISO >= @twoHoursFromNow
      AND b.startISO <= @twoHoursFromNowPlus5Min
    ORDER BY b.startISO ASC
  `).all({
    twoHoursFromNow: twoHoursFromNow.toISOString(),
    twoHoursFromNowPlus5Min: twoHoursFromNowPlus5Min.toISOString()
  });
  
  return rows;
}

// Mark reminder as sent
export function markReminderSent(bookingId) {
  const now = new Date().toISOString();
  const res = db.prepare(`
    UPDATE bookings 
    SET reminderSent = 1, updatedAt = @now 
    WHERE id = @id
  `).run({ id: bookingId, now });
  return res.changes > 0;
}

// Clear all database data (keeps table structure)
export function clearAllData() {
  try {
    db.exec(`
      DELETE FROM bookings;
      DELETE FROM drivers;
      DELETE FROM hotels;
      DELETE FROM settings;
    `);
    // Reset order sequence
    db.prepare(`INSERT INTO settings(key, value) VALUES('order_seq', '0')
      ON CONFLICT(key) DO UPDATE SET value='0'`).run();
    // Re-seed default drivers
    const names = 'A,B,C,D,E,F,G,H,I,J,K,L,M,N,O'.split(',');
    names.forEach(n => insertDriver({ name: n }));
    return true;
  } catch (e) {
    console.error('[Clear DB Error]', e);
    return false;
  }
}

// =====================
// Session Management (Database-backed)
// =====================

export function createSession(token, exp, ip, userAgent) {
  const now = Date.now();
  db.prepare(`
    INSERT INTO sessions (token, exp, createdAt, ip, userAgent)
    VALUES (@token, @exp, @now, @ip, @userAgent)
  `).run({ token, exp, now, ip: ip || null, userAgent: userAgent || null });
}

export function getSession(token) {
  return db.prepare(`SELECT * FROM sessions WHERE token = ?`).get(token);
}

export function deleteSession(token) {
  db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
}

export function isValidSession(token) {
  const now = Date.now();
  const session = db.prepare(`SELECT * FROM sessions WHERE token = ? AND exp > ?`).get(token, now);
  return !!session;
}

export function cleanExpiredSessions() {
  const now = Date.now();
  db.prepare(`DELETE FROM sessions WHERE exp < ?`).run(now);
}

// =====================
// Rate Limiting (Database-backed)
// =====================

export function getRateLimit(key) {
  const row = db.prepare(`SELECT * FROM rate_limits WHERE key = ?`).get(key);
  if (!row) return null;
  return {
    requests: JSON.parse(row.requests),
    lastRequest: row.lastRequest
  };
}

export function setRateLimit(key, requests) {
  const now = Date.now();
  db.prepare(`
    INSERT INTO rate_limits (key, requests, lastRequest)
    VALUES (@key, @requests, @now)
    ON CONFLICT(key) DO UPDATE SET requests = excluded.requests, lastRequest = excluded.lastRequest
  `).run({ key, requests: JSON.stringify(requests), now });
}

export function cleanRateLimits(windowMs) {
  const cutoff = Date.now() - windowMs;
  // Clean old entries from JSON arrays
  const rows = db.prepare(`SELECT key, requests FROM rate_limits`).all();
  for (const row of rows) {
    try {
      const requests = JSON.parse(row.requests);
      const filtered = requests.filter(t => t > cutoff);
      if (filtered.length === 0) {
        db.prepare(`DELETE FROM rate_limits WHERE key = ?`).run(row.key);
      } else if (filtered.length !== requests.length) {
        db.prepare(`UPDATE rate_limits SET requests = ? WHERE key = ?`).run(JSON.stringify(filtered), row.key);
      }
    } catch {}
  }
}

// =====================
// Failed Login Tracking (Database-backed)
// =====================

export function recordFailedLoginAttempt(ip, username) {
  const now = Date.now();
  db.prepare(`
    INSERT INTO failed_login_attempts (ip, username, timestamp)
    VALUES (@ip, @username, @now)
  `).run({ ip, username: username || null, now });
}

export function getFailedLoginAttempts(ip, retentionMs) {
  const cutoff = Date.now() - retentionMs;
  // Clean old attempts first
  db.prepare(`DELETE FROM failed_login_attempts WHERE timestamp < ?`).run(cutoff);
  // Return count
  const row = db.prepare(`SELECT COUNT(*) as count FROM failed_login_attempts WHERE ip = ?`).get(ip);
  return row?.count || 0;
}

export function clearFailedLoginAttempts(ip) {
  db.prepare(`DELETE FROM failed_login_attempts WHERE ip = ?`).run(ip);
}

// =====================
// IP Lockout (Database-backed)
// =====================

export function lockIP(ip, durationMs, attemptCount) {
  const now = Date.now();
  const lockedUntil = now + durationMs;
  db.prepare(`
    INSERT INTO locked_ips (ip, lockedUntil, attemptCount, lockedAt)
    VALUES (@ip, @lockedUntil, @attemptCount, @now)
    ON CONFLICT(ip) DO UPDATE SET lockedUntil = excluded.lockedUntil, attemptCount = excluded.attemptCount, lockedAt = excluded.lockedAt
  `).run({ ip, lockedUntil, attemptCount, now });
}

export function isIPLocked(ip) {
  const now = Date.now();
  const row = db.prepare(`SELECT * FROM locked_ips WHERE ip = ? AND lockedUntil > ?`).get(ip, now);
  return !!row;
}

export function getIPLockRemainingTime(ip) {
  const now = Date.now();
  const row = db.prepare(`SELECT lockedUntil FROM locked_ips WHERE ip = ?`).get(ip);
  if (!row) return 0;
  const remaining = row.lockedUntil - now;
  return remaining > 0 ? Math.ceil(remaining / 60000) : 0; // Return minutes
}

export function cleanExpiredIPLocks() {
  const now = Date.now();
  db.prepare(`DELETE FROM locked_ips WHERE lockedUntil < ?`).run(now);
}

// =====================
// 2FA Sessions (Database-backed)
// =====================

export function create2FASession(sessionId, code, expiresAt, messageId, username, ip, action) {
  const now = Date.now();
  db.prepare(`
    INSERT INTO two_fa_sessions (sessionId, code, expiresAt, messageId, username, ip, action, createdAt)
    VALUES (@sessionId, @code, @expiresAt, @messageId, @username, @ip, @action, @now)
  `).run({ sessionId, code, expiresAt, messageId: messageId || null, username: username || null, ip: ip || null, action: action || null, now });
}

export function get2FASession(sessionId) {
  return db.prepare(`SELECT * FROM two_fa_sessions WHERE sessionId = ?`).get(sessionId);
}

export function delete2FASession(sessionId) {
  db.prepare(`DELETE FROM two_fa_sessions WHERE sessionId = ?`).run(sessionId);
}

export function cleanExpired2FASessions() {
  const now = Date.now();
  db.prepare(`DELETE FROM two_fa_sessions WHERE expiresAt < ?`).run(now);
}
