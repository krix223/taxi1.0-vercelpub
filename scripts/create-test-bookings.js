/**
 * Script to create 50 test reservations for testing the calendar view
 * Run with: node scripts/create-test-bookings.js
 */

import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import database functions
import { initDB, insertBooking, listDrivers } from '../server/lib/db.js';

// Initialize database
initDB();

// Sample data for generating random bookings
const firstNames = ['John', 'Maria', 'Ahmed', 'Sophie', 'Marco', 'Elena', 'David', 'Ana', 'Luca', 'Irina', 'Michael', 'Fatima', 'Carlos', 'Olga', 'Ivan'];
const lastNames = ['Smith', 'Garcia', 'Johnson', 'Martinez', 'Brown', 'Wilson', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Robinson'];
const pickupLocations = ['Tirana Airport', 'Tirana Center', 'Durres Beach', 'Saranda Port', 'Vlora City Center', 'Berat Old Town', 'Gjirokaster Castle', 'Ksamil Beach', 'Shkodra Lake', 'Butrint National Park'];
const dropoffLocations = ['Tirana Airport', 'Tirana Blloku District', 'Durres Amphitheater', 'Saranda Promenade', 'Vlora Marina', 'Berat Castle', 'Gjirokaster Bazaar', 'Ksamil Islands', 'Shkodra Castle', 'Butrint Ruins'];
const hotels = ['hotel-albania', 'hotel-tirana', 'grand-hotel', 'beach-resort', 'city-inn'];

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generatePhone() {
  // Generate Albanian phone number format
  const prefix = '+35569';
  const suffix = Math.floor(Math.random() * 10000000).toString().padStart(7, '0');
  return prefix + suffix;
}

function generateDate(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
}

function generateTimeSlot() {
  // Generate time slots between 06:00 and 22:00
  const hours = Math.floor(Math.random() * 16) + 6; // 6-21
  const minutes = Math.random() < 0.5 ? '00' : '30';
  return `${hours.toString().padStart(2, '0')}:${minutes}`;
}

function generateCancelToken() {
  return crypto.randomBytes(16).toString('hex');
}

function generateReservationNumber() {
  // Generate a 6-character alphanumeric code
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function generateOrderId(num) {
  return '#' + num.toString().padStart(5, '0');
}

async function createTestBookings() {
  console.log('Creating 50 test reservations...\n');
  
  const drivers = listDrivers();
  const driverIds = drivers.map(d => d.id);
  
  const bookings = [];
  
  for (let i = 0; i < 50; i++) {
    // Spread bookings across next 30 days
    const daysOffset = Math.floor(Math.random() * 30);
    const date = generateDate(daysOffset);
    const time = generateTimeSlot();
    
    // Create startISO and endISO (1 hour slot)
    const startISO = `${date}T${time}:00`;
    const [hours, minutes] = time.split(':');
    const endHour = (parseInt(hours) + 1).toString().padStart(2, '0');
    const endISO = `${date}T${endHour}:${minutes}:00`;
    
    const booking = {
      name: `${randomElement(firstNames)} ${randomElement(lastNames)}`,
      phone: generatePhone(),
      pickup: randomElement(pickupLocations),
      dropoff: randomElement(dropoffLocations),
      notes: Math.random() > 0.7 ? 'Test booking - please confirm' : null,
      flightNumber: Math.random() > 0.8 ? `W${Math.floor(Math.random() * 9000) + 1000}` : null,
      date,
      time,
      startISO,
      endISO,
      status: Math.random() > 0.1 ? 'booked' : (Math.random() > 0.5 ? 'cancelled' : 'completed'),
      cancelToken: generateCancelToken(),
      source: Math.random() > 0.6 ? randomElement(hotels) : 'site',
      orderId: generateOrderId(i + 1),
      reservationNumber: generateReservationNumber(),
      confirmedAt: Math.random() > 0.3 ? new Date().toISOString() : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      driverId: Math.random() > 0.4 ? randomElement(driverIds) : null
    };
    
    try {
      insertBooking(booking);
      bookings.push(booking);
      console.log(`✓ Created booking ${booking.orderId}: ${booking.name} - ${booking.date} ${booking.time}`);
    } catch (error) {
      console.error(`✗ Failed to create booking ${i + 1}:`, error.message);
    }
  }
  
  console.log(`\n✅ Successfully created ${bookings.length} test reservations`);
  console.log('\nBooking summary:');
  console.log(`- Date range: Today to ${generateDate(29)}`);
  console.log(`- Statuses: booked, cancelled, completed`);
  console.log(`- Sources: site and various hotels`);
  console.log(`- Some bookings have drivers assigned`);
  
  process.exit(0);
}

createTestBookings().catch(err => {
  console.error('Error creating test bookings:', err);
  process.exit(1);
});