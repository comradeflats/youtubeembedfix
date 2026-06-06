# Environment Variables

This document explains all environment variables used by the YouTube Embed Fix app.

## Required Variables

### YouTube OAuth

| Variable | Description | Where to get it |
|----------|-------------|-----------------|
| `YOUTUBE_CLIENT_ID` | OAuth 2.0 client ID | [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) |
| `YOUTUBE_CLIENT_SECRET` | OAuth 2.0 client secret | Same as above |
| `YOUTUBE_REFRESH_TOKEN` | Long-lived refresh token | Run the OAuth flow at `/api/youtube/oauth` |

### YouTube API

| Variable | Description | Where to get it |
|----------|-------------|-----------------|
| `YOUTUBE_API_KEY` | API key for Search API | [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) |
| `NEXT_PUBLIC_YOUTUBE_CHANNEL_ID` | Your channel ID (UC...) | [YouTube Advanced Settings](https://www.youtube.com/account_advanced) |

### Security

| Variable | Description | How to generate |
|----------|-------------|-----------------|
| `CRON_SECRET` | Authenticates cron requests | Generate a random string (e.g., `openssl rand -hex 32`) |

### Redis (Upstash)

These are auto-populated when you install Upstash via Vercel Marketplace:

| Variable | Description |
|----------|-------------|
| `KV_REST_API_URL` | Upstash Redis REST API URL |
| `KV_REST_API_TOKEN` | Upstash Redis REST API token |

Alternative naming (direct Upstash setup):
| Variable | Description |
|----------|-------------|
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST API URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST API token |

## Setting Up Variables in Vercel

### Via Dashboard

1. Go to your project in [Vercel Dashboard](https://vercel.com)
2. Click "Settings" → "Environment Variables"
3. Add each variable with its value
4. Select environments (Production, Preview, Development)
5. Click "Save"

### Via CLI

```bash
# Add a variable
vercel env add YOUTUBE_CLIENT_ID

# Pull all variables to local .env.local
vercel env pull
```

## Local Development

1. Copy the example file:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in your values in `.env.local`

3. Or pull from Vercel:
   ```bash
   vercel env pull
   ```

**Important**: Never commit `.env.local` to git. It's already in `.gitignore`.

## Variable Details

### YOUTUBE_CLIENT_ID

The OAuth 2.0 client ID from Google Cloud Console.

Format: `XXXXXXXXXXXX-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX.apps.googleusercontent.com`

### YOUTUBE_CLIENT_SECRET

The OAuth 2.0 client secret. Keep this secure.

Format: `GOCSPX-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`

### YOUTUBE_REFRESH_TOKEN

A long-lived token that allows the app to get new access tokens without user interaction.

Format: `1//XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`

**How to get it:**
1. Deploy the app with CLIENT_ID and CLIENT_SECRET set
2. Visit `/api/youtube/oauth`
3. Complete the authorization flow
4. Copy the displayed refresh token
5. Add it to your environment variables
6. Redeploy

### YOUTUBE_API_KEY

An API key for unauthenticated API calls (Search API).

Format: `AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`

### NEXT_PUBLIC_YOUTUBE_CHANNEL_ID

Your YouTube channel's unique ID.

Format: `UCxxxxxxxxxxxxxxxxxxxxxxxx`

**Note**: The `NEXT_PUBLIC_` prefix makes this available in the browser. It's safe to expose since channel IDs are public.

### CRON_SECRET

A secret string used to authenticate cron job requests.

**Generate one:**
```bash
# Option 1: Using openssl
openssl rand -hex 32

# Option 2: Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Option 3: Using an online generator
# (Use a reputable password generator)
```

**Usage:**
Include in cron job headers: `Authorization: Bearer YOUR_CRON_SECRET`

## Troubleshooting

### "Missing Redis credentials"

Install Upstash via Vercel:
```bash
vercel integration add upstash
```

Then pull the new variables:
```bash
vercel env pull
```

### "YouTube OAuth not fully configured"

Check that all three OAuth variables are set:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REFRESH_TOKEN`

### "CRON_SECRET not configured"

Add a CRON_SECRET to your environment:
```bash
vercel env add CRON_SECRET
# Enter your generated secret
```

### Variables not updating

After changing environment variables:
1. Redeploy your app
2. Or for local dev, restart the dev server
