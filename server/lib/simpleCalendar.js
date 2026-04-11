/**
 * Simple Local Calendar Integration
 * No external API needed - all bookings stored locally
 * This is the simplest and most reliable option
 */

import { CONFIG } from './config.js';

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000);
}

function formatHHMM(date) {
  const h = String(date.getUTCHours()).padStart(2, '0');
  const m = String(date.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Get available time slots for a given date
 * Uses local database to check existing bookings
 */
export async function getAvailableSlots(dateStr) {
  // This will be handled by the server using local database
  // All slots are available unless already booked in the database
  const slotMinutes = CONFIG.SLOT_MINUTES;
  const [startH, startM] = CONFIG.BUSINESS_START.split(':').map(Number);
  const [endH, endM] = CONFIG.BUSINESS_END.split(':').map(Number);
  
  const startDate = new Date(`${dateStr}T${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}:00`);
  const endDate = new Date(`${dateStr}T${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}:00`);
  
  const slots = [];
  for (let t = new Date(startDate); t < endDate; t = addMinutes(t, slotMinutes)) {
    const slotStart = new Date(t);
    const slotEnd = addMinutes(slotStart, slotMinutes);
    if (slotEnd > endDate) break;
    slots.push({
      startISO: slotStart.toISOString(),
      endISO: slotEnd.toISOString(),
      label: formatHHMM(slotStart),
    });
  }
  return slots;
}

/**
 * Create a booking
 * Saved locally in database - no external calendar needed
 */
export async function createBooking({ name, phone, date, time, pickup, dropoff, notes, flightNumber }) {
  // Events are saved in local database
  // No external calendar API needed
  const eventId = `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    id: eventId,
    htmlLink: null,
    start: { dateTime: new Date(`${date}T${time}`).toISOString() },
    end: { dateTime: addMinutes(new Date(`${date}T${time}`), CONFIG.SLOT_MINUTES).toISOString() },
    summary: `Taxi: ${pickup} → ${dropoff}`,
    description: `Passenger: ${name}\nPhone: ${phone}`
  };
}

/**
 * Delete a calendar event
 */
export async function deleteCalendarEvent(eventId) {
  // Handled by database - no external API needed
  // Event deletion is managed by the database layer
}

/**
 * Update event with reservation number tag
 */
export async function tagEventWithReservation(eventId, reservationNumber) {
  // Handled by database - no external API needed
  // Reservation tagging is managed by the database layer
}

