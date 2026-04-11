import { CONFIG } from './config.js';
import { ensureDB, getSetting } from './db.js';

/**
 * Get Telegram credentials from database settings or environment variables
 * @returns {{botToken: string, chatId: string}}
 */
function getTelegramCredentials() {
  ensureDB();
  // Bot token is now only from env, chat ID can be from database or env
  const botToken = CONFIG.TELEGRAM.BOT_TOKEN;
  const chatId = getSetting('telegram_chat_id') || CONFIG.TELEGRAM.CHAT_ID || '';
  return { botToken, chatId };
}

/**
 * Send a message to Telegram
 * @param {string} text - Message text to send
 * @param {object} options - Additional options (reply_markup, etc.)
 * @returns {Promise<boolean>} - Success status
 */
async function sendMessage(text, options = {}) {
  const { botToken, chatId } = getTelegramCredentials();
  
  if (!botToken || !chatId) {
    console.warn('[Telegram] Bot token or chat ID not configured. Skipping notification.');
    console.warn('[Telegram Debug]', {
      botToken: botToken ? `Set (length: ${botToken.length})` : 'NOT SET',
      chatId: chatId || 'NOT SET',
      TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ? `Set (length: ${process.env.TELEGRAM_BOT_TOKEN.length})` : 'NOT SET',
      TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || 'NOT SET',
    });
    return null;
  }

  const telegramApiUrl = `https://api.telegram.org/bot${botToken}`;

  try {
    const payload = {
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML',
      ...options,
    };

    const response = await fetch(`${telegramApiUrl}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ description: response.statusText }));
      console.error('[Telegram] API Error:', {
        status: response.status,
        statusText: response.statusText,
        error: error.description || error,
        chatId: chatId,
        botTokenPrefix: botToken ? botToken.substring(0, 10) + '...' : 'none',
      });
      throw new Error(`Telegram API error: ${error.description || response.statusText}`);
    }

    const data = await response.json();
    return data.result?.message_id || null;
  } catch (error) {
    console.error('[Telegram] Failed to send message:', error.message || error);
    return null;
  }
}

/**
 * Delete a Telegram message
 * @param {number} messageId - The message ID to delete
 * @returns {Promise<boolean>} - Success status
 */
export async function deleteTelegramMessage(messageId) {
  const { botToken, chatId } = getTelegramCredentials();
  
  if (!botToken || !chatId || !messageId) {
    console.warn('[Telegram] Bot token, chat ID, or message ID not provided. Skipping message deletion.');
    return false;
  }

  const telegramApiUrl = `https://api.telegram.org/bot${botToken}`;

  try {
    const payload = {
      chat_id: chatId,
      message_id: messageId,
    };

    const response = await fetch(`${telegramApiUrl}/deleteMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Telegram API error: ${error.description || response.statusText}`);
    }

    return true;
  } catch (error) {
    console.warn('[Telegram] Failed to delete message:', error.message || error);
    return false;
  }
}

/**
 * Format booking details for Telegram notification
 */
function formatBookingMessage(booking, options = {}) {
  const { type = 'new_booking', orderId, reservationNumber } = options;
  
  let emoji = '🚕';
  let title = 'New Booking';
  
  if (type === 'confirmed') {
    emoji = '✅';
    title = 'Booking Confirmed';
  } else if (type === 'cancelled') {
    emoji = '❌';
    title = 'Booking Cancelled';
  } else if (type === 'status_changed') {
    emoji = '🔄';
    title = 'Booking Status Changed';
  } else if (type === 'driver_assigned') {
    emoji = '👤';
    title = 'Driver Assigned';
  }

  let message = `<b>${emoji} ${title}</b>\n\n`;
  
  if (orderId) {
    message += `<b>Order ID:</b> ${orderId}\n`;
  }
  
  if (reservationNumber) {
    message += `<b>Reservation:</b> ${reservationNumber}\n`;
  }
  
  message += `\n<b>Passenger:</b> ${booking.name || 'N/A'}\n`;
  message += `<b>Phone:</b> ${booking.phone || 'N/A'}\n`;
  message += `<b>Date:</b> ${booking.date || 'N/A'}\n`;
  message += `<b>Time:</b> ${booking.time || 'N/A'}\n`;
  message += `<b>Pickup:</b> ${booking.pickup || 'N/A'}\n`;
  message += `<b>Dropoff:</b> ${booking.dropoff || 'N/A'}\n`;
  
  if (booking.flightNumber) {
    message += `<b>Flight:</b> ${booking.flightNumber}\n`;
  }
  
  if (booking.notes) {
    message += `\n<b>Notes:</b> ${booking.notes}\n`;
  }
  
  if (booking.status) {
    message += `\n<b>Status:</b> ${booking.status}\n`;
  }
  
  if (booking.driverId && booking.driverName) {
    message += `\n<b>Driver:</b> ${booking.driverName}\n`;
  }
  
  message += `\n<b>Booking ID:</b> #${booking.id || 'N/A'}`;
  
  return message;
}


/**
 * Send notification for a new booking
 */
export async function sendTelegramNotification({ type, booking, orderId, eventId, reservationNumber, driverName }) {
  if (!booking) {
    console.warn('[Telegram] No booking data provided');
    return false;
  }

  const message = formatBookingMessage(booking, {
    type,
    orderId,
    reservationNumber,
    driverName,
  });

  return await sendMessage(message);
}

/**
 * Send a simple text message (for custom notifications)
 * @returns {Promise<number|null>} - Message ID if successful, null otherwise
 */
export async function sendTelegramText(text) {
  return await sendMessage(text);
}

/**
 * Export getTelegramCredentials for use in other modules
 */
export { getTelegramCredentials };

/**
 * Send a reminder notification for an upcoming booking (2 hours before)
 */
export async function sendReminderNotification({ booking, orderId, driverName }) {
  if (!booking) {
    console.warn('[Telegram] No booking data provided for reminder');
    return false;
  }

  const { botToken, chatId } = getTelegramCredentials();
  
  if (!botToken || !chatId) {
    console.warn('[Telegram] Bot token or chat ID not configured. Skipping reminder.');
    return false;
  }

  // Format reminder message
  let message = `<b>⏰ Reminder: Upcoming Booking in 2 Hours</b>\n\n`;
  
  if (orderId) {
    message += `<b>Order ID:</b> ${orderId}\n`;
  }
  
  if (booking.reservationNumber) {
    message += `<b>Reservation:</b> ${booking.reservationNumber}\n`;
  }
  
  message += `\n<b>Passenger:</b> ${booking.name || 'N/A'}\n`;
  message += `<b>Phone:</b> ${booking.phone || 'N/A'}\n`;
  message += `<b>Pickup Time:</b> ${booking.date || 'N/A'} at ${booking.time || 'N/A'}\n`;
  message += `<b>Pickup:</b> ${booking.pickup || 'N/A'}\n`;
  message += `<b>Dropoff:</b> ${booking.dropoff || 'N/A'}\n`;
  
  if (booking.flightNumber) {
    message += `<b>Flight:</b> ${booking.flightNumber}\n`;
  }
  
  if (booking.notes) {
    message += `\n<b>Notes:</b> ${booking.notes}\n`;
  }
  
  if (driverName) {
    message += `\n<b>Assigned Driver:</b> ${driverName}\n`;
  } else {
    message += `\n<b>⚠️ No driver assigned yet</b>\n`;
  }
  
  message += `\n<b>Booking ID:</b> #${booking.id || 'N/A'}`;

  return await sendMessage(message);
}

