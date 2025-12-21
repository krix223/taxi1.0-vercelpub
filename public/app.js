const priceEl = document.getElementById('priceLabel');
const dateEl = document.getElementById('date');
const timeSelectEl = document.getElementById('timeSelect');
const formEl = document.getElementById('bookingForm');
const orderBtn = document.getElementById('orderBtn');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const isCustom = params.get('custom') === '1';

let selectedTime = null;
let config = { priceLabel: '', slotMinutes: 30, timezone: 'UTC' };
let currentPrice = '—';

// Phone prefix data (EU pinned at top)
const EU_CODES = ['+43','+32','+359','+385','+357','+420','+45','+372','+358','+33','+49','+30','+36','+353','+39','+371','+370','+352','+356','+31','+48','+351','+40','+421','+386','+34','+46'];
const COUNTRIES = [
  // Balkans and nearby
  { code: '+355', name: 'Albania', flag: '🇦🇱' },
  { code: '+387', name: 'Bosnia and Herzegovina', flag: '🇧🇦' },
  { code: '+383', name: 'Kosovo', flag: '🇽🇰' },
  { code: '+382', name: 'Montenegro', flag: '🇲🇪' },
  { code: '+389', name: 'North Macedonia', flag: '🇲🇰' },
  { code: '+381', name: 'Serbia', flag: '🇷🇸' },
  { code: '+30', name: 'Greece', flag: '🇬🇷' },
  { code: '+40', name: 'Romania', flag: '🇷🇴' },
  { code: '+359', name: 'Bulgaria', flag: '🇧🇬' },
  { code: '+385', name: 'Croatia', flag: '🇭🇷' },
  { code: '+386', name: 'Slovenia', flag: '🇸🇮' },
  // EU/EEA
  { code: '+43', name: 'Austria', flag: '🇦🇹' },
  { code: '+32', name: 'Belgium', flag: '🇧🇪' },
  { code: '+357', name: 'Cyprus', flag: '🇨🇾' },
  { code: '+420', name: 'Czechia', flag: '🇨🇿' },
  { code: '+45', name: 'Denmark', flag: '🇩🇰' },
  { code: '+372', name: 'Estonia', flag: '🇪🇪' },
  { code: '+358', name: 'Finland', flag: '🇫🇮' },
  { code: '+33', name: 'France', flag: '🇫🇷' },
  { code: '+49', name: 'Germany', flag: '🇩🇪' },
  { code: '+36', name: 'Hungary', flag: '🇭🇺' },
  { code: '+353', name: 'Ireland', flag: '🇮🇪' },
  { code: '+39', name: 'Italy', flag: '🇮🇹' },
  { code: '+371', name: 'Latvia', flag: '🇱🇻' },
  { code: '+370', name: 'Lithuania', flag: '🇱🇹' },
  { code: '+352', name: 'Luxembourg', flag: '🇱🇺' },
  { code: '+356', name: 'Malta', flag: '🇲🇹' },
  { code: '+31', name: 'Netherlands', flag: '🇳🇱' },
  { code: '+47', name: 'Norway', flag: '🇳🇴' },
  { code: '+48', name: 'Poland', flag: '🇵🇱' },
  { code: '+351', name: 'Portugal', flag: '🇵🇹' },
  { code: '+421', name: 'Slovakia', flag: '🇸🇰' },
  { code: '+34', name: 'Spain', flag: '🇪🇸' },
  { code: '+46', name: 'Sweden', flag: '🇸🇪' },
  { code: '+41', name: 'Switzerland', flag: '🇨🇭' },
  { code: '+44', name: 'United Kingdom', flag: '🇬🇧' },
  // Other common origins
  { code: '+90', name: 'Turkey', flag: '🇹🇷' },
  { code: '+971', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: '+966', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: '+7', name: 'Russia/Kazakhstan', flag: '🇷🇺' },
  { code: '+380', name: 'Ukraine', flag: '🇺🇦' },
  { code: '+373', name: 'Moldova', flag: '🇲🇩' },
  { code: '+1', name: 'United States/Canada', flag: '🇺🇸' },
];

// Summary elements
const routeSummaryEl = document.getElementById('routeSummary');
const dateSummaryEl = document.getElementById('dateSummary');
const timeSummaryEl = document.getElementById('timeSummary');
const priceSummaryEl = document.getElementById('priceSummary');

