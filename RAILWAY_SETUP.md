# Railway Deployment Setup Guide

## ✅ Step 1: Connect Repository (You've Done This!)

✅ Repository connected: `https://github.com/krix223/taxi1.0-vercelpub`

---

## 🔧 Step 2: Configure Environment Variables

**Important:** First, click on your service tile in the Railway project canvas to open the service view.

Then go to the **Variables** tab and add these:

### Required Variables (MUST SET):

```bash
NODE_ENV=production
PORT=3000

# Admin Authentication (REQUIRED - Login won't work without these!)
ADMIN_USER=taxiadmin
ADMIN_PASS=your_secure_password_here  # ⚠️ MUST SET - Cannot be empty!

# Telegram - Main Bot (for notifications & 2FA)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_telegram_chat_id

# Telegram - Super Admin Bot (for security alerts)
SUPERADMIN_BOT_TOKEN=your_superadmin_bot_token
SUPERADMIN_CHAT_ID=your_superadmin_chat_id
```

### ⚠️ CRITICAL: ALLOWED_ORIGINS (Required for Login!)

**This is REQUIRED!** Without this, you'll see CORS errors and login won't work.

After Railway gives you a URL, add it:

```bash
ALLOWED_ORIGINS=https://your-app-name.railway.app
```

**For your app, it should be:**
```bash
ALLOWED_ORIGINS=https://flextaxi.up.railway.app
```

**⚠️ IMPORTANT:**
- Get your Railway URL first (check your service → Settings → Domains)
- Add it to `ALLOWED_ORIGINS` in the Variables tab
- Railway will auto-redeploy after adding/updating this variable
- If you see "Blocked origin" or CORS errors in logs, this is the fix!

### Optional Variables (Have Defaults):

```bash
TIMEZONE=Europe/Tirane
SLOT_MINUTES=30
BUSINESS_START=00:00
BUSINESS_END=23:59
PRICE_LABEL=€25 / ride
ADMIN_SLUG=0/1/admin
```

### Google Calendar (If Using):

```bash
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_secret
GOOGLE_REFRESH_TOKEN=your_token
GOOGLE_CALENDAR_ID=primary
```

---

## 💾 Step 3: Set Up Database Persistence

**IMPORTANT:** Railway needs a volume to persist your database.

