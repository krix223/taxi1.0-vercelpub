# Super Admin Recovery Guide

If you lose access to your Super Admin Telegram account, here are the ways to recover and change the Super Admin Chat ID.

## 🔑 Recovery Methods

### Method 1: Direct Database Access (Recommended)

The Super Admin Chat ID is stored in the database settings table. You can change it directly:

**Step 1:** Locate your database file
- Database location: `data/app.db` (relative to project root)
- Full path: `/Users/kristianduri/Taxi-0.1.2/data/app.db`

**Step 2:** Open the database using SQLite

**Option A: Using SQLite command line**
```bash
cd /Users/kristianduri/Taxi-0.1.2
sqlite3 data/app.db
```

**Option B: Using a SQLite GUI tool**
- DB Browser for SQLite (free, cross-platform)
- TablePlus (macOS)
- DBeaver (cross-platform)

**Step 3: Update the Super Admin Chat ID**

```sql
-- View current Super Admin Chat ID
SELECT key, value FROM settings WHERE key = 'superadmin_chat_id';

-- Update to your new Chat ID
UPDATE settings SET value = 'YOUR_NEW_CHAT_ID' WHERE key = 'superadmin_chat_id';

-- If the setting doesn't exist, insert it
INSERT INTO settings(key, value) VALUES('superadmin_chat_id', 'YOUR_NEW_CHAT_ID')
ON CONFLICT(key) DO UPDATE SET value = excluded.value;

-- Verify the change
SELECT key, value FROM settings WHERE key = 'superadmin_chat_id';
```

**Step 4:** Restart the server for changes to take effect

---

### Method 2: Environment Variable (Temporary Override)

You can temporarily override the database setting using an environment variable:

**Step 1:** Edit your `.env` file (in project root)

```bash
# Add or update this line
SUPERADMIN_CHAT_ID=YOUR_NEW_CHAT_ID
```

**Step 2:** Restart the server

**Note:** The environment variable takes precedence over the database setting. If you want to permanently use the database value, remove this line from `.env` after setting it in the database.

---

### Method 3: Using Admin Panel (If You Have Admin Access)

If you still have regular admin access (but lost Super Admin access):

1. Log in to the admin panel at `/0/1/admin`
2. Go to **Settings** tab
3. Scroll to **Super Admin Telegram Bot Settings**
4. Update the **Chat ID** field
5. Click **Save Super Admin Settings**

**Note:** This requires regular admin access. If you've lost all admin access, use Method 1 or 2.

---

## 📱 How to Get Your Telegram Chat ID

If you need to find your Telegram Chat ID:

### Method 1: Using @userinfobot
1. Open Telegram
2. Search for `@userinfobot`
3. Start a conversation with the bot
4. It will send you your Chat ID (a number like `123456789`)

### Method 2: Using Your Bot
1. Send a message to your Super Admin bot
2. Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
3. Look for `"chat":{"id":123456789}` in the response
4. The number is your Chat ID

### Method 3: Using @getidsbot
1. Search for `@getidsbot` on Telegram
2. Start a conversation
3. It will show your Chat ID

---

## 🔧 Quick Recovery Script

If you have command-line access, you can use this quick script:

**Create a recovery script: `recover-superadmin.sh`**

```bash
#!/bin/bash
# Super Admin Chat ID Recovery Script

DB_PATH="data/app.db"
NEW_CHAT_ID="$1"

if [ -z "$NEW_CHAT_ID" ]; then
  echo "Usage: ./recover-superadmin.sh YOUR_CHAT_ID"
  echo "Example: ./recover-superadmin.sh 123456789"
  exit 1
fi

if [ ! -f "$DB_PATH" ]; then
  echo "Error: Database file not found at $DB_PATH"
  exit 1
fi

echo "Updating Super Admin Chat ID to: $NEW_CHAT_ID"
sqlite3 "$DB_PATH" <<EOF
INSERT INTO settings(key, value) VALUES('superadmin_chat_id', '$NEW_CHAT_ID')
ON CONFLICT(key) DO UPDATE SET value = excluded.value;
SELECT 'Updated! Current value:' as status, value FROM settings WHERE key = 'superadmin_chat_id';
EOF

echo ""
echo "✅ Super Admin Chat ID updated successfully!"
echo "⚠️  Please restart the server for changes to take effect."
```

**Make it executable and run:**
```bash
chmod +x recover-superadmin.sh
./recover-superadmin.sh 123456789
```

---

## 🛡️ Prevention Tips

To avoid losing access in the future:

1. **Save your Chat ID** in a secure password manager
2. **Use environment variable** as backup: Set `SUPERADMIN_CHAT_ID` in `.env`
3. **Document your setup**: Keep a record of your Super Admin bot token and chat ID
4. **Test access regularly**: Periodically verify you can receive Super Admin messages

---

## 📋 Database Settings Reference

The Super Admin Chat ID is stored in the `settings` table:

| Key | Description | Location |
|-----|-------------|----------|
| `superadmin_chat_id` | Telegram Chat ID for Super Admin alerts | Database: `settings` table |

**Priority Order:**
1. Environment variable: `SUPERADMIN_CHAT_ID` (highest priority)
2. Database setting: `superadmin_chat_id` (fallback)
3. Config default: `CONFIG.SUPERADMIN.CHAT_ID` (lowest priority)

---

## ⚠️ Important Notes

- **Restart Required**: After changing the Chat ID, restart the server for changes to take effect
- **Bot Token**: The bot token (`SUPERADMIN_BOT_TOKEN`) is separate and stored in `.env` file
- **Both Required**: You need both the bot token AND chat ID for Super Admin to work
- **Database Backup**: Always backup your database before making changes: `cp data/app.db data/app.db.backup`

---

## 🆘 Emergency Recovery

If you've lost all access and need immediate recovery:

1. **Stop the server**
2. **Backup database**: `cp data/app.db data/app.db.backup`
3. **Edit database directly** using Method 1 above
4. **Restart server**
5. **Test** by triggering a failed login (5 attempts) to see if you receive the alert

---

## 📞 Need Help?

If you're still having issues:
1. Check that your bot token is correct in `.env`
2. Verify the chat ID is a number (no quotes, no spaces)
3. Ensure the bot has permission to send messages to that chat
4. Check server logs for any error messages

