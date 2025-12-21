/**
 * Security utilities for input validation, sanitization, and security checks
 */

const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * Sanitize string input - remove HTML, limit length, trim
 */
export function sanitizeString(input, maxLength = 200) {
  if (typeof input !== 'string') return '';
  
  // Remove HTML tags
  let sanitized = input.replace(/<[^>]*>/g, '');
  
  // Decode HTML entities
  sanitized = sanitized
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/');
  
  // Trim and limit length
  sanitized = sanitized.trim().substring(0, maxLength);
  
  return sanitized;
}

/**
 * Validate phone number (E.164 format)
 */
export function validatePhone(phone) {
  if (typeof phone !== 'string') return false;
  const e164 = /^\+[1-9]\d{6,14}$/;
  return e164.test(phone.trim());
}

/**
 * Validate date format (YYYY-MM-DD)
 */
export function validateDate(date) {
  if (typeof date !== 'string') return false;
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) return false;
  
  const d = new Date(date + 'T00:00:00Z');
  return d instanceof Date && !isNaN(d) && d.toISOString().startsWith(date);
}

/**
 * Validate time format (HH:MM)
 */
export function validateTime(time) {
  if (typeof time !== 'string') return false;
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return timeRegex.test(time);
}

/**
 * Escape HTML for output
 */
export function escapeHtml(text) {
  if (typeof text !== 'string') return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Validate Origin and Referer for CSRF protection
 */
export function validateOrigin(req, allowedOrigins) {
  const origin = req.get('origin');
  const referer = req.get('referer');
  
  // If no origin/referer, might be a direct API call (reject in production)
  if (!origin && !referer) {
    return NODE_ENV === 'production' ? false : true; // Allow in dev for testing
  }
  
  // Check origin first
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const originHost = originUrl.origin;
      if (allowedOrigins.includes(originHost)) {
        return true;
      }
    } catch (e) {
      return false;
    }
  }
  
  // Check referer as fallback
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      const refererHost = refererUrl.origin;
      if (allowedOrigins.includes(refererHost)) {
        return true;
      }
    } catch (e) {
      return false;
    }
  }
  
  return false;
}

/**
 * Calculate price server-side (never trust client input)
 * @param {string} pickup - Pickup location
 * @param {string} dropoff - Dropoff location
 * @param {string} defaultPriceLabel - Default price label from config
 * @param {string|null} hotelSlug - Optional hotel slug to get hotel-specific pricing
 * @param {Function} getHotelBySlug - Function to get hotel by slug
 * @returns {number} Calculated price
 */
export function calculatePrice(pickup, dropoff, defaultPriceLabel = '€25 / ride', hotelSlug = null, getHotelBySlug = null) {
  let priceLabel = defaultPriceLabel;
  
  // If hotel slug provided, try to get hotel-specific price
  if (hotelSlug && getHotelBySlug) {
    try {
      const hotel = getHotelBySlug(hotelSlug);
      if (hotel && hotel.priceLabel) {
        priceLabel = hotel.priceLabel;
      }
    } catch (e) {
      console.warn('[Price] Failed to get hotel price, using default:', e.message);
    }
  }
  
  // Extract base price from priceLabel (e.g., "€25 / ride" or "2000 ALL / 20 EUR")
  const priceMatch = priceLabel.match(/(\d+)/);
  const basePrice = priceMatch ? parseInt(priceMatch[1], 10) : 25;
  
  // For now, return base price
  // In future, could add distance-based pricing, airport surcharges, etc.
  return basePrice;
}

/**
 * Log security event
 */
export function logSecurityEvent(req, eventType, details = {}) {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const userAgent = req.get('user-agent') || 'unknown';
  const timestamp = new Date().toISOString();
  const route = req.path;
  
  const logEntry = {
    timestamp,
    eventType,
    ip,
    route,
    userAgent,
    ...details
  };
  
  // Log to console (in production, should go to logging service)
  console.log('[Security Event]', JSON.stringify(logEntry));
  
  // TODO: In production, send to logging service (e.g., Sentry, CloudWatch)
  return logEntry;
}

