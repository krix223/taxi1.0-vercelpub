import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const DATA_DIR = path.join(path.dirname(new URL(import.meta.url).pathname), '../../data');
const DB_PATH = path.join(DATA_DIR, 'app.db');

let db;

export function initDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  migrate();
  return db;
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

export function listBookingsInRange(fromDate, toDate) {
  // inclusive range by date string
  const rows = db.prepare(`
    SELECT b.*, d.name AS driverName, d.phone AS driverPhone
    FROM bookings b
    LEFT JOIN drivers d ON d.id = b.driverId
    WHERE b.date >= @fromDate AND b.date <= @toDate
    ORDER BY b.date ASC, b.time ASC
  `).all({ fromDate, toDate });
  return rows;
}

export function assignDriver(bookingId, driverId) {
  const now = new Date().toISOString();
  if (driverId != null) {
    const driver = db.prepare(`SELECT id, active FROM drivers WHERE id = ?`).get(driverId);
    if (!driver || driver.active !== 1) return false;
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
