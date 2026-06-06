# YouTube Embed Fix

Fix the YouTube bug where scheduled broadcasts lose their embedding capability when they go live.

## The Problem

YouTube has a known bug: when a scheduled live broadcast transitions from "scheduled" to "live" status, embedding often gets disabled automatically. This breaks embedded players on external websites.

## How It Works

1. An external cron job fires when your stream is scheduled to go live
2. The app searches for your active live stream using the YouTube Search API
3. If found, it uses the YouTube Data API (OAuth) to re-enable embedding via `videos.update`
4. Results are stored in Redis for status tracking

## Quick Start

### 1. Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/youtube-embed-fix)

### 2. Add Upstash Redis

```bash
vercel integration add upstash
```

Or add via the Vercel Dashboard → Integrations → Upstash.

### 3. Set Up Google Cloud OAuth

Follow the detailed guide: [docs/GOOGLE_CLOUD_SETUP.md](docs/GOOGLE_CLOUD_SETUP.md)

You'll need:
- A Google Cloud project with YouTube Data API v3 enabled
- OAuth 2.0 credentials (Web application type)
- An API key for the Search API

### 4. Configure Environment Variables

Add these to your Vercel project:

| Variable | Description |
|----------|-------------|
| `YOUTUBE_CLIENT_ID` | OAuth client ID from Google Cloud |
| `YOUTUBE_CLIENT_SECRET` | OAuth client secret |
| `YOUTUBE_API_KEY` | API key for Search API |
| `NEXT_PUBLIC_YOUTUBE_CHANNEL_ID` | Your YouTube channel ID |
| `CRON_SECRET` | Random string for cron authentication |

See [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) for details.

### 5. Get Your Refresh Token

1. Deploy the app
2. Visit `https://your-app.vercel.app/api/youtube/oauth`
3. Authorize with your YouTube account
4. Copy the refresh token and add it as `YOUTUBE_REFRESH_TOKEN`
5. Redeploy

### 6. Set Up External Cron

We recommend using [cron-job.org](https://cron-job.org) (free) instead of Vercel cron for reliability.

See [docs/CRON_SETUP.md](docs/CRON_SETUP.md) for step-by-step instructions.

## Testing

To manually trigger the embed fix:

```bash
curl -X GET "https://your-app.vercel.app/api/cron/fix-embed" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

Check status:

```bash
curl "https://your-app.vercel.app/api/status"
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /` | Status page showing configuration |
| `GET /api/status` | JSON status and last execution results |
| `GET /api/cron/fix-embed` | Trigger the embed fix (requires auth) |
| `GET /api/youtube/oauth` | OAuth setup flow |

## API Quota Usage

Each cron execution uses:
- **Search API**: 100 quota units (to find live stream)
- **Videos.list**: 1 quota unit (to check embed status)
- **Videos.update**: 50 quota units (only if embed is disabled)

With the default 10,000 daily quota, you can run ~65 times per day if embedding needs to be fixed each time, or ~100 times if it's already enabled.

## How the Fix Works

The fix uses the `videos.update` API endpoint to set `status.embeddable = true` on the live stream video. This treats the live broadcast as a regular video resource, which bypasses the restriction that prevents modifying embed settings on active broadcasts via the `liveBroadcasts.update` API.

## License

MIT
