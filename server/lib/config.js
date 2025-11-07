import dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  CALENDAR_ID: process.env.CALENDAR_ID || '',
  TIMEZONE: process.env.TIMEZONE || 'Europe/Tirane',
  SLOT_MINUTES: parseInt(process.env.SLOT_MINUTES || '30', 10),
  BUSINESS_START: process.env.BUSINESS_START || '08:00', // 24h HH:mm
  BUSINESS_END: process.env.BUSINESS_END || '20:00',     // 24h HH:mm
  PRICE_LABEL: process.env.PRICE_LABEL || '€25 / ride',
  OAUTH: {
    CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
    CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
    REFRESH_TOKEN: process.env.GOOGLE_REFRESH_TOKEN || '',
  },
};

export function ensureConfig() {
  const missing = [];
  if (!CONFIG.CALENDAR_ID) missing.push('CALENDAR_ID');
  if (!CONFIG.OAUTH.CLIENT_ID) missing.push('GOOGLE_CLIENT_ID');
  if (!CONFIG.OAUTH.CLIENT_SECRET) missing.push('GOOGLE_CLIENT_SECRET');
  if (!CONFIG.OAUTH.REFRESH_TOKEN) missing.push('GOOGLE_REFRESH_TOKEN');
  if (missing.length) {
    console.warn('[CONFIG] Missing environment variables:', missing.join(', '));
  }
}
