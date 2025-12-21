# Vercel Deployment Setup Guide

## ⚠️ Important Limitations

**Vercel is a serverless platform with some limitations for this app:**

1. **Database Persistence:** SQLite database files won't persist between deployments. You'll need to use an external database (like Vercel Postgres, Supabase, or PlanetScale).

2. **Background Tasks:** The reminder checker (`setInterval`) won't work in serverless functions. You'll need to use Vercel Cron Jobs or an external service.

3. **File Uploads:** File uploads to `/tmp` are temporary and will be deleted after function execution.

4. **Execution Time:** Serverless functions have execution time limits (10s on free tier, 60s on Pro).

**Recommendation:** Railway or Render are better suited for this app due to persistent storage and background tasks.

---

## 🚀 Quick Setup (If You Still Want to Use Vercel)

### Step 1: Install Vercel CLI (Optional)

```bash
npm i -g vercel
```

### Step 2: Deploy

**Option A: Via Vercel Dashboard**
1. Go to [vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Vercel will auto-detect the configuration

**Option B: Via CLI**
```bash
vercel
```

### Step 3: Configure Environment Variables

In Vercel Dashboard → Your Project → Settings → Environment Variables, add:

**Required:**
```bash
NODE_ENV=production
PORT=3000

# Admin Authentication
ADMIN_USER=taxiadmin
ADMIN_PASS=your_secure_password_here

# CORS (use your Vercel URL)
ALLOWED_ORIGINS=https://your-app.vercel.app

# Telegram (Optional)
TELEGRAM_BOT_TOKEN=your_token
TELEGRAM_CHAT_ID=your_chat_id
SUPERADMIN_BOT_TOKEN=your_token
SUPERADMIN_CHAT_ID=your_chat_id
```

### Step 4: Database Migration

**You MUST migrate from SQLite to an external database:**

1. **Option 1: Vercel Postgres**
   - Add Vercel Postgres in your project
   - Update `server/lib/db.js` to use Postgres instead of SQLite

2. **Option 2: Supabase**
   - Create a Supabase project
   - Use Supabase Postgres
   - Update database connection

3. **Option 3: PlanetScale**
   - Create a PlanetScale database
   - Update connection string

### Step 5: Background Tasks (Reminder Checker)

Replace `setInterval` with Vercel Cron Jobs:

1. Create `vercel.json` cron configuration (see below)
2. Or use an external service like:
   - Vercel Cron Jobs
   - GitHub Actions (scheduled)
   - External cron service

---

## 📋 Vercel Configuration

The `vercel.json` file is already created with basic configuration.

### For Cron Jobs (Reminder Checker)

Add to `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/reminders",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

Then create `/api/cron/reminders.js`:

```javascript
export default async function handler(req, res) {
  // Your reminder checking logic here
  // Call the checkAndSendReminders function
  res.json({ ok: true });
}
```

---

## 🔧 Build Settings

Vercel will auto-detect:
- **Framework Preset:** Other
- **Build Command:** (none needed)
- **Output Directory:** (not applicable)
- **Install Command:** `npm install`

---

## ⚠️ Known Issues & Workarounds

### Issue: Database not persisting
**Fix:** Migrate to external database (Postgres, MySQL, etc.)

### Issue: Background tasks not running
**Fix:** Use Vercel Cron Jobs or external cron service

### Issue: File uploads disappearing
**Fix:** Upload to external storage (S3, Cloudinary, etc.)

### Issue: Function timeout
**Fix:** Optimize code or upgrade to Pro plan (60s limit)

---

## 🎯 Recommended Alternative: Railway

For this app, **Railway is recommended** because:
- ✅ Persistent file storage (SQLite works)
- ✅ Background tasks work
- ✅ No execution time limits
- ✅ Easier setup

See `RAILWAY_SETUP.md` for Railway deployment instructions.

---

## 📚 Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel Serverless Functions](https://vercel.com/docs/functions)
- [Vercel Cron Jobs](https://vercel.com/docs/cron-jobs)
- [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres)

