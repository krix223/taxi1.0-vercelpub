import { google } from 'googleapis';
import { CONFIG, ensureConfig } from './config.js';

ensureConfig();

function getOAuth2Client() {
  const { CLIENT_ID, CLIENT_SECRET, REFRESH_TOKEN } = CONFIG.OAUTH;
  const oAuth2Client = new google.auth.OAuth2(
    CLIENT_ID,
    CLIENT_SECRET,
    'urn:ietf:wg:oauth:2.0:oob'
  );
  oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
  return oAuth2Client;
}

function parseTimeHHMM(dateStr, hhmm, timeZone) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(`${dateStr}T00:00:00`);
  // Build date in timezone: use Intl to format, then reconstruct
  // Simpler: create in UTC then shift using timeZone offset approximated by toLocaleString
  const locale = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m));
  // The above is fine; Calendar API will accept timeZone explicitly.
  return locale;
}

function toRFC3339(dateStr, timeStr, timeZone) {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date(`${dateStr}T00:00:00`);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m));
  return { dateTime: utc.toISOString(), timeZone };
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

function formatHHMM(date) {
  const h = String(date.getUTCHours()).padStart(2, '0');
  const m = String(date.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export async function getAvailableSlots(dateStr) {
  const auth = getOAuth2Client();
  const calendar = google.calendar({ version: 'v3', auth });
  const tz = CONFIG.TIMEZONE;
  const slotMinutes = CONFIG.SLOT_MINUTES;

  // Build business day range in RFC3339
  const startObj = toRFC3339(dateStr, CONFIG.BUSINESS_START, tz);
  const endObj = toRFC3339(dateStr, CONFIG.BUSINESS_END, tz);

  // Fetch busy times
  const fb = await calendar.freebusy.query({
    requestBody: {
      timeMin: startObj.dateTime,
      timeMax: endObj.dateTime,
      timeZone: tz,
      items: [{ id: CONFIG.CALENDAR_ID }],
    },
  });
  const busy = (fb.data.calendars?.[CONFIG.CALENDAR_ID]?.busy) || [];

  // Build all candidate slots
  const startDate = new Date(startObj.dateTime);
  const endDate = new Date(endObj.dateTime);
  const slots = [];
  for (let t = new Date(startDate); t < endDate; t = addMinutes(t, slotMinutes)) {
    const slotStart = new Date(t);
    const slotEnd = addMinutes(slotStart, slotMinutes);
    if (slotEnd > endDate) break;

    // if overlaps any busy interval
    const overlaps = busy.some((b) => {
      const bStart = new Date(b.start);
      const bEnd = new Date(b.end);
      return slotStart < bEnd && slotEnd > bStart;
    });
    if (!overlaps) {
      slots.push({
        startISO: slotStart.toISOString(),
        endISO: slotEnd.toISOString(),
        label: formatHHMM(slotStart),
      });
    }
  }

  return slots;
}

export async function createBooking({ name, phone, date, time, pickup, dropoff, notes, flightNumber }) {
  const auth = getOAuth2Client();
  const calendar = google.calendar({ version: 'v3', auth });
  const tz = CONFIG.TIMEZONE;
  const startObj = toRFC3339(date, time, tz);
  const startDate = new Date(startObj.dateTime);
  const endDate = addMinutes(startDate, CONFIG.SLOT_MINUTES);

  const summary = `Taxi: ${pickup} → ${dropoff}`;
  const description = `Passenger: ${name}\nPhone: ${phone}\nPickup: ${pickup}\nDropoff: ${dropoff}`
    + (flightNumber ? `\nFlight: ${flightNumber}` : '')
    + (notes ? `\nNotes: ${notes}` : '');

  const event = await calendar.events.insert({
    calendarId: CONFIG.CALENDAR_ID,
    requestBody: {
      summary,
      description,
      start: { dateTime: startDate.toISOString(), timeZone: tz },
      end: { dateTime: endDate.toISOString(), timeZone: tz },
      colorId: '5',
    },
  });

  return event.data;
}

export async function deleteCalendarEvent(eventId) {
  const auth = getOAuth2Client();
  const calendar = google.calendar({ version: 'v3', auth });
  await calendar.events.delete({ calendarId: CONFIG.CALENDAR_ID, eventId });
}

export async function tagEventWithReservation(eventId, reservationNumber) {
  if (!eventId) return;
  const auth = getOAuth2Client();
  const calendar = google.calendar({ version: 'v3', auth });
  try {
    const { data: evt } = await calendar.events.get({ calendarId: CONFIG.CALENDAR_ID, eventId });
    const summary = String(evt.summary || 'Taxi booking');
    const desc = String(evt.description || '');
    const tag = `[#${reservationNumber}]`;
    const hasTag = summary.includes(tag) || desc.includes(tag);
    const newSummary = hasTag ? summary : `${tag} ${summary}`;
    const newDesc = hasTag ? desc : `${tag}\n${desc}`.trim();
    await calendar.events.patch({
      calendarId: CONFIG.CALENDAR_ID,
      eventId,
      requestBody: { summary: newSummary, description: newDesc }
    });
  } catch (e) {
    console.warn('Failed to tag calendar event with reservation number', e?.message || e);
  }
}
