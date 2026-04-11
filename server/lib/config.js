import dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  TIMEZONE: process.env.TIMEZONE || 'Europe/Tirane',
  SLOT_MINUTES: parseInt(process.env.SLOT_MINUTES || '30', 10),
  BUSINESS_START: process.env.BUSINESS_START || '08:00', // 24h HH:mm
  BUSINESS_END: process.env.BUSINESS_END || '20:00',     // 24h HH:mm
  PRICE_LABEL: process.env.PRICE_LABEL || '€25 / ride',
  TELEGRAM: {
    BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '',
    CHAT_ID: process.env.TELEGRAM_CHAT_ID || '',
  },
  SUPERADMIN: {
    BOT_TOKEN: process.env.SUPERADMIN_BOT_TOKEN || '',
    CHAT_ID: process.env.SUPERADMIN_CHAT_ID || '',
    PASSWORD: process.env.SUPERADMIN_PASSWORD || '',
  },
};

export function ensureConfig() {
  const missing = [];
  // No external API credentials needed - using local database only
  if (missing.length) {
    console.warn('[CONFIG] Missing environment variables:', missing.join(', '));
  }
}