1. **Click on your service tile** in the Railway project canvas (this opens the service view)
2. Click the **"Volumes"** tab (you'll see it after clicking the service)
3. Click **"Add Volume"**
4. Set:
   - **Mount Path:** `/app/data`
   - **Size:** 1GB (minimum)
5. Click **"Add"**

**Note:** The database will be created automatically at `/app/data/app.db` on first run.

---

## 🚀 Step 4: Deploy Settings

Railway should auto-detect these, but verify they're correct:

**Build Command:**
```
npm install
```
This installs all dependencies (no build step needed - this is a pure Node.js app).

**Start Command:**
```
npm start
```
This runs the production server (from package.json).

**To verify:**
1. Click on your service tile in the Railway project canvas
2. Go to the **Settings** tab
3. Check the **Deploy** section:
   - ✅ Build command: `npm install`
   - ✅ Start command: `npm start`

**Note:** This app doesn't need a build step (no `npm run build`) - it's a pure Node.js application that runs directly.

---

## 🔄 How to Restart Your Service

There are several ways to restart your Railway service:

### Method 1: Restart Button (Easiest)
1. **Click on your service tile** in the Railway project canvas
2. Look for the **"Restart"** button (usually in the top right area or in the service header)
3. Click **"Restart"**
4. Wait a few seconds for the service to restart

### Method 2: Redeploy
1. **Click on your service tile**
2. Go to the **"Deployments"** tab
3. Find the latest deployment
4. Click the **three dots (⋯)** menu next to it
5. Select **"Redeploy"**

### Method 3: Trigger New Deployment
- Make a small change to any environment variable (add a space and remove it, then save)
- Railway will automatically redeploy, which restarts the service

### Method 4: Using Railway CLI (Advanced)
```bash
# If you have Railway CLI installed
railway restart
```

**Note:** Restarting usually takes 10-30 seconds. Check the **Logs** tab to see the restart progress.

---

## 🔍 Step 5: After Deployment

### 1. Get Your URL
- Railway will give you a URL like: `https://your-app.railway.app`
- Copy this URL

### 2. Update ALLOWED_ORIGINS
- Click on your service tile (if not already open)
- Go to the **Variables** tab
- Update `ALLOWED_ORIGINS`:
  ```
  ALLOWED_ORIGINS=https://your-app.railway.app
  ```
- Railway will auto-redeploy

### 3. Test Your Deployment

**Public Site:**
- Visit: `https://your-app.railway.app`
- Should see the homepage

**Admin Panel:**
- Visit: `https://your-app.railway.app/0/1/admin`
- Login with your `ADMIN_USER` and `ADMIN_PASS`

**Health Check:**
- Visit: `https://your-app.railway.app/api/health`
- Should return JSON with status

**Verify Admin Credentials:**
- Check Railway → Service → **Variables** tab
- Confirm `ADMIN_USER` is set (default: `taxiadmin`)
- Confirm `ADMIN_PASS` is set (REQUIRED - cannot be empty)
- If either is missing, add them and Railway will redeploy

---

## 🔍 Quick CORS Diagnostic

If you're getting CORS errors, follow these steps:

1. **Check Railway Logs:**
   - Go to your service → **Logs** tab
   - Look for the line: `[CORS] Blocked origin: https://...`
   - Copy the EXACT URL from that error message

2. **Check Your Variables:**
   - Go to your service → **Variables** tab
   - Find `ALLOWED_ORIGINS`
   - Compare it to the URL in the error log
   - They must match EXACTLY (including `https://`, no trailing slash)

3. **Common Issues:**
   - URL in error: `https://flextaxi.up.railway.app`
   - Your variable: `flextaxi.up.railway.app` ❌ (missing https://)
   - Your variable: `https://flextaxi.up.railway.app/` ❌ (has trailing slash)
   - Your variable: `https://flextaxi.up.railway.app` ✅ (correct!)

4. **After Fixing:**
   - Save the variable
   - Wait for Railway to redeploy (1-2 minutes)
   - Check logs again - errors should stop
   - Try login again

## ✅ CORS Verification Checklist

If you've set `ALLOWED_ORIGINS` but still getting errors, verify:

1. **NODE_ENV is set:**
   - Go to Variables tab
   - Make sure `NODE_ENV=production` is set
   - If missing, add it

2. **ALLOWED_ORIGINS format:**
   - ✅ Value: `https://flextaxi.up.railway.app` (no quotes, no spaces)
   - ❌ Wrong: `"https://flextaxi.up.railway.app"` (no quotes needed)
   - ❌ Wrong: `https://flextaxi.up.railway.app/` (no trailing slash)
   - ❌ Wrong: `ALLOWED_ORIGINS = https://...` (no spaces around =)

3. **Deployment completed:**
   - Go to **Deployments** tab
   - Make sure the latest deployment shows "Active" or "Success"
   - If it's still deploying, wait for it to finish
   - If it failed, check the error logs

4. **Service restarted:**
   - After updating variables, Railway should auto-redeploy
   - If not, manually restart the service (see restart section)
   - Wait 1-2 minutes after restart

5. **Check logs after restart:**
   - Go to **Logs** tab
   - Look for startup messages
   - Try accessing the site and check if CORS errors still appear
   - The blocked origin URL should match your `ALLOWED_ORIGINS` exactly

6. **Browser cache:**
   - Clear your browser cache
   - Try in an incognito/private window
   - Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

**Still not working? Use the Debug Endpoint:**

1. **Visit the debug endpoint:**
   - Open: `https://flextaxi.up.railway.app/api/debug/cors`
   - This will show you:
     - What `ALLOWED_ORIGINS` is set to
     - What origins are currently allowed
     - What origin your browser is sending
     - Whether your origin is allowed

2. **Check Railway startup logs:**
   - Go to your service → **Logs** tab
   - Look for the startup message: `[CORS] Configuration:`
   - This shows what the server loaded on startup
   - Compare this to what you set in Variables

3. **Common issues found:**
   - Variable has extra spaces or quotes
   - Variable name is misspelled
   - Deployment didn't pick up the change (restart service)
   - Multiple services (editing wrong one)

**If debug shows the origin doesn't match:**
- Copy the exact `currentOrigin` from the debug endpoint
- Set `ALLOWED_ORIGINS` to match that exact value
- Restart the service
- Try again

---

## ⚠️ Common Issues & Fixes

### Issue: Can't find service tabs (Variables, Volumes, Settings)
**Fix:** You need to **click on your service tile** first in the Railway project canvas. The tabs (Variables, Volumes, Settings, etc.) only appear after you click on the service. The service tile looks like a card/box in your project view.

### Issue: "Admin login disabled" or "Invalid credentials"

**⚠️ FIRST: Check for CORS errors!** If you see "Blocked origin" in Railway logs, fix CORS first (see CORS errors section above).

**Common causes and fixes:**

1. **CORS blocking requests (MOST COMMON):**
   - Check Railway logs for `[CORS] Blocked origin` errors
   - Add your Railway URL to `ALLOWED_ORIGINS` variable
   - See "CORS errors" section above for detailed fix

2. **ADMIN_PASS not set:**
   - Go to your service → **Variables** tab
   - Make sure `ADMIN_PASS` is set with a secure password
   - If missing, add it: `ADMIN_PASS=your_secure_password_here`
   - Railway will auto-redeploy after adding variables

2. **Wrong username:**
   - Default username is `taxiadmin`
   - Check your `ADMIN_USER` variable in Railway
   - If not set, it defaults to `taxiadmin`
   - Use the exact username from your `ADMIN_USER` variable

3. **Wrong password:**
   - Make sure you're using the exact password from `ADMIN_PASS` variable
   - Check for extra spaces or typos
   - Passwords are case-sensitive

4. **IP locked (too many failed attempts):**
   - If you see "Too many failed login attempts" or "IP locked"
   - Wait 10 minutes and try again
   - Or restart your Railway service to clear the lockout

5. **Check Railway logs:**
   - Go to your service → **Logs** tab
   - Look for error messages about admin login
   - Check if `ADMIN_PASS` is being loaded correctly

**Quick verification steps:**
- ✅ `ALLOWED_ORIGINS` includes your Railway URL (check logs for CORS errors first!)
- ✅ `ADMIN_PASS` is set in Railway Variables
- ✅ `ADMIN_USER` is set (or using default `taxiadmin`)
- ✅ Using correct credentials (case-sensitive)
- ✅ Not locked out (wait 10 min if locked)

### Issue: CORS errors or "Blocked origin" in logs
**This is the most common issue!** If you see:
- `[CORS] Blocked origin: https://flextaxi.up.railway.app`
- `Error: Not allowed by CORS`
- Login requests failing
- Browser console shows CORS errors

**Step-by-Step Fix:**

1. **Get your exact Railway URL:**
   - Go to your service → **Settings** tab
   - Look for **"Domains"** or **"Public URL"**
   - Copy the exact URL (should be like `https://flextaxi.up.railway.app`)

2. **Add/Update ALLOWED_ORIGINS:**
   - Go to your service → **Variables** tab
   - Look for `ALLOWED_ORIGINS` variable
   - If it exists, click to edit it
   - If it doesn't exist, click **"New Variable"**
   - Set the value to:
     ```
     https://flextaxi.up.railway.app
     ```
   - **Important:** 
     - ✅ Include `https://`
     - ✅ No trailing slash (no `/` at the end)
     - ✅ No spaces before or after
     - ✅ Match the exact URL from Railway

3. **Save and wait:**
   - Click **"Save"** or **"Add"**
   - Railway will automatically redeploy
   - Wait for deployment to complete (check **Deployments** tab)
   - This usually takes 1-2 minutes

4. **Verify it worked:**
   - Check the **Logs** tab
   - You should NOT see any more `[CORS] Blocked origin` errors
   - Try logging in again

**Common mistakes to avoid:**
- ❌ `ALLOWED_ORIGINS=flextaxi.up.railway.app` (missing https://)
- ❌ `ALLOWED_ORIGINS=https://flextaxi.up.railway.app/` (trailing slash)
- ❌ `ALLOWED_ORIGINS = https://flextaxi.up.railway.app` (spaces around =)
- ❌ Wrong URL (typo in domain name)

**If still not working:**
- Check Railway logs to see what origin is being blocked
- Make sure the URL in `ALLOWED_ORIGINS` matches EXACTLY what's in the error
- Try restarting your service after updating the variable
- Clear your browser cache and try again

**Multiple domains:**
If you have multiple domains, separate with commas (no spaces):
```
ALLOWED_ORIGINS=https://flextaxi.up.railway.app,https://your-custom-domain.com
```

### Issue: Database not persisting
**Fix:** Make sure you added a Volume with mount path `/app/data`

### Issue: Build fails
**Fix:** Check Railway logs for errors. Common issues:
- Missing environment variables
- Port conflicts (should use `PORT` env var)

### Issue: App crashes on start
**Fix:** Check logs in Railway dashboard. Common causes:
- Missing required env vars
- Database path issues (should auto-create)

---

## 📋 Quick Checklist

Before going live:

- [ ] All environment variables set in Railway
- [ ] **`ALLOWED_ORIGINS` includes your Railway URL** (check logs - CORS errors will block login!)
- [ ] `ADMIN_PASS` is set (required!)
- [ ] Volume added for database persistence (`/app/data`)
- [ ] Telegram bots configured
- [ ] Test admin login works
- [ ] Test booking flow works
- [ ] Check Railway logs for errors

---

## 🔗 Useful Links

- **Railway Dashboard:** https://railway.app/dashboard
- **Your Project:** Check your Railway dashboard
- **Documentation:** https://docs.railway.app

---

## 🎯 Next Steps After Deployment

1. **Test Everything:**
   - Create a test booking
   - Login to admin panel
   - Test 2FA (if configured)
   - Verify Telegram notifications

2. **Monitor:**
   - Check Railway logs regularly
   - Monitor for errors
   - Check database size

3. **Custom Domain (Optional):**
   - Railway → Settings → Domains
   - Add your custom domain
   - Update `ALLOWED_ORIGINS` to include custom domain

---

## 💡 Pro Tips

1. **Free Tier Note:** Railway free tier sleeps after inactivity. Consider upgrading to $5/month for always-on.

2. **Database Backups:** Railway volumes persist, but consider setting up manual backups:
   ```bash
   # Download database (if you have Railway CLI)
   railway run sqlite3 data/app.db ".backup backup.db"
   ```

3. **Logs:** Always check Railway logs if something isn't working. They're very helpful!

4. **Environment Variables:** Railway has a limit on variable size. If you hit issues, check variable sizes.

---

**Your app should be deploying now!** 🚀

Check the Railway dashboard for deployment status and logs.