init();

if (timeSelectEl) {
  timeSelectEl.addEventListener('change', () => {
    const v = timeSelectEl.value;
    selectedTime = v || null;
    const btnText = orderBtn.querySelector('.btn-text');
    if (btnText) {
      orderBtn.disabled = !selectedTime;
    } else {
      orderBtn.disabled = !selectedTime;
    }
    setSummary();
  });
}

function populateCountryPrefix() {
  const sel = document.getElementById('countryPrefix');
  if (!sel) return;
  sel.innerHTML = '';
  const euGroup = document.createElement('optgroup');
  euGroup.label = 'EU countries';
  const restGroup = document.createElement('optgroup');
  restGroup.label = 'All countries';

  // Make a unique ordered list with EU first
  const euSet = new Set(EU_CODES);
  const euList = COUNTRIES.filter(c => euSet.has(c.code));
  const restList = COUNTRIES.filter(c => !euSet.has(c.code)).sort((a,b)=> a.name.localeCompare(b.name));

  euList.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.code;
    opt.textContent = `${c.flag} ${c.name} (${c.code})`;
    euGroup.appendChild(opt);
  });
  restList.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.code;
    opt.textContent = `${c.flag} ${c.name} (${c.code})`;
    restGroup.appendChild(opt);
  });
  sel.appendChild(euGroup);
  sel.appendChild(restGroup);

  // Try preselect from URL or default to Albania if present
  const fromParam = params.get('cc');
  const defaultCode = fromParam || '+355';
  const hasDefault = Array.from(sel.options).some(o => o.value === defaultCode);
  sel.value = hasDefault ? defaultCode : sel.options[0]?.value;
}

function composeE164() {
  const sel = document.getElementById('countryPrefix');
  const local = document.getElementById('localPhone');
  if (!sel || !local) return '';
  const digits = (local.value || '').replace(/\D+/g, '');
  const code = sel.value || '';
  return `${code}${digits}`;
}

