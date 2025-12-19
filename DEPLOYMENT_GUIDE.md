# Deployment Guide for Testing

## 🚀 Quick Testing Deployment Options

### Option 1: Railway (Recommended for Testing) ⭐

**Best for:** Quick testing, free tier available, easy setup

**Steps:**
1. Go to [railway.app](https://railway.app)
2. Sign up with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Connect your repository
5. Add environment variables in Railway dashboard:
   ```
   NODE_ENV=production
   PORT=3000
   ADMIN_USER=taxiadmin
   ADMIN_PASS=your_password
   TELEGRAM_BOT_TOKEN=your_token
   TELEGRAM_CHAT_ID=your_chat_id
   SUPERADMIN_BOT_TOKEN=your_token
   SUPERADMIN_CHAT_ID=your_chat_id
   # ... all other env vars
   ```
6. Railway auto-deploys on push
7. Get your URL: `https://your-app.railway.app`

**Pros:**
- ✅ Free tier (500 hours/month)
- ✅ Auto HTTPS
- ✅ Easy environment variables
- ✅ Auto-deploys from GitHub
- ✅ Persistent storage for database

**Cons:**
- ⚠️ Free tier sleeps after inactivity
- ⚠️ Database file needs to persist (use Railway volumes)

**Cost:** Free for testing, $5/month for always-on

---

### Option 2: Render

**Best for:** Simple deployment, good free tier

**Steps:**
1. Go to [render.com](https://render.com)
2. Sign up with GitHub
3. Click "New" → "Web Service"
4. Connect your repository
5. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
6. Add environment variables in dashboard
7. Deploy

**Pros:**
- ✅ Free tier available
- ✅ Auto HTTPS
- ✅ Easy setup
- ✅ Persistent disks for database

**Cons:**
- ⚠️ Free tier sleeps after 15 min inactivity
- ⚠️ Slower cold starts

**Cost:** Free for testing, $7/month for always-on

---

### Option 3: Fly.io

**Best for:** Global deployment, good performance

**Steps:**
1. Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
2. Sign up: `fly auth signup`
3. In your project: `fly launch`
4. Follow prompts
5. Set secrets: `fly secrets set ADMIN_PASS=your_password ...`
6. Deploy: `fly deploy`

**Pros:**
- ✅ Free tier (3 VMs)
- ✅ Global edge locations
- ✅ Persistent volumes for database
- ✅ Fast performance

**Cons:**
- ⚠️ Requires CLI setup
- ⚠️ More complex than Railway/Render

**Cost:** Free for testing, pay-as-you-go

---

### Option 4: DigitalOcean App Platform

**Best for:** Simple, reliable, good for production too

**Steps:**
1. Go to [digitalocean.com](https://digitalocean.com)
2. Sign up
3. Create → App Platform
4. Connect GitHub repo
5. Configure:
   - Build: `npm install`
   - Run: `npm start`
6. Add environment variables
7. Deploy

**Pros:**
- ✅ Simple interface
- ✅ Auto HTTPS
- ✅ Persistent storage
- ✅ Good documentation

**Cons:**
- ⚠️ No free tier (but $5/month is cheap)
- ⚠️ Requires credit card

**Cost:** $5/month minimum

---

### Option 5: Local Testing with ngrok (Quickest)

**Best for:** Testing without deploying, instant setup

**Steps:**
1. Install ngrok: `brew install ngrok` (macOS) or download from [ngrok.com](https://ngrok.com)
2. Start your server locally:
   ```bash
   npm run dev
   ```
3. In another terminal:
   ```bash
   ngrok http 3000
   ```
4. Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)
5. Update `ALLOWED_ORIGINS` in `.env`:
   ```
   ALLOWED_ORIGINS=https://abc123.ngrok.io
   ```
6. Restart your server

**Pros:**
- ✅ Instant setup
- ✅ Free tier available
- ✅ Test locally with public URL
- ✅ Perfect for Telegram webhooks

**Cons:**
- ⚠️ URL changes on restart (free tier)
- ⚠️ Requires local server running
- ⚠️ Not persistent

**Cost:** Free (with random URLs), $8/month for fixed domain

---

### Option 6: VPS (DigitalOcean Droplet / Linode)

**Best for:** Full control, production-like testing

**Steps:**
1. Create a VPS (Ubuntu 22.04):
   - DigitalOcean: $6/month droplet
   - Linode: $5/month instance
2. SSH into server:
   ```bash
   ssh root@your-server-ip
   ```
3. Install Node.js:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```
4. Install PM2:
   ```bash
   sudo npm install -g pm2
   ```
5. Clone your repo:
   ```bash
   git clone your-repo-url
   cd Taxi-0.1.2
   npm install
   ```
6. Create `.env` file with all variables
7. Set up reverse proxy (nginx):
   ```bash
   sudo apt install nginx
   # Configure nginx (see below)
   ```
8. Install SSL (Let's Encrypt):
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d yourdomain.com
   ```
9. Start with PM2:
   ```bash
   npm run pm2:start
   ```

**Pros:**
- ✅ Full control
- ✅ Persistent
- ✅ Production-like environment
- ✅ Can use custom domain

**Cons:**
- ⚠️ Requires server management
- ⚠️ More setup required
- ⚠️ Need to manage SSL, firewall, etc.

**Cost:** $5-6/month

---

## 📋 Environment Variables Checklist

For any deployment, make sure to set these:

```bash
# Server
NODE_ENV=production
PORT=3000
ALLOWED_ORIGINS=https://your-domain.com

# Admin (REQUIRED)
ADMIN_USER=taxiadmin
ADMIN_PASS=your_secure_password

# Telegram - Main Bot
TELEGRAM_BOT_TOKEN=your_token
TELEGRAM_CHAT_ID=your_chat_id

# Telegram - Super Admin
SUPERADMIN_BOT_TOKEN=your_token
SUPERADMIN_CHAT_ID=your_chat_id

# Google Calendar (if using)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_secret
GOOGLE_REFRESH_TOKEN=your_token
GOOGLE_CALENDAR_ID=primary

# Business Settings
TIMEZONE=Europe/Tirane
SLOT_MINUTES=30
BUSINESS_START=00:00
BUSINESS_END=23:59
PRICE_LABEL=€25 / ride
```

---

## 🔧 Nginx Configuration (for VPS)

If using a VPS, here's a basic nginx config:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Then get SSL:
```bash
sudo certbot --nginx -d yourdomain.com
```

---

## 🎯 Recommendation for Testing

**For quick testing:**
1. **Railway** - Easiest, free tier, auto HTTPS
2. **ngrok** - If you want to test locally with public URL

**For production-like testing:**
1. **DigitalOcean App Platform** - Simple, reliable, $5/month
2. **VPS** - Full control, production environment

**For free long-term testing:**
1. **Railway** - Best free tier
2. **Render** - Good alternative

---

## 🚀 Quick Start: Railway (Recommended)

1. **Push code to GitHub** (if not already)
2. **Go to railway.app** → Sign up
3. **New Project** → Deploy from GitHub
4. **Select your repo**
5. **Add environment variables** (copy from your `.env`)
6. **Deploy** (automatic)
7. **Get URL** → Test!

**Time to deploy:** ~5 minutes

---

## ⚠️ Important Notes

1. **Database Persistence:**
   - Railway/Render: Use persistent volumes
   - Fly.io: Use volumes
   - VPS: Database file persists automatically

2. **HTTPS:**
   - Railway/Render/Fly: Auto HTTPS
   - VPS: Use Let's Encrypt (free)

3. **Environment Variables:**
   - Never commit `.env` to Git
   - Set all variables in hosting dashboard
   - Use secrets management in platform

4. **Port:**
   - Most platforms auto-detect PORT
   - Set `PORT` env var if needed

5. **Process Manager:**
   - Railway/Render: Auto-managed
   - VPS: Use PM2 (`npm run pm2:start`)

---

## 📞 Need Help?

- Railway Docs: https://docs.railway.app
- Render Docs: https://render.com/docs
- Fly.io Docs: https://fly.io/docs
- DigitalOcean: https://docs.digitalocean.com

