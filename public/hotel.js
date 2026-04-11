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
    document.title = `${titleText} — Flex Taxi`;
    const heroH1 = document.getElementById('hotelHeroTitle');
    if (heroH1) heroH1.textContent = `Private transfers • ${titleText}`;
    const heroMedia = document.getElementById('hotelHeroMedia');
    if (heroMedia && bannerUrl){
      const safe = (window.CSS && CSS.escape) ? CSS.escape(bannerUrl) : bannerUrl;
      heroMedia.style.backgroundImage = `url(${safe})`;
    }
  }
  function setRideCards(hotelName, priceLabel, fallbackPriceLabel = ''){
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
    const TIA_PRICE = priceLabel || fallbackPriceLabel || undefined;
    function buildUrl(params){
      const qs = new URLSearchParams(params).toString();
      return `/booking.html?${qs}`;
    }
    if (card1) card1.href = buildUrl({ pickup: hotelName, dropoff: 'TIA Airport', source: sourceTag, ...(TIA_PRICE?{ priceLabel: TIA_PRICE }: {}) });
    if (card2) card2.href = buildUrl({ pickup: 'TIA Airport', dropoff: hotelName, source: sourceTag, ...(TIA_PRICE?{ priceLabel: TIA_PRICE }: {}) });
    if (card3) card3.href = buildUrl({ pickup: hotelName, source: sourceTag, custom: '1' });

    // Update visible price badges for first two cards - match index.html structure
    const card1Price = document.getElementById('card1Price');
    const card1PriceEur = document.getElementById('card1PriceEur');
    const card2Price = document.getElementById('card2Price');
    const card2PriceEur = document.getElementById('card2PriceEur');
    
    // Helper function to parse price
    function parsePrice(priceStr) {
      if (!priceStr) return { main: '', secondary: '' };
      if (priceStr.includes('/')) {
        const parts = priceStr.split('/').map(p => p.trim());
        return { main: parts[0] || '', secondary: parts[1] || '' };
      } else {
        return { main: priceStr, secondary: '' };
      }
    }
    
    if (TIA_PRICE) {
      const price = parsePrice(TIA_PRICE);
      if (card1Price) card1Price.textContent = price.main || '—';
      if (card1PriceEur) card1PriceEur.textContent = price.secondary ? ` / ${price.secondary}` : '';
      if (card2Price) card2Price.textContent = price.main || '—';
      if (card2PriceEur) card2PriceEur.textContent = price.secondary ? ` / ${price.secondary}` : '';
    } else if (fallbackPriceLabel) {
      const price = parsePrice(fallbackPriceLabel);
      if (card1Price) card1Price.textContent = price.main || '—';
      if (card1PriceEur) card1PriceEur.textContent = price.secondary ? ` / ${price.secondary}` : '';
      if (card2Price) card2Price.textContent = price.main || '—';
      if (card2PriceEur) card2PriceEur.textContent = price.secondary ? ` / ${price.secondary}` : '';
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
  const priceLabel = hotel?.priceLabel || '';

  setHero(displayName, bannerUrl);
  setRideCards(displayName, priceLabel, defaultPriceLabel);
})();
