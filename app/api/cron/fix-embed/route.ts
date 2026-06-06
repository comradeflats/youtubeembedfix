import { NextRequest, NextResponse } from 'next/server'
import { getRedis, isRedisConfigured, REDIS_KEYS } from '@/lib/redis'
import { getChannelLiveStream } from '@/lib/youtube-api'
import { enableVideoEmbed, getOAuthConfig, type EnableVideoEmbedResult } from '@/lib/youtube-oauth'

/**
 * Cron endpoint to fix YouTube embedding on live streams.
 *
 * This endpoint should be called by an external cron service (e.g., cron-job.org)
 * when your stream is scheduled to go live.
 *
 * How it works:
 * 1. Searches for an active live stream on your channel
 * 2. If found, uses the YouTube API to re-enable embedding
 * 3. Stores the result in Redis for status tracking
 *
 * Authentication:
 * - Requires Authorization: Bearer <CRON_SECRET> header
 */
export async function GET(request: NextRequest) {
  const startTime = Date.now()
  const timestamp = new Date().toISOString()

  // Validate CRON_SECRET
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret) {
    return NextResponse.json(
      { error: 'CRON_SECRET not configured' },
      { status: 500 }
    )
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    console.log(JSON.stringify({
      event: 'cron_fix_embed_unauthorized',
      timestamp,
      authHeaderPresent: !!authHeader,
    }))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Get channel ID from environment
  const channelId = (process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID || '').trim().replace(/\\n/g, '')

  if (!channelId) {
    console.log(JSON.stringify({
      event: 'cron_fix_embed_error',
      error: 'channel_id_missing',
      timestamp,
    }))
    return NextResponse.json(
      { error: 'NEXT_PUBLIC_YOUTUBE_CHANNEL_ID not configured' },
      { status: 500 }
    )
  }

  // Check OAuth configuration
  const oauthConfig = getOAuthConfig()
  if (!oauthConfig.isConfigured) {
    console.log(JSON.stringify({
      event: 'cron_fix_embed_error',
      error: 'oauth_not_configured',
      oauthStatus: {
        hasClientId: !!oauthConfig.clientId,
        hasClientSecret: !!oauthConfig.clientSecret,
        hasRefreshToken: !!oauthConfig.refreshToken,
      },
      timestamp,
    }))
    return NextResponse.json(
      {
        error: 'YouTube OAuth not configured',
        details: oauthConfig.isMissingCredentials
          ? 'Missing YOUTUBE_CLIENT_ID or YOUTUBE_CLIENT_SECRET'
          : 'Missing YOUTUBE_REFRESH_TOKEN. Visit /api/youtube/oauth to authorize.',
      },
      { status: 500 }
    )
  }

  try {
    // Track cron execution in Redis if configured
    if (isRedisConfigured()) {
      const redis = getRedis()
      await redis.set(REDIS_KEYS.CRON_LAST_EXECUTION, JSON.stringify({
        timestamp,
        channelId: channelId.substring(0, 10) + '...',
      }))
    }

    // Search for active live stream
    const liveVideoId = await getChannelLiveStream(channelId)
    const durationMs = Date.now() - startTime

    if (!liveVideoId) {
      console.log(JSON.stringify({
        event: 'cron_fix_embed_result',
        success: true,
        found: false,
        videoId: null,
        channelId: channelId.substring(0, 10) + '...',
        timestamp,
        durationMs,
      }))

      return NextResponse.json({
        success: true,
        videoId: null,
        message: 'No live stream found on channel',
        timestamp,
      })
    }

    // Live stream found - enable embedding
    console.log(JSON.stringify({
      event: 'enable_video_embed_starting',
      videoId: liveVideoId,
      timestamp,
    }))

    const embedResult: EnableVideoEmbedResult = await enableVideoEmbed(liveVideoId)

    // Store result in Redis if configured
    if (isRedisConfigured()) {
      const redis = getRedis()
      await redis.set(REDIS_KEYS.CURRENT_STREAM_ID, liveVideoId)
      await redis.set(REDIS_KEYS.EMBED_UPDATE_LAST, JSON.stringify({
        ...embedResult,
        timestamp,
        durationMs: Date.now() - startTime,
      }))
    }

    console.log(JSON.stringify({
      event: 'cron_fix_embed_result',
      success: true,
      found: true,
      videoId: liveVideoId,
      embedAction: embedResult.action,
      embedSuccess: embedResult.success,
      timestamp,
      durationMs: Date.now() - startTime,
    }))

    return NextResponse.json({
      success: true,
      videoId: liveVideoId,
      embedUpdate: embedResult,
      timestamp,
    })
  } catch (error) {
    const durationMs = Date.now() - startTime
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    console.log(JSON.stringify({
      event: 'cron_fix_embed_error',
      error: 'exception',
      message: errorMessage,
      channelId: channelId.substring(0, 10) + '...',
      timestamp,
      durationMs,
    }))

    return NextResponse.json(
      {
        error: 'Failed to fix embedding',
        details: errorMessage,
      },
      { status: 500 }
    )
  }
}
