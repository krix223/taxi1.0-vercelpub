# Environment Variables Setup Guide

## 🔐 Important: .env File Security

**Your `.env` file is already in `.gitignore`** - it will NOT be committed to Git. This is correct and secure! ✅

---

## 📋 Local Development Setup

### Step 1: Create .env file locally

```bash
# Copy the template
cp env-template.txt .env

# Edit with your values
nano .env
# or
code .env
```

### Step 2: Fill in your values

Edit `.env` and replace all placeholder values with your actual:
- Passwords
- Telegram bot tokens
- Chat IDs
- Google Calendar credentials (if using)

**Important:** Never commit `.env` to Git!

---

## 🚀 Deployment Platform Setup

When you deploy to Railway, Render, Fly.io, etc., you **DO NOT** create a `.env` file.

Instead, you set environment variables in the platform's dashboard:

### Railway
1. Go to your project
2. Click "Variables" tab
3. Add each variable one by one
4. Or use Railway CLI: `railway variables set ADMIN_PASS=your_password`

### Render
1. Go to your service
2. Click "Environment" tab
3. Add variables

### Fly.io
```bash
fly secrets set ADMIN_PASS=your_password
fly secrets set TELEGRAM_BOT_TOKEN=your_token
# ... etc
```

### DigitalOcean App Platform
1. Go to your app
2. Settings → Environment Variables
3. Add variables

---

## ✅ What to Push to Git

**Push these files:**
- ✅ `env-template.txt` (template with no secrets)
- ✅ All code files
- ✅ `package.json`
- ✅ `README.md`
- ✅ Configuration files

**DO NOT push:**
- ❌ `.env` (already in .gitignore)
- ❌ `data/app.db` (already in .gitignore)
- ❌ `node_modules/` (already in .gitignore)

---

## 🔍 Quick Checklist

Before pushing to Git:

```bash
# Check what will be committed
git status

# Make sure .env is NOT listed
# If it is, it means .gitignore isn't working
```

If `.env` shows up in `git status`, check your `.gitignore` file.

---

## 📝 Required Variables for Deployment

Minimum required for the app to work:

```bash
ADMIN_PASS=your_password          # REQUIRED - login disabled if empty
TELEGRAM_BOT_TOKEN=your_token    # Required for notifications
TELEGRAM_CHAT_ID=your_chat_id    # Required for notifications
```

Optional but recommended:

```bash
SUPERADMIN_BOT_TOKEN=your_token
SUPERADMIN_CHAT_ID=your_chat_id
ALLOWED_ORIGINS=https://yourdomain.com
```

---

## 🎯 Summary

1. **Local:** Create `.env` from `env-template.txt` ✅
2. **Git:** Push everything EXCEPT `.env` ✅
3. **Deployment:** Set variables in platform dashboard (NOT .env file) ✅

Your `.env` stays local and secure! 🔒

