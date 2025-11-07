const hotelId = (location.pathname.split('/').pop() || '').toLowerCase();
const titleEl = document.getElementById('hotelTitle');
const poweredByEl = document.getElementById('poweredBy');
const toAirportEl = document.getElementById('bookToAirport');
const fromAirportEl = document.getElementById('bookFromAirport');
const customEl = document.getElementById('bookCustom');

// Derive human label from hotelId (x1..x15)
const hotelLabel = /^x\d{1,2}$/.test(hotelId) ? `Private Hotel Transport ${hotelId.toUpperCase()}` : 'Private Hotel Transport';
const poweredByLabel = /^x\d{1,2}$/.test(hotelId) ? `Powered by Taxi ${hotelId.toUpperCase()}` : 'Powered by Taxi';

if (titleEl) titleEl.textContent = hotelLabel;
if (poweredByEl) poweredByEl.textContent = poweredByLabel;

document.title = hotelLabel;

const hotelNameForPickup = /^x\d{1,2}$/.test(hotelId) ? `Hotel ${hotelId.toUpperCase()}` : 'Your Hotel';

function buildUrl(params){
  const qs = new URLSearchParams(params).toString();
  return `/booking.html?${qs}`;
}

if (toAirportEl) {
  toAirportEl.href = buildUrl({ pickup: hotelNameForPickup, dropoff: 'TIA Airport', source: hotelId });
}
if (fromAirportEl) {
  fromAirportEl.href = buildUrl({ pickup: 'TIA Airport', dropoff: hotelNameForPickup, source: hotelId });
}
if (customEl) {
  customEl.href = buildUrl({ pickup: hotelNameForPickup, source: hotelId });
}
