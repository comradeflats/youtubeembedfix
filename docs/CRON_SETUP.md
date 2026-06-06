# Cron Setup Guide

This guide explains how to set up an external cron job to trigger the embed fix.

## Why External Cron?

Vercel's built-in cron feature on the free tier can be unreliable for time-sensitive tasks. For a critical fix like re-enabling embedding when your stream goes live, we recommend using a dedicated cron service.

## Recommended: cron-job.org

[cron-job.org](https://cron-job.org) is free, reliable, and easy to set up.

### Step 1: Create an Account

1. Go to [cron-job.org](https://cron-job.org)
2. Click "Sign Up" and create a free account
3. Verify your email

### Step 2: Create a Cron Job

1. Click "Create cronjob"
2. Fill in the details:
   - **Title**: YouTube Embed Fix
   - **URL**: `https://your-app.vercel.app/api/cron/fix-embed`
   - **Schedule**: Choose based on when your stream goes live

### Step 3: Configure the Schedule

Choose when to run the cron job. Some examples:

**If your stream starts at 6:30 AM daily:**
- Run at 6:35 AM (5 minutes after scheduled start)
- Cron expression: `35 6 * * *`

**If your stream starts at varying times:**
- Run every 15 minutes during your streaming window
- Example for 6 AM - 6 PM: Create multiple jobs or use a pattern

**One-time trigger:**
- For special events, you can manually trigger via curl

### Step 4: Add Authentication Header

This is critical for security:

1. In the cron job settings, find "Headers" or "Custom headers"
2. Add a header:
   - **Name**: `Authorization`
   - **Value**: `Bearer YOUR_CRON_SECRET`

   Replace `YOUR_CRON_SECRET` with the value you set in Vercel.

### Step 5: Configure Options

Recommended settings:
- **Request method**: GET
- **Request timeout**: 30 seconds
- **Notify on failure**: Enable (get email alerts)
- **Save responses**: Enable (for debugging)

### Step 6: Test the Job

1. Save the cron job
2. Click "Run now" or "Test" to trigger it immediately
3. Check the response:
   - Success: `{"success": true, "videoId": "...", ...}`
   - No stream: `{"success": true, "videoId": null, "message": "No live stream found"}`
   - Auth error: `{"error": "Unauthorized"}`

## Alternative: Vercel Cron (Pro/Enterprise)

If you have Vercel Pro or Enterprise, you can use built-in cron:

1. Add to `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/fix-embed",
      "schedule": "35 6 * * *"
    }
  ]
}
```

2. Vercel automatically includes the `CRON_SECRET` header for built-in crons.

## Manual Triggering

To test or trigger manually:

```bash
curl -X GET "https://your-app.vercel.app/api/cron/fix-embed" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

## Timing Recommendations

The embed fix needs to run **after** your stream goes live but **before** viewers try to watch on your embedded player.

- **Too early**: The stream won't be found (still "scheduled")
- **Too late**: Viewers see broken embeds

Recommended: **5-15 minutes after scheduled start time**

YouTube's Search API typically indexes a live stream within 1-5 minutes of going live.

## Multiple Runs

It's safe to run the cron job multiple times:
- If embedding is already enabled, it skips the update (saves quota)
- Each run logs the result for debugging
- Results are stored in Redis for the status page

Consider running **twice** when your stream starts:
1. 5 minutes after scheduled start
2. 15 minutes after scheduled start (backup)

## Monitoring

Check if the fix is working:

1. **Status page**: Visit `https://your-app.vercel.app/`
2. **Status API**: `GET /api/status` returns last execution details
3. **Vercel logs**: Check Function logs in Vercel dashboard
4. **cron-job.org history**: View past executions and responses
