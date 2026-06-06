import { NextResponse } from 'next/server'
import { getRedis, isRedisConfigured, REDIS_KEYS } from '@/lib/redis'
import { getOAuthConfig } from '@/lib/youtube-oauth'

/**
 * GET /api/status
 *
 * Health check and status endpoint.
 * Returns configuration status and last execution results.
 */
export async function GET() {
  const oauthConfig = getOAuthConfig()

  const config = {
    youtube: {
      apiKeyConfigured: !!process.env.YOUTUBE_API_KEY,
      channelIdConfigured: !!process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID,
      oauthClientConfigured: !!oauthConfig.clientId && !!oauthConfig.clientSecret,
      refreshTokenConfigured: !!oauthConfig.refreshToken,
      fullyConfigured: oauthConfig.isConfigured && !!process.env.YOUTUBE_API_KEY && !!process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID,
    },
    redis: {
      configured: isRedisConfigured(),
    },
    cron: {
      secretConfigured: !!process.env.CRON_SECRET,
    },
  }

  let lastExecution = null
  let lastEmbedUpdate = null
  let currentStreamId = null

  // Fetch status from Redis if configured
  if (config.redis.configured) {
    try {
      const redis = getRedis()
      const [execResult, embedResult, streamId] = await Promise.all([
        redis.get<string>(REDIS_KEYS.CRON_LAST_EXECUTION),
        redis.get<string>(REDIS_KEYS.EMBED_UPDATE_LAST),
        redis.get<string>(REDIS_KEYS.CURRENT_STREAM_ID),
      ])

      lastExecution = execResult ? JSON.parse(execResult) : null
      lastEmbedUpdate = embedResult ? JSON.parse(embedResult) : null
      currentStreamId = streamId || null
    } catch (error) {
      console.error('Failed to fetch status from Redis:', error)
    }
  }

  const allConfigured = config.youtube.fullyConfigured && config.redis.configured && config.cron.secretConfigured

  return NextResponse.json({
    status: allConfigured ? 'ready' : 'needs_configuration',
    config,
    lastExecution,
    lastEmbedUpdate,
    currentStreamId,
    timestamp: new Date().toISOString(),
  })
}
