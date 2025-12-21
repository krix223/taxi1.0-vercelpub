# Troubleshooting Guide

## 🔐 Admin Login Issues

### Issue: "Invalid credentials" or "Wrong password"

**Step 1: Check Environment Variables in Railway**
1. Go to your Railway service → **Variables** tab
2. Verify these are set correctly:
   - `ADMIN_USER=zyra`
   - `ADMIN_PASS=ADMIN!!@@`
3. Make sure there are NO extra spaces before or after the values

**Step 2: Check Debug Endpoint**
Visit: `https://flextaxi.up.railway.app/api/debug/env`

This will show:
- If `ADMIN_USER` and `ADMIN_PASS` are set
- The length of each value (to verify they're not empty)

**Step 3: Check Railway Logs**
1. Go to your service → **Logs** tab
2. Try logging in
3. Look for `[Login Attempt]` log entries
4. Check if username/password match

**Common Issues:**
- ❌ Extra spaces in Railway variables (e.g., `ADMIN_PASS= ADMIN!!@@ `)
- ❌ Special characters not escaped properly
- ❌ Variable not saved (Railway didn't redeploy)
- ❌ Wrong service (editing variables in wrong service)

**Fix:**
1. Remove and re-add the `ADMIN_PASS` variable in Railway
2. Make sure value is exactly: `ADMIN!!@@` (no spaces)
3. Wait for Railway to redeploy
4. Try logging in again

---

## 📱 Telegram Not Working

### Issue: Telegram notifications not sending

**Step 1: Check Environment Variables**
1. Go to Railway → **Variables** tab
2. Verify:
   - `TELEGRAM_BOT_TOKEN=7955956991:AAF5OT_iLy2ugBnheFVOQ-9PD3QyogO1JtM`
   - `TELEGRAM_CHAT_ID=6737398529`
   - `SUPERADMIN_BOT_TOKEN=8591620968:AAHN46YY-EflHNHOLamcmTDmowhaKHksxy4`
   - `SUPERADMIN_CHAT_ID=6737398529`

**Step 2: Check Debug Endpoint**
Visit: `https://flextaxi.up.railway.app/api/debug/env`

This will show if Telegram variables are set.

**Step 3: Check Railway Logs**
1. Go to **Logs** tab
2. Look for `[Telegram]` messages
3. Check for errors like:
   - `Bot token or chat ID not configured`
   - `Telegram API error`
   - `Failed to send message`

**Common Issues:**
- ❌ Bot token invalid or expired
- ❌ Chat ID incorrect (must be your Telegram user ID)
- ❌ Bot not started (send `/start` to your bot first)
- ❌ Bot blocked by user

**How to Verify Bot Token:**
1. Open Telegram
2. Search for `@BotFather`
3. Send `/mybots`
4. Select your bot
5. Check the token matches

**How to Get Chat ID:**
1. Start a chat with your bot
2. Send a message to your bot
3. Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
4. Look for `"chat":{"id":6737398529}` in the response

**Fix:**
1. Verify bot tokens are correct in Railway
2. Make sure you've sent `/start` to both bots
3. Check Railway logs for specific error messages
4. Test by creating a booking and checking if notification is sent

---

## 🔍 Debug Endpoints

### Check Environment Variables
```
GET https://flextaxi.up.railway.app/api/debug/env
```
Shows which environment variables are set (without exposing sensitive values).

### Check CORS Configuration
```
GET https://flextaxi.up.railway.app/api/debug/cors
```
Shows CORS configuration and if your origin is allowed.

---

## 📋 Quick Checklist

Before reporting issues, verify:

- [ ] All environment variables are set in Railway
- [ ] Railway deployment completed successfully
- [ ] No errors in Railway logs
- [ ] `ALLOWED_ORIGINS` includes your Railway URL
- [ ] `ADMIN_PASS` is set (not empty)
- [ ] Telegram bot tokens are valid
- [ ] You've sent `/start` to your Telegram bots
- [ ] Chat IDs are correct

---

## 🆘 Still Not Working?

1. **Check Railway Logs** - Most issues show up here
2. **Use Debug Endpoints** - See what the server sees
3. **Verify Variables** - Make sure they're set correctly
4. **Restart Service** - Sometimes fixes environment variable issues
5. **Clear Browser Cache** - Old cached data can cause issues

