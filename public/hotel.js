(async function(){
  const hotelId = (location.pathname.split('/').pop() || '').toLowerCase();

  function niceNameFromSlug(slug){
    if (/^x\d{1,2}$/.test(slug)) return `Hotel ${slug.toUpperCase()}`;
    // turn "plaza-tirana" into "Plaza Tirana"
    return slug ? slug.split('-').map(s => s.charAt(0).toUpperCase()+s.slice(1)).join(' ') : 'Your Hotel';
  }
  function escapeHtml(s){
    return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  }
  function setHero(titleText, bannerUrl){
    document.title = `${titleText} — Taxi Shuttle`;
    const heroH1 = document.querySelector('.hero-inner h1');
    if (heroH1) heroH1.textContent = `Private transfers • ${titleText}`;
    const heroMedia = document.querySelector('.hero-media');
    if (heroMedia && bannerUrl){
      const safe = (window.CSS && CSS.escape) ? CSS.escape(bannerUrl) : bannerUrl;
      heroMedia.style.backgroundImage = `url(${safe})`;
    }
  }
  function setRideCards(hotelName, priceLabel){
    const card1 = document.getElementById('card1');
    const card2 = document.getElementById('card2');
    const card3 = document.getElementById('card3');
    const card1Title = document.getElementById('card1Title');
    const card2Title = document.getElementById('card2Title');
    const card3Title = document.getElementById('card3Title');

    if (card1Title) card1Title.textContent = `${hotelName} → TIA Airport`;
    if (card2Title) card2Title.textContent = `TIA Airport → ${hotelName}`;
    if (card3Title) card3Title.textContent = `${hotelName} → Choose your destination`;

    const sourceTag = /^x\d{1,2}$/.test(hotelId) ? `hotel:${hotelId}` : (hotelId || 'hotel');
    const TIA_PRICE = priceLabel || undefined;
    function buildUrl(params){
      const qs = new URLSearchParams(params).toString();
      return `/booking.html?${qs}`;
    }
    if (card1) card1.href = buildUrl({ pickup: hotelName, dropoff: 'TIA Airport', source: sourceTag, ...(TIA_PRICE?{ priceLabel: TIA_PRICE }: {}) });
    if (card2) card2.href = buildUrl({ pickup: 'TIA Airport', dropoff: hotelName, source: sourceTag, ...(TIA_PRICE?{ priceLabel: TIA_PRICE }: {}) });
    if (card3) card3.href = buildUrl({ pickup: hotelName, source: sourceTag, custom: '1' });

    // Update visible price badges for first two cards
    const meta1 = card1 && card1.querySelector('.ride-meta');
    const meta2 = card2 && card2.querySelector('.ride-meta');
    if (TIA_PRICE){
      const html = `<span class="badge price">${escapeHtml(TIA_PRICE)}</span>`;
      if (meta1) meta1.innerHTML = html;
      if (meta2) meta2.innerHTML = html;
    }
  }

  // Load defaults first
  let defaultPriceLabel = '';
  try {
    const cfg = await fetch('/api/public-config').then(r=>r.json()).catch(()=>null);
    defaultPriceLabel = cfg && cfg.priceLabel ? cfg.priceLabel : '';
  } catch {}

  // Try to load hotel details from API
  let hotel = null;
  try {
    const res = await fetch(`/api/hotels/${encodeURIComponent(hotelId)}`);
    if (res.ok) {
      const data = await res.json().catch(()=>({}));
      if (data && data.ok && data.hotel) hotel = data.hotel;
    }
  } catch {}

  const displayName = hotel?.displayName || niceNameFromSlug(hotelId);
  const bannerUrl = hotel?.bannerUrl || (/^x\d{1,2}$/.test(hotelId) ? `/images/hotels/${hotelId}.jpg` : '/images/hotels/default.jpg');
  const priceLabel = hotel?.priceLabel || defaultPriceLabel || '';

  setHero(displayName, bannerUrl);
  setRideCards(displayName, priceLabel);
})();