async function init() {
  try {
    const resp = await fetch('/api/public-config');
    if (!resp.ok) {
      throw new Error(`Config error: ${resp.status}`);
    }
    const cfg = await resp.json();
    config = cfg;
    const overridePrice = params.get('priceLabel');
    currentPrice = isCustom ? 'You will get a price via WhatsApp' : (overridePrice || cfg.priceLabel || '—');
    if (priceEl) priceEl.textContent = currentPrice;
  } catch (e) {
    console.error('Config load error:', e);
    currentPrice = '—';
    if (priceEl) priceEl.textContent = 'Price';
    // Show error but don't block initialization
    if (statusEl) {
      statusEl.className = 'status-message error';
      statusEl.textContent = `⚠️ Connection issue: ${e.message || 'Please check your network'}`;
    }
  }

  // Optional prefill from query params (e.g., pickup=Hotel%20X&dropoff=TIA%20Airport)
  const pickupParam = params.get('pickup');
  const dropoffParam = params.get('dropoff');
  const flightParam = params.get('flightNumber');
  const sourceParam = params.get('source');
  const pickupEl = document.getElementById('pickup');
  const dropoffEl = document.getElementById('dropoff');
  const flightField = document.getElementById('flightField');
  const flightInput = document.getElementById('flightNumber');
  const flightLabel = document.getElementById('flightLabel');
  
  // Check if this is a Hotel X booking from index page (map-based pricing)
  const isHotelXBooking = (pickupParam === 'Hotel X' || dropoffParam === 'Hotel X') && !sourceParam;
  
  // Check if this is a hotel booking (has source parameter starting with "hotel:")
  const isHotelBooking = sourceParam && (sourceParam.startsWith('hotel:') || sourceParam.match(/^[a-z0-9-]+$/i));
  
  // Helper to check if value is TIA Airport
  const isTIA = (text) => {
    if (!text) return false;
    const lower = text.toLowerCase();
    return lower.includes('tia airport') || 
           lower.includes('tirana international airport') ||
           lower === 'tia' ||
           lower.includes('tirana airport');
  };
  
  // Helper to lock field and hide map
  const lockFieldAndHideMap = (inputEl, toggleBtnId, mapContainerId) => {
    if (inputEl) {
      inputEl.readOnly = true;
      inputEl.classList.add('readonly');
    }
    const toggleBtn = document.getElementById(toggleBtnId);
    if (toggleBtn) toggleBtn.style.display = 'none';
    const mapContainer = document.getElementById(mapContainerId);
    if (mapContainer) mapContainer.style.display = 'none';
  };

  // Set pickup value - always set TIA Airport, but only set Hotel X if not a Hotel X booking
  if (pickupParam && pickupEl) {
    if (isTIA(pickupParam)) {
      // Always set and lock TIA Airport
      pickupEl.value = 'TIA Airport';
      lockFieldAndHideMap(pickupEl, 'togglePickupMapBtn', 'pickupMapContainer');
    } else if (isHotelBooking) {
      // For hotel bookings, lock the hotel field and hide map
      pickupEl.value = pickupParam;
      lockFieldAndHideMap(pickupEl, 'togglePickupMapBtn', 'pickupMapContainer');
    } else if (!isHotelXBooking) {
      // Only set other values if not a Hotel X booking
      pickupEl.value = pickupParam;
    }
  }
  
  // Set dropoff value - always set TIA Airport, but only set Hotel X if not a Hotel X booking
  if (dropoffParam && dropoffEl) {
    if (isTIA(dropoffParam)) {
      // Always set and lock TIA Airport
      dropoffEl.value = 'TIA Airport';
      lockFieldAndHideMap(dropoffEl, 'toggleDropoffMapBtn', 'dropoffMapContainer');
    } else if (isHotelBooking) {
      // For hotel bookings, lock the hotel field and hide map
      dropoffEl.value = dropoffParam;
      lockFieldAndHideMap(dropoffEl, 'toggleDropoffMapBtn', 'dropoffMapContainer');
    } else if (!isHotelXBooking) {
      // Only set other values if not a Hotel X booking
      dropoffEl.value = dropoffParam;
    }
  }
  
  if (flightParam && flightInput) flightInput.value = flightParam;

  // Show & require flight number when airport involved
  const textIncludesAirport = (txt) => (txt || '').toLowerCase().includes('airport');
  const setFlightVisibility = () => {
    const requiresFlight = textIncludesAirport(pickupEl?.value) || textIncludesAirport(dropoffEl?.value);
    if (requiresFlight) {
      if (flightField) flightField.style.display = '';
      if (flightInput) flightInput.required = true;
      if (flightLabel) flightLabel.classList.add('required');
    } else {
      if (flightField) flightField.style.display = 'none';
      if (flightInput) {
        flightInput.required = false;
        flightInput.value = '';
      }
      if (flightLabel) flightLabel.classList.remove('required');
    }
    setSummary();
  };
  setFlightVisibility();

  // Update dynamically when user edits locations
  [pickupEl, dropoffEl].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => { 
      setFlightVisibility(); 
      // If map-based pricing is active, recalculate price
      if (window.updatePrice && isHotelXBooking) {
        window.updatePrice();
      }
      setSummary(); 
    });
  });

  // Swap button removed - users can manually edit if needed

  // Default date: today in local timezone yyyy-mm-dd
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  const todayStr = `${y}-${m}-${d}`;
  dateEl.value = todayStr;
  dateEl.min = todayStr;
  previousDate = todayStr; // Initialize previous date
  
  // Make date input open calendar on click
  if (dateEl) {
    dateEl.addEventListener('click', function() {
      // Focus and show picker
      this.focus();
      this.showPicker?.();
    });
    
    // Also open on focus
    dateEl.addEventListener('focus', function() {
      // Small delay to ensure it opens
      setTimeout(() => {
        this.showPicker?.();
      }, 10);
    });
  }
  
  setSummary();
  
  // Load country prefix first (doesn't require network)
  try {
    populateCountryPrefix();
  } catch (e) {
    console.error('Country prefix error:', e);
  }
  
  // Then load availability (requires network)
  await loadAvailability();
  // basic input sanitization for local phone
  const local = document.getElementById('localPhone');
  if (local) {
    local.addEventListener('input', () => {
      local.value = local.value.replace(/[^0-9 ]+/g, '');
    });
  }
  // close modal handler
  const closeBtn = document.getElementById('closeModalBtn');
  const modal = document.getElementById('successModal');
  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => { 
      modal.style.display = 'none';
      // Redirect to thank you page
      window.location.href = '/thank-you.html';
    });
    modal.addEventListener('click', (ev) => { 
      if (ev.target === modal) {
        modal.style.display = 'none';
        // Redirect to thank you page
        window.location.href = '/thank-you.html';
      }
    });
  }
}

