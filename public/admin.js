(function(){
  const calEl = document.getElementById('calendar');
  const fromEl = document.getElementById('fromDate');
  const toEl = document.getElementById('toDate');
  const quickEl = document.getElementById('quickRange');
  const tokenEl = document.getElementById('adminToken');
  const saveTokenBtn = document.getElementById('saveToken');

  // New toolbar controls
  const statusFilterEl = document.getElementById('statusFilter');
  const driverFilterEl = document.getElementById('driverFilter');
  const unassignedOnlyEl = document.getElementById('unassignedOnly');
  const refreshBtn = document.getElementById('refreshBtn');
  const exportBtn = document.getElementById('exportBtn');
  const startHourEl = document.getElementById('startHour');
  const endHourEl = document.getElementById('endHour');
  const slotHeightEl = document.getElementById('slotHeight');
  const toastsEl = document.getElementById('toasts');

  // Tabs & advanced filters panel
  const tabCalendarBtn = document.getElementById('tabCalendar');
  const tabHotelsBtn = document.getElementById('tabHotels');
  const tabSettingsBtn = document.getElementById('tabSettings');
  const tabDriversBtn = document.getElementById('tabDrivers');
  const panelCalendar = document.getElementById('panelCalendar');
  const panelHotels = document.getElementById('panelHotels');
  const panelSettings = document.getElementById('panelSettings');
  const panelDrivers = document.getElementById('panelDrivers');
  const advToggleBtn = document.getElementById('advToggleBtn');
  const advancedPanel = document.getElementById('advancedPanel');

  // Settings controls
  const defaultPriceLabelEl = document.getElementById('defaultPriceLabel');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const settingsMsgEl = document.getElementById('settingsMsg');

  // Drivers panel controls
  const newDriverNameEl = document.getElementById('newDriverName');
  const newDriverPhoneEl = document.getElementById('newDriverPhone');
  const newDriverPlateEl = document.getElementById('newDriverPlate');
  const newDriverCarEl = document.getElementById('newDriverCar');
  const addDriverBtn = document.getElementById('addDriverBtn');
  const driversMsgEl = document.getElementById('driversMsg');
  const driversListEl = document.getElementById('driversList');

  const modal = document.getElementById('bookingModal');
  const bkWhen = document.getElementById('bkWhen');
  const bkRoute = document.getElementById('bkRoute');
  const bkPassenger = document.getElementById('bkPassenger');
  const bkNotes = document.getElementById('bkNotes');
  const driverSelect = document.getElementById('driverSelect');
  const saveAssignBtn = document.getElementById('saveAssign');
  const markCompletedBtn = document.getElementById('markCompleted');
  const confirmBtn = document.getElementById('confirmBooking');
  const resWrap = document.getElementById('bkResWrap');
  const resNoEl = document.getElementById('bkResNo');
  const copyResBtn = document.getElementById('copyResNo');
  const cancelBookingBtn = document.getElementById('cancelBooking');

  // Hotels section controls
  const hotelSlugEl = document.getElementById('hotelSlug');
  const hotelNameEl = document.getElementById('hotelName');
  const hotelPriceEl = document.getElementById('hotelPrice');
  const hotelActiveEl = document.getElementById('hotelActive');
  const createHotelBtn = document.getElementById('createHotelBtn');
  const hotelMsgEl = document.getElementById('hotelMsg');
  const hotelsListEl = document.getElementById('hotelsList');

  let ADMIN_TOKEN = localStorage.getItem('ADMIN_TOKEN') || '';
  if (ADMIN_TOKEN) tokenEl.value = ADMIN_TOKEN;

  let slotMinutes = 30; // default
  let timezone = 'UTC';

  // UI settings state
  let ui = {
    hStart: parseInt(localStorage.getItem('ADMIN_H_START') || '0', 10),
    hEnd: parseInt(localStorage.getItem('ADMIN_H_END') || '24', 10),
    hourPx: parseInt(localStorage.getItem('ADMIN_SLOT_HEIGHT') || '48', 10),
    status: localStorage.getItem('ADMIN_STATUS_FILTER') || 'all',
    driver: localStorage.getItem('ADMIN_DRIVER_FILTER') || 'all',
    unassignedOnly: localStorage.getItem('ADMIN_UNASSIGNED_ONLY') === '1'
  };

  let bookings = [];
  let drivers = [];
  let selectedBooking = null;

  // --- Tabs logic ---
  function activateTab(tab){
    const name = (tab||'').toLowerCase();
    // buttons
    [tabCalendarBtn, tabHotelsBtn, tabSettingsBtn, tabDriversBtn].forEach(btn=>{
      if (!btn) return;
      const isActive = (btn === tabCalendarBtn && name==='calendar') || (btn === tabHotelsBtn && name==='hotels') || (btn === tabSettingsBtn && name==='settings') || (btn === tabDriversBtn && name==='drivers');
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    // panels
    if (panelCalendar) panelCalendar.hidden = name !== 'calendar';
    if (panelHotels) panelHotels.hidden = name !== 'hotels';
    if (panelSettings) panelSettings.hidden = name !== 'settings';
    if (panelDrivers) panelDrivers.hidden = name !== 'drivers';
    try { localStorage.setItem('ADMIN_TAB', name); } catch {}
    // Lazy load per tab
    if (name === 'hotels') { loadHotels(); }
    if (name === 'settings') { loadSettings(); }
    if (name === 'drivers') { loadDriversAdmin(); }
  }

  function setAdvancedOpen(open){
    if (!advancedPanel || !advToggleBtn) return;
    advancedPanel.hidden = !open;
    advToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    try { localStorage.setItem('ADMIN_ADV_OPEN', open ? '1' : '0'); } catch {}
  }

  init();

  async function init() {
    // Require login token; redirect to login page if absent
    ADMIN_TOKEN = localStorage.getItem('ADMIN_TOKEN') || '';
    if (!ADMIN_TOKEN) {
      window.location.href = '/admin-login.html';
      return;
    }
    tokenEl.value = ADMIN_TOKEN;

    try {
      const cfg = await fetch('/api/public-config').then(r=>r.json());
      slotMinutes = cfg.slotMinutes || 30;
      timezone = cfg.timezone || 'UTC';
    } catch {}

    // Tabs: restore last active and wire handlers
    try {
      const last = (localStorage.getItem('ADMIN_TAB') || 'calendar');
      activateTab(last);
    } catch { activateTab('calendar'); }
    if (tabCalendarBtn) tabCalendarBtn.addEventListener('click', ()=>activateTab('calendar'));
    if (tabHotelsBtn) tabHotelsBtn.addEventListener('click', ()=>activateTab('hotels'));
    if (tabSettingsBtn) tabSettingsBtn.addEventListener('click', ()=>activateTab('settings'));
    if (tabDriversBtn) tabDriversBtn.addEventListener('click', ()=>activateTab('drivers'));

    // Advanced panel toggle
    try {
      const open = localStorage.getItem('ADMIN_ADV_OPEN') === '1';
      setAdvancedOpen(open);
    } catch { setAdvancedOpen(false); }
    if (advToggleBtn) advToggleBtn.addEventListener('click', ()=>{
      const isOpen = advToggleBtn.getAttribute('aria-expanded') === 'true';
      setAdvancedOpen(!isOpen);
    });

    // Load settings
    await loadSettings();

    // Date range: restore last used or default to today
    const lastFrom = localStorage.getItem('ADMIN_FROM');
    const lastTo = localStorage.getItem('ADMIN_TO');
    const today = isoDate(new Date());
    fromEl.value = lastFrom || today;
    toEl.value = lastTo || today;

    // Apply UI settings to controls
    if (startHourEl) startHourEl.value = String(ui.hStart).padStart(2,'0');
    if (endHourEl) endHourEl.value = String(ui.hEnd).padStart(2,'0');
    if (slotHeightEl) slotHeightEl.value = String(ui.hourPx);
    if (statusFilterEl) statusFilterEl.value = ui.status;
    if (driverFilterEl) driverFilterEl.value = ui.driver;
    if (unassignedOnlyEl) unassignedOnlyEl.checked = !!ui.unassignedOnly;

    // Force a one-time migration to 24h view by default
    try {
      const applied = localStorage.getItem('ADMIN_24H_DEFAULT_APPLIED') === '1';
      if (!applied) {
        ui.hStart = 0; ui.hEnd = 24;
        if (startHourEl) startHourEl.value = '00';
        if (endHourEl) endHourEl.value = '24';
        localStorage.setItem('ADMIN_H_START', '0');
        localStorage.setItem('ADMIN_H_END', '24');
        localStorage.setItem('ADMIN_24H_DEFAULT_APPLIED', '1');
      }
    } catch {}

    quickEl.addEventListener('change', onQuickRange);
    fromEl.addEventListener('change', () => { localStorage.setItem('ADMIN_FROM', fromEl.value); refresh(); });
    toEl.addEventListener('change', () => { localStorage.setItem('ADMIN_TO', toEl.value); refresh(); });

    if (statusFilterEl) statusFilterEl.addEventListener('change', () => { ui.status = statusFilterEl.value; localStorage.setItem('ADMIN_STATUS_FILTER', ui.status); renderCalendar(fromEl.value, toEl.value, bookings); });
    if (driverFilterEl) driverFilterEl.addEventListener('change', () => { ui.driver = driverFilterEl.value; localStorage.setItem('ADMIN_DRIVER_FILTER', ui.driver); renderCalendar(fromEl.value, toEl.value, bookings); });
    if (unassignedOnlyEl) unassignedOnlyEl.addEventListener('change', () => { ui.unassignedOnly = unassignedOnlyEl.checked; localStorage.setItem('ADMIN_UNASSIGNED_ONLY', ui.unassignedOnly ? '1' : '0'); renderCalendar(fromEl.value, toEl.value, bookings); });
    if (startHourEl) startHourEl.addEventListener('change', () => { ui.hStart = parseInt(startHourEl.value,10); localStorage.setItem('ADMIN_H_START', String(ui.hStart)); renderCalendar(fromEl.value, toEl.value, bookings); });
    if (endHourEl) endHourEl.addEventListener('change', () => { ui.hEnd = parseInt(endHourEl.value,10); localStorage.setItem('ADMIN_H_END', String(ui.hEnd)); renderCalendar(fromEl.value, toEl.value, bookings); });
    if (slotHeightEl) slotHeightEl.addEventListener('change', () => { ui.hourPx = parseInt(slotHeightEl.value,10); localStorage.setItem('ADMIN_SLOT_HEIGHT', String(ui.hourPx)); renderCalendar(fromEl.value, toEl.value, bookings); });
    if (refreshBtn) refreshBtn.addEventListener('click', refresh);
    if (exportBtn) exportBtn.addEventListener('click', exportCSV);
    if (saveSettingsBtn) saveSettingsBtn.addEventListener('click', saveSettings);

    saveTokenBtn.addEventListener('click', () => {
      ADMIN_TOKEN = tokenEl.value.trim();
      if (!ADMIN_TOKEN) { alert('Enter a token'); return; }
      localStorage.setItem('ADMIN_TOKEN', ADMIN_TOKEN);
      refresh();
    });

    await loadDrivers();
    populateDriverFilter();
    await loadHotels();
    await refresh();
  }

  function currentWeekRange() {
    const now = new Date();
    const day = (now.getDay() + 6) % 7; // Mon=0
    const mon = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    mon.setUTCDate(mon.getUTCDate() - day);
    const sun = new Date(mon);
    sun.setUTCDate(sun.getUTCDate() + 6);
    return { start: isoDate(mon), end: isoDate(sun) };
  }

  function isoDate(d){ return new Date(d).toISOString().slice(0,10); }
  function parseISODate(str){ return new Date(str+'T00:00:00Z'); }

  async function loadDrivers() {
    try {
      const res = await fetch('/api/admin/drivers?activeOnly=true', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) throw new Error('Drivers fetch failed');
      const data = await res.json();
      drivers = data.drivers || [];
    } catch (e) {
      console.warn(e);
      drivers = [];
    }
  }

  // Drivers admin (full list)
  async function loadDriversAdmin(){
    if (!driversListEl) return;
    driversListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">Loading drivers…</div>';
    try{
      const res = await fetch('/api/admin/drivers?activeOnly=false', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) throw new Error('Failed to load drivers');
      const data = await res.json();
      const list = data.drivers || [];
      renderDriversList(list);
      // also refresh in-memory active drivers list for filters
      await loadDrivers();
      populateDriverFilter();
    }catch(e){
      driversListEl.innerHTML = '<div style="color:var(--danger)">Failed to load drivers</div>';
    }
    if (addDriverBtn) {
      addDriverBtn.onclick = async ()=>{
        try{
          const name = (newDriverNameEl?.value||'').trim();
          const phone = (newDriverPhoneEl?.value||'').trim();
          const carPlate = (newDriverPlateEl?.value||'').trim();
          const car = (newDriverCarEl?.value||'').trim();
          if (!name) { driversMsgEl.textContent = 'Enter a name.'; return; }
          addDriverBtn.disabled = true;
          driversMsgEl.textContent = '';
          const res = await fetch('/api/admin/drivers', {
            method: 'POST',
            headers: adminHeaders(),
            body: JSON.stringify({ name, phone: phone||undefined, carPlate: carPlate||undefined, car: car||undefined })
          });
          const data = await res.json().catch(()=>({}));
          if (!res.ok || !data.ok) throw new Error(data.error || 'Create failed');
          newDriverNameEl.value = newDriverPhoneEl.value = newDriverPlateEl.value = newDriverCarEl.value = '';
          driversMsgEl.textContent = 'Driver created ✓';
          showToast('Driver created', 'success');
          await loadDriversAdmin();
        }catch(e){
          driversMsgEl.textContent = e.message || 'Create failed';
          showToast(e.message || 'Create failed', 'error');
        }finally{
          addDriverBtn.disabled = false;
        }
      };
    }
  }

  function renderDriversList(list){
    if (!list || list.length === 0){
      driversListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">No drivers yet.</div>';
      return;
    }
    const rows = list.map(d => {
      const id = d.id;
      return `<div class="card" style="padding:10px; margin:8px 0; display:grid; grid-template-columns: 1.2fr 1fr 1fr 1fr auto; gap:8px; align-items:end">
        <div>
          <label>Name<input data-k="name" data-id="${id}" value="${escapeHtml(d.name||'')}" /></label>
        </div>
        <div>
          <label>Phone<input data-k="phone" data-id="${id}" value="${escapeHtml(d.phone||'')}" /></label>
        </div>
        <div>
          <label>Car plate<input data-k="carPlate" data-id="${id}" value="${escapeHtml(d.carPlate||'')}" /></label>
        </div>
        <div>
          <label>Car<input data-k="car" data-id="${id}" value="${escapeHtml(d.car||'')}" /></label>
        </div>
        <div>
          <label>Active<select data-k="active" data-id="${id}"><option value="1" ${d.active? 'selected':''}>Active</option><option value="0" ${!d.active? 'selected':''}>Inactive</option></select></label>
        </div>
        <div style="grid-column:1 / -1; display:flex; gap:8px; align-items:center; flex-wrap:wrap">
          <button data-action="save" data-id="${id}">Save</button>
          <span class="status" id="driverStatus-${id}"></span>
        </div>
      </div>`;
    }).join('');
    driversListEl.innerHTML = rows;

    driversListEl.querySelectorAll('button[data-action="save"]').forEach(btn => {
      btn.addEventListener('click', async ()=>{
        const id = btn.getAttribute('data-id');
        await saveDriverRow(id, btn);
      });
    });
  }

  async function saveDriverRow(id, btn){
    try{
      if (btn) btn.disabled = true;
      const getVal = (k) => {
        const el = driversListEl.querySelector(`[data-k="${k}"][data-id="${id}"]`);
        if (!el) return undefined;
        if (k === 'active') return Number(el.value);
        return el.value.trim();
      };
      const body = {
        name: getVal('name'),
        phone: getVal('phone'),
        carPlate: getVal('carPlate'),
        car: getVal('car'),
        active: getVal('active'),
      };
      const res = await fetch(`/api/admin/drivers/${id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      showToast('Driver saved', 'success');
      await loadDriversAdmin();
      await loadDrivers();
      populateDriverFilter();
    }catch(e){
      showToast(e.message || 'Save failed', 'error');
    }finally{
      if (btn) btn.disabled = false;
    }
  }

  async function refresh(){
    try{
      calEl.innerHTML = `<div style="padding:16px; color:var(--muted)">Loading…</div>`;
      await loadDrivers();
      const from = fromEl.value;
      const to = toEl.value || from;
      const res = await fetch(`/api/admin/bookings?from=${from}&to=${to}`, { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to load bookings');
      }
      const data = await res.json();
      bookings = data.bookings || [];
      renderCalendar(from, to, bookings);
    }catch(e){
      console.error(e);
      calEl.innerHTML = `<div style="padding:12px;color:var(--danger)">Failed to load. Check ADMIN_TOKEN.</div>`;
      showToast(e.message || 'Failed to load', 'error');
    }
  }

  function onQuickRange(){
    const v = quickEl.value;
    const today = new Date();
    if (v === 'today'){
      const d = isoDate(today);
      fromEl.value = d; toEl.value = d;
    } else if (v === 'tomorrow'){
      const t = new Date(today); t.setDate(t.getDate()+1);
      const d = isoDate(t);
      fromEl.value = d; toEl.value = d;
    } else {
      const { start, end } = currentWeekRange();
      fromEl.value = start; toEl.value = end;
    }
    refresh();
  }

  function adminHeaders(){
    return {
      'Content-Type': 'application/json',
      'X-Admin-Token': ADMIN_TOKEN || ''
    };
  }

  function redirectToLogin(){
    try { localStorage.removeItem('ADMIN_TOKEN'); } catch {}
    window.location.href = '/admin-login.html';
  }

  // Settings API helpers (admin)
  async function loadSettings(){
    try{
      if (!defaultPriceLabelEl) return;
      const res = await fetch('/api/admin/settings', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      const data = await res.json().catch(()=>({}));
      const price = data?.settings?.priceLabel || '';
      defaultPriceLabelEl.value = price;
    }catch(e){
      console.warn('Failed to load settings', e);
      if (settingsMsgEl) settingsMsgEl.textContent = 'Failed to load settings';
    }
  }

  async function saveSettings(){
    try{
      if (!defaultPriceLabelEl) return;
      if (settingsMsgEl) settingsMsgEl.textContent = '';
      const priceLabel = defaultPriceLabelEl.value.trim();
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ priceLabel })
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      showToast('Settings saved', 'success');
    }catch(e){
      showToast(e.message || 'Failed to save settings', 'error');
      if (settingsMsgEl) settingsMsgEl.textContent = e.message || 'Failed to save settings';
    }
  }

  function renderCalendar(from, to, items){
    // Filter items according to UI filters
    let filtered = items.slice();
    if (ui.status !== 'all') filtered = filtered.filter(b => b.status === ui.status);
    if (ui.unassignedOnly) filtered = filtered.filter(b => !b.driverId);
    if (ui.driver && ui.driver !== 'all' && ui.driver !== 'unassigned') {
      const drvId = Number(ui.driver);
      filtered = filtered.filter(b => b.driverId === drvId);
    } else if (ui.driver === 'unassigned') {
      filtered = filtered.filter(b => !b.driverId);
    }

    // Determine days between from..to inclusive
    const start = parseISODate(from);
    const end = parseISODate(to);
    const days = [];
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate()+1)){
      days.push(new Date(d));
    }
    // time range (business hours) from UI
    const H_START = ui.hStart, H_END = ui.hEnd;
    const hours = Math.max(0, H_END - H_START);
    const hourPx = ui.hourPx; // matches CSS .time-slot height
    const totalHeight = Math.max(1, hours) * hourPx;

    // Header
    const header = [`<div class="cal-header">`];
    header.push(`<div class="time-col">Time</div>`);
    for (const d of days){
      header.push(`<div>${d.toISOString().slice(0,10)}<br>${weekday(d)}</div>`);
    }
    header.push(`</div>`);

    // Time column
    const timeCol = [`<div class="time-col">`];
    for (let h=H_START; h<H_END; h++){
      const label = `${String(h).padStart(2,'0')}:00`;
      timeCol.push(`<div class="time-slot" style="height:${hourPx}px">${label}</div>`);
    }
    timeCol.push(`</div>`);

    // Day columns
    const dayCols = days.map(() => `<div class="day-col" style="height:${totalHeight}px"></div>`);

    calEl.innerHTML = header.join('') + `<div class="cal-grid">${timeCol.join('')}${dayCols.join('')}</div>`;

    // Place bookings with side-by-side layout for overlapping slots
    const dayColsEls = Array.from(calEl.querySelectorAll('.day-col'));
    // Precompute group counts per day+time
    const groupCounts = new Map(); // key -> total count
    const groupIndex = new Map();  // key -> next index
    for (const bk of filtered) {
      const key = `${bk.date}|${bk.time}`;
      groupCounts.set(key, (groupCounts.get(key) || 0) + 1);
    }
    let placed = 0;
    for (const bk of filtered){
      const dayIdx = dayIndex(days, bk.date);
      if (dayIdx === -1) continue;
      const col = dayColsEls[dayIdx];
      const pos = computePos(bk.time);
      if (!pos) continue; // out of range
      const { top, height } = pos;
      const el = document.createElement('div');
      el.className = `booking ${bk.status}`;
      el.style.top = `${top}px`;
      el.style.height = `${height}px`;
      el.title = `${bk.time} ${bk.pickup} → ${bk.dropoff}`;
      // Compute side-by-side position
      const key = `${bk.date}|${bk.time}`;
      const total = groupCounts.get(key) || 1;
      const idx = groupIndex.get(key) || 0;
      groupIndex.set(key, idx + 1);
      const widthPct = 100 / total;
      el.style.right = 'auto';
      el.style.left = `calc(${(idx * widthPct).toFixed(4)}% + 6px)`;
      el.style.width = `calc(${widthPct.toFixed(4)}% - 12px)`;

      const pickupMark = `📍 ${escapeHtml(bk.pickup)}`;
      const code = bk.reservationNumber || bk.orderId;
      const resBadge = code ? `<div style="position:absolute; top:6px; right:6px; font-size:11px; background:#0b0e14; border:1px solid var(--border); padding:2px 6px; border-radius:6px; color:var(--muted)">${escapeHtml(code)}</div>` : '';
      const driverLine = bk.driverName ? `Driver: ${escapeHtml(bk.driverName)}${bk.driverPhone?` · ${escapeHtml(bk.driverPhone)}`:''}` : 'Unassigned';
      el.innerHTML = `${resBadge}<div class="time">${escapeHtml(bk.time)}</div>
        <div class="route">${pickupMark} → ${escapeHtml(bk.dropoff || '')}</div>
        <div class="driver">${driverLine}</div>`;
      el.addEventListener('click', () => openModal(bk));
      col.appendChild(el);
      placed++;
    }

    if (placed === 0) {
      calEl.innerHTML += `<div style="grid-column:1 / -1; padding:16px; color:var(--muted)">No bookings match the current filters.</div>`;
    }
  }

  function weekday(d){
    return ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][(d.getUTCDay()+6)%7];
  }

  function dayIndex(days, dateStr){
    return days.findIndex(d => d.toISOString().slice(0,10) === dateStr);
  }

  function computePos(hhmm){
    const [h, m] = hhmm.split(':').map(Number);
    const H_START = ui.hStart, H_END = ui.hEnd;
    const hourPx = ui.hourPx;
    if (h < H_START || h >= H_END) return null;
    const startOffsetH = Math.max(0, h - H_START) + (m/60);
    const top = startOffsetH * hourPx;
    const height = Math.max(32, (slotMinutes/60) * hourPx - 4);
    return { top, height };
  }

  function escapeHtml(s){
    return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  }

  function showToast(message, type='info'){
    if (!toastsEl) return alert(message);
    const el = document.createElement('div');
    el.className = 'toast';
    el.style.borderColor = type==='error' ? 'var(--danger)' : (type==='success' ? '#174e36' : 'var(--border)');
    el.style.background = type==='error' ? '#1a0f11' : (type==='success' ? '#0f2119' : '#0b0e14');
    el.textContent = message;
    toastsEl.appendChild(el);
    setTimeout(()=>{ el.remove(); }, 3500);
  }

  function getFilteredBookings(){
    // Apply same logic as renderCalendar filtering
    let filtered = bookings.slice();
    if (ui.status !== 'all') filtered = filtered.filter(b => b.status === ui.status);
    if (ui.unassignedOnly) filtered = filtered.filter(b => !b.driverId);
    if (ui.driver && ui.driver !== 'all' && ui.driver !== 'unassigned') {
      const drvId = Number(ui.driver);
      filtered = filtered.filter(b => b.driverId === drvId);
    } else if (ui.driver === 'unassigned') {
      filtered = filtered.filter(b => !b.driverId);
    }
    return filtered;
  }

  function exportCSV(){
    const rows = getFilteredBookings();
    if (!rows.length) { showToast('Nothing to export for current filters', 'info'); return; }
    const headers = ['id','orderId','date','time','status','pickup','dropoff','name','phone','driverId','driverName','reservationNumber'];
    const lines = [headers.join(',')];
    for (const b of rows){
      const vals = headers.map(h => {
        const v = b[h] == null ? '' : String(b[h]);
        return '"' + v.replace(/"/g, '""') + '"';
      });
      lines.push(vals.join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const from = fromEl.value, to = toEl.value || from;
    a.download = `bookings_${from}_to_${to}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function populateDriverFilter(){
    if (!driverFilterEl) return;
    const current = ui.driver;
    driverFilterEl.innerHTML = '<option value="all">Any driver</option><option value="unassigned">Unassigned</option>' +
      drivers.map(d => `<option value="${d.id}">${escapeHtml(d.name)}${d.phone?` (${escapeHtml(d.phone)})`:''}</option>`).join('');
    driverFilterEl.value = current;
  }

  async function loadHotels(){
    if (!hotelsListEl) return;
    hotelsListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">Loading hotels…</div>';
    try{
      const res = await fetch('/api/admin/hotels', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      const data = await res.json();
      const hotels = data.hotels || [];
      renderHotelsList(hotels);
    }catch(e){
      hotelsListEl.innerHTML = '<div style="color:var(--danger)">Failed to load hotels</div>';
    }
  }

  function renderHotelsList(hotels){
    if (!hotels.length){
      hotelsListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">No hotels yet.</div>';
      return;
    }
    const rows = hotels.map(h => {
      const id = h.id;
      return `<div class="card" style="padding:10px; margin:8px 0; display:grid; grid-template-columns: 1.2fr 1fr 1fr auto; gap:8px; align-items:end">
        <div>
          <label>Slug<input data-k="slug" data-id="${id}" value="${escapeHtml(h.slug)}" /></label>
        </div>
        <div>
          <label>Name<input data-k="displayName" data-id="${id}" value="${escapeHtml(h.displayName||'')}" /></label>
        </div>
        <div>
          <label>Price<label><input data-k="priceLabel" data-id="${id}" value="${escapeHtml(h.priceLabel||'')}" /></label></label>
        </div>
        <div>
          <label>Active<select data-k="active" data-id="${id}"><option value="1" ${h.active? 'selected':''}>Active</option><option value="0" ${!h.active? 'selected':''}>Inactive</option></select></label>
        </div>
        <div style="grid-column:1 / -1; display:flex; gap:8px; align-items:center; flex-wrap:wrap">
          <input type="file" accept="image/*" data-k="banner" data-id="${id}" />
          <button data-action="upload" data-id="${id}">Upload banner</button>
          <button data-action="save" data-id="${id}">Save</button>
          <button class="btn btn-ghost" data-action="delete" data-id="${id}">Delete</button>
          ${h.bannerUrl ? `<a href="${h.bannerUrl}" target="_blank">View current banner</a>` : ''}
          <a href="/hotels/${h.slug}" target="_blank" rel="noopener">Open public page</a>
          <span class="status" id="hotelStatus-${id}"></span>
        </div>
      </div>`;
    }).join('');
    hotelsListEl.innerHTML = rows;

    hotelsListEl.querySelectorAll('button[data-action="save"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await saveHotelRow(id, btn);
      });
    });
    hotelsListEl.querySelectorAll('button[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        if (!confirm('Delete this hotel?')) return;
        await deleteHotelRow(id, btn);
      });
    });
    hotelsListEl.querySelectorAll('button[data-action="upload"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await uploadBanner(id, btn);
      });
    });
  }

  async function saveHotelRow(id, btn){
    try{
      btn.disabled = true;
      const getVal = (k) => {
        const el = hotelsListEl.querySelector(`[data-k="${k}"][data-id="${id}"]`);
        if (!el) return undefined;
        if (k === 'active') return Number(el.value);
        return el.value.trim();
      };
      const body = {
        slug: getVal('slug'),
        displayName: getVal('displayName'),
        priceLabel: getVal('priceLabel'),
        active: getVal('active'),
      };
      const res = await fetch(`/api/admin/hotels/${id}`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save');
      showToast('Hotel saved', 'success');
      await loadHotels();
    }catch(e){
      showToast(e.message || 'Save failed', 'error');
    }finally{
      btn.disabled = false;
    }
  }

  async function deleteHotelRow(id, btn){
    try{
      btn.disabled = true;
      const res = await fetch(`/api/admin/hotels/${id}`, { method: 'DELETE', headers: adminHeaders() });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed');
      showToast('Hotel deleted', 'success');
      await loadHotels();
    }catch(e){
      showToast(e.message || 'Delete failed', 'error');
    }finally{
      btn.disabled = false;
    }
  }

  async function uploadBanner(id, btn){
    try{
      btn.disabled = true;
      const fileInput = hotelsListEl.querySelector(`input[type="file"][data-k="banner"][data-id="${id}"]`);
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) { showToast('Choose an image file first', 'info'); return; }
      const fd = new FormData();
      fd.append('banner', file);
      const res = await fetch(`/api/admin/hotels/${id}/banner`, { method: 'POST', headers: { 'X-Admin-Token': ADMIN_TOKEN || '' }, body: fd });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Upload failed');
      showToast('Banner uploaded', 'success');
      await loadHotels();
    }catch(e){
      showToast(e.message || 'Upload failed', 'error');
    }finally{
      btn.disabled = false;
    }
  }

  if (createHotelBtn) {
    createHotelBtn.addEventListener('click', async () => {
      try{
        createHotelBtn.disabled = true;
        hotelMsgEl.textContent = '';
        const slug = hotelSlugEl.value.trim();
        const displayName = hotelNameEl.value.trim();
        const priceLabel = hotelPriceEl.value.trim();
        const active = Number(hotelActiveEl.value) === 1 ? 1 : 0;
        if (!slug || !displayName) { hotelMsgEl.textContent = 'Enter slug and display name'; createHotelBtn.disabled = false; return; }
        const res = await fetch('/api/admin/hotels', {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify({ slug, displayName, priceLabel, active })
        });
        const data = await res.json().catch(()=>({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Create failed');
        hotelSlugEl.value = hotelNameEl.value = hotelPriceEl.value = '';
        hotelActiveEl.value = '1';
        hotelMsgEl.textContent = 'Created ✓';
        showToast('Hotel created', 'success');
        await loadHotels();
      }catch(e){
        hotelMsgEl.textContent = e.message || 'Create failed';
        showToast(e.message || 'Create failed', 'error');
      }finally{
        createHotelBtn.disabled = false;
      }
    });
  }

  function openModal(bk){
    selectedBooking = bk;
    bkWhen.textContent = `${bk.date} • ${bk.time} (${timezone})`;
    bkRoute.textContent = `Route: ${bk.pickup} → ${bk.dropoff}`;
    bkPassenger.textContent = `Passenger: ${bk.name} • ${bk.phone}`;
    bkNotes.textContent = bk.notes ? `Notes: ${bk.notes}` : 'No notes';

    // Reservation or Order code display
    {
      const code = bk.reservationNumber || bk.orderId || '';
      resNoEl.textContent = code;
      if (resWrap) resWrap.style.display = code ? '' : 'none';
    }

    if (copyResBtn) {
      copyResBtn.onclick = async () => {
        const code = resNoEl.textContent.trim();
        if (!code) return;
        try { await navigator.clipboard.writeText(code); } catch {}
      };
    }

    // Driver select
    driverSelect.innerHTML = `<option value="">Unassigned</option>` +
      drivers.map(d => `<option value="${d.id}">${d.name}${d.phone?` (${d.phone})`:''}</option>`).join('');
    driverSelect.value = bk.driverId || '';

    markCompletedBtn.disabled = bk.status === 'cancelled';
    saveAssignBtn.disabled = bk.status === 'cancelled';

    if (confirmBtn) {
      confirmBtn.disabled = bk.status === 'cancelled' || !!bk.reservationNumber;
      confirmBtn.onclick = async () => {
        try{
          confirmBtn.disabled = true;
          const res = await fetch(`/api/admin/bookings/${bk.id}/confirm`, {
            method: 'POST',
            headers: adminHeaders()
          });
          if (res.status === 401) { redirectToLogin(); return; }
          const data = await res.json().catch(()=>({}));
          if (!res.ok || !data.ok) throw new Error(data.error || 'Confirm failed');
          // Update UI
          resNoEl.textContent = data.reservationNumber || '';
          if (resWrap) resWrap.style.display = '';
          confirmBtn.disabled = true;
          showToast('Reservation number generated', 'success');
          await refresh();
        }catch(e){ showToast(e.message || 'Failed to confirm', 'error'); }
        finally { /* keep disabled if success to prevent repeat */ if (!resNoEl.textContent) confirmBtn.disabled = false; }
      };
    }

    saveAssignBtn.onclick = async () => {
      try{
        saveAssignBtn.disabled = true;
        markCompletedBtn.disabled = true;
        const driverId = driverSelect.value ? Number(driverSelect.value) : null;
        const res = await fetch(`/api/admin/bookings/${bk.id}/assign`, {
          method: 'PATCH',
          headers: adminHeaders(),
          body: JSON.stringify({ driverId })
        });
        if (res.status === 401) { redirectToLogin(); return; }
        if (!res.ok) throw new Error('Assign failed');
        showToast('Assignment saved', 'success');
        await refresh();
        modal.close();
      }catch(e){ showToast(e.message || 'Failed to assign', 'error'); }
      finally { saveAssignBtn.disabled = false; markCompletedBtn.disabled = false; }
    };

    markCompletedBtn.onclick = async () => {
      try{
        saveAssignBtn.disabled = true;
        markCompletedBtn.disabled = true;
        const res = await fetch(`/api/admin/bookings/${bk.id}/status`, {
          method: 'PATCH',
          headers: adminHeaders(),
          body: JSON.stringify({ status: 'completed' })
        });
        if (res.status === 401) { redirectToLogin(); return; }
        if (!res.ok) throw new Error('Update failed');
        showToast('Marked as completed', 'success');
        await refresh();
        modal.close();
      }catch(e){ showToast(e.message || 'Failed to update', 'error'); }
      finally { saveAssignBtn.disabled = false; markCompletedBtn.disabled = false; }
    };

    if (cancelBookingBtn) {
      cancelBookingBtn.disabled = bk.status === 'cancelled';
      cancelBookingBtn.onclick = async () => {
        try{
          if (!confirm('Cancel this booking?')) return;
          cancelBookingBtn.disabled = true;
          saveAssignBtn.disabled = true;
          markCompletedBtn.disabled = true;
          const res = await fetch(`/api/admin/bookings/${bk.id}/status`, {
            method: 'PATCH',
            headers: adminHeaders(),
            body: JSON.stringify({ status: 'cancelled' })
          });
          if (res.status === 401) { redirectToLogin(); return; }
          if (!res.ok) throw new Error('Cancel failed');
          showToast('Booking cancelled', 'success');
          await refresh();
          modal.close();
        }catch(e){ showToast(e.message || 'Failed to cancel', 'error'); }
        finally { cancelBookingBtn.disabled = false; saveAssignBtn.disabled = false; markCompletedBtn.disabled = false; }
      };
    }

    modal.showModal();
  }
})();


// Settings API helpers
async function loadSettings(){
  try{
    if (!defaultPriceLabelEl) return;
    const res = await fetch('/api/admin/settings', { headers: adminHeaders() });
    if (res.status === 401) { redirectToLogin(); return; }
    const data = await res.json().catch(()=>({}));
    const price = data?.settings?.priceLabel || '';
    defaultPriceLabelEl.value = price;
  }catch(e){
    console.warn('Failed to load settings', e);
    if (settingsMsgEl) settingsMsgEl.textContent = 'Failed to load settings';
  }
}

async function saveSettings(){
  try{
    if (!defaultPriceLabelEl) return;
    if (settingsMsgEl) settingsMsgEl.textContent = '';
    const priceLabel = defaultPriceLabelEl.value.trim();
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: adminHeaders(),
      body: JSON.stringify({ priceLabel })
    });
    const data = await res.json().catch(()=>({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
    showToast('Settings saved', 'success');
  }catch(e){
    showToast(e.message || 'Failed to save settings', 'error');
    if (settingsMsgEl) settingsMsgEl.textContent = e.message || 'Failed to save settings';
  }
}
