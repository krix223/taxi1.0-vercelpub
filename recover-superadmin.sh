#!/bin/bash
# Super Admin Chat ID Recovery Script
# Usage: ./recover-superadmin.sh YOUR_CHAT_ID

DB_PATH="data/app.db"
NEW_CHAT_ID="$1"

if [ -z "$NEW_CHAT_ID" ]; then
  echo "❌ Error: Chat ID required"
  echo ""
  echo "Usage: ./recover-superadmin.sh YOUR_CHAT_ID"
  echo "Example: ./recover-superadmin.sh 123456789"
  echo ""
  echo "To find your Chat ID:"
  echo "  1. Message @userinfobot on Telegram"
  echo "  2. Or visit: https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates"
  exit 1
fi

# Check if database exists
if [ ! -f "$DB_PATH" ]; then
  echo "❌ Error: Database file not found at $DB_PATH"
  echo "   Current directory: $(pwd)"
  echo "   Looking for: $(pwd)/$DB_PATH"
  exit 1
fi

# Check if sqlite3 is available
if ! command -v sqlite3 &> /dev/null; then
  echo "❌ Error: sqlite3 command not found"
  echo "   Install SQLite: brew install sqlite3 (macOS) or apt-get install sqlite3 (Linux)"
  exit 1
fi

echo "🔧 Updating Super Admin Chat ID..."
echo "   New Chat ID: $NEW_CHAT_ID"
echo ""

# Update the database
sqlite3 "$DB_PATH" <<EOF
INSERT INTO settings(key, value) VALUES('superadmin_chat_id', '$NEW_CHAT_ID')
ON CONFLICT(key) DO UPDATE SET value = excluded.value;
SELECT '✅ Updated! Current value:' as status, value FROM settings WHERE key = 'superadmin_chat_id';
EOF

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Super Admin Chat ID updated successfully!"
  echo ""
  echo "⚠️  IMPORTANT: Restart the server for changes to take effect:"
  echo "   - If using PM2: pm2 restart taxi-service"
  echo "   - If running directly: Stop and restart the server"
  echo ""
  echo "📱 Test by triggering 5 failed login attempts to receive an alert."
else
  echo ""
  echo "❌ Failed to update Chat ID. Please check the error above."
  exit 1
fi