let previousDate = null;
dateEl.addEventListener('change', () => {
  const currentDate = dateEl.value;
  // Only clear selected time if date actually changed
  if (previousDate && previousDate !== currentDate) {
    selectedTime = null;
    if (timeSelectEl) timeSelectEl.value = '';
  }
  previousDate = currentDate;
  setSummary();
  loadAvailability();
});

function formatDateForAlbania(dateStr) {
  if (!dateStr) return '—';
  try {
    const date = new Date(dateStr + 'T00:00:00');
    // Format as DD/MM/YYYY
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch (e) {
    return dateStr;
  }
}

function formatTimeForAlbania(timeStr) {
  if (!timeStr) return '—';
  // Time is already in 24h format, just add timezone info
  return `${timeStr} (UTC+1)`;
}

function setSummary() {
  const pickupEl = document.getElementById('pickup');
  const dropoffEl = document.getElementById('dropoff');
  const pickup = (pickupEl?.value || '').trim() || 'Pickup';
  const dropoff = (dropoffEl?.value || '').trim() || 'Dropoff';
  if (routeSummaryEl) routeSummaryEl.textContent = `${pickup} → ${dropoff}`;

  if (dateSummaryEl) {
    const formattedDate = formatDateForAlbania(dateEl?.value);
    dateSummaryEl.textContent = `Date: ${formattedDate}`;
  }
  if (timeSummaryEl) {
    const formattedTime = formatTimeForAlbania(selectedTime);
    timeSummaryEl.textContent = `Time: ${formattedTime}`;
  }
  
  // Use calculated price from map if available (for Hotel X bookings)
  let displayPrice = currentPrice || '—';
  if (window.calculatedPrice) {
    displayPrice = window.calculatedPrice;
  }
  if (priceSummaryEl) priceSummaryEl.textContent = `Price: ${displayPrice}`;
}

// Make setSummary available globally for map script
window.setSummary = setSummary;

async function loadAvailability() {
  // Save the currently selected time before clearing
  const savedTime = selectedTime;
  selectedTime = null;
  orderBtn.disabled = true;
  statusEl.textContent = '';
  const date = dateEl.value;
  if (!date) return;
  if (timeSelectEl) {
    timeSelectEl.innerHTML = '<option>Loading…</option>';
    timeSelectEl.disabled = true;
  }
  try {
    const resp = await fetch(`/api/availability?date=${encodeURIComponent(date)}`);
    if (!resp.ok) {
      throw new Error(`Server error: ${resp.status} ${resp.statusText}`);
    }
    const data = await resp.json();
    if (data.error) {
      throw new Error(data.error);
    }
    renderTimeOptions(data.slots || [], savedTime);
  } catch (e) {
    console.error('Availability load error:', e);
    if (timeSelectEl) {
      const errorMsg = e.message || 'Network error';
      timeSelectEl.innerHTML = `<option value="">Error: ${errorMsg}</option>`;
      timeSelectEl.disabled = true;
    }
    // Show error in status element if available
    if (statusEl) {
      statusEl.className = 'status-message error';
      statusEl.textContent = `⚠️ Failed to load time slots: ${e.message || 'Please check your connection'}`;
    }
  }
}

function renderTimeOptions(slots, savedTime = null) {
  if (!timeSelectEl) return;
  timeSelectEl.innerHTML = '';
  if (!slots.length) {
    const opt = document.createElement('option');
    opt.textContent = 'We are fully booked — please choose another day';
    opt.value = '';
    timeSelectEl.appendChild(opt);
    timeSelectEl.disabled = true;
    selectedTime = null;
    timeSummaryEl && (timeSummaryEl.textContent = 'Time: —');
    return;
  }
  const placeholder = document.createElement('option');
  placeholder.textContent = 'Select a time';
  placeholder.value = '';
  timeSelectEl.appendChild(placeholder);
  slots.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.label;
    opt.textContent = s.label;
    timeSelectEl.appendChild(opt);
  });
  timeSelectEl.disabled = false;
  
  // Restore saved time if it's still available
  if (savedTime) {
    const timeStillAvailable = slots.some(s => s.label === savedTime);
    if (timeStillAvailable) {
      timeSelectEl.value = savedTime;
      selectedTime = savedTime;
      orderBtn.disabled = false;
      setSummary();
    }
  }
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusEl.className = 'status-message';
  statusEl.textContent = '';
  if (!selectedTime) {
    statusEl.className = 'status-message error';
    statusEl.textContent = '⚠️ Please select a time slot.';
    return;
  }
  const pickupEl = document.getElementById('pickup');
  const dropoffEl = document.getElementById('dropoff');
  const pickupVal = pickupEl ? (pickupEl.value || '').trim() : '';
  const dropoffVal = dropoffEl ? (dropoffEl.value || '').trim() : '';
  const flightInput = document.getElementById('flightNumber');
  const flightVal = flightInput ? (flightInput.value || '').trim() : '';
  const requiresFlight = pickupVal.toLowerCase().includes('airport') || dropoffVal.toLowerCase().includes('airport');

  const composedPhone = composeE164();
  const payload = {
    name: document.getElementById('name').value.trim(),
    phone: composedPhone,
    pickup: pickupVal,
    dropoff: dropoffVal,
    notes: document.getElementById('notes').value.trim(),
    date: dateEl.value,
    time: selectedTime,
    flightNumber: flightVal || undefined,
    source: params.get('source') || undefined,
  };
  if (!payload.name || !payload.phone || !payload.pickup || !payload.dropoff) {
    statusEl.className = 'status-message error';
    statusEl.textContent = '⚠️ Please fill all required fields.';
    return;
  }
  // Client-side phone validation in E.164
  const e164 = /^\+[1-9]\d{6,14}$/;
  if (!e164.test(payload.phone)) {
    statusEl.className = 'status-message error';
    statusEl.textContent = '⚠️ Please enter a valid phone number (e.g., +3556xxxxxxx)';
    return;
  }
  if (requiresFlight && !flightVal) {
    statusEl.className = 'status-message error';
    statusEl.textContent = '⚠️ Flight number is required for airport rides.';
    return;
  }
  orderBtn.disabled = true;
  const btnText = orderBtn.querySelector('.btn-text');
  const btnLoader = orderBtn.querySelector('.btn-loader');
  if (btnText) btnText.textContent = 'Booking…';
  if (btnLoader) btnLoader.style.display = 'inline-block';
  statusEl.className = 'status-message';
  statusEl.textContent = '';
  
  try {
    const resp = await fetch('/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (resp.ok && data.ok) {
      statusEl.className = 'status-message success';
      const orderLine = data.orderId ? ` Your Order ID is ${data.orderId}.` : '';
      statusEl.textContent = `✅ Booked! We have saved your ride.${orderLine} You will be contacted shortly.`;
      // Show 48h confirmation notice popup
      const modal = document.getElementById('successModal');
      if (modal) {
        // Scroll to top to ensure modal is visible
        window.scrollTo({ top: 0, behavior: 'smooth' });
        modal.style.display = 'flex';
      }
      formEl.reset();
      // Keep selected country prefix; only clear local number
      const local = document.getElementById('localPhone');
      if (local) local.value = '';
      selectedTime = null;
      await loadAvailability();
    } else if (resp.status === 409) {
      statusEl.className = 'status-message error';
      statusEl.textContent = `⚠️ ${data.error || 'Selected time was just taken. Please choose another time.'}`;
    } else {
      // Show the actual error message from the server
      const errorMsg = data.error || `Booking failed (${resp.status})`;
      statusEl.className = 'status-message error';
      statusEl.textContent = `⚠️ ${errorMsg}`;
      console.error('Booking error:', errorMsg, data);
    }
  } catch (err) {
    statusEl.className = 'status-message error';
    statusEl.textContent = `❌ Sorry, booking failed: ${err.message || 'Please try again or contact us.'}`;
    console.error('Booking exception:', err);
  } finally {
    if (btnText) btnText.textContent = 'Book Your Ride';
    if (btnLoader) btnLoader.style.display = 'none';
    orderBtn.disabled = false;
  }
});
