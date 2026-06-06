import { Redis } from '@upstash/redis'

// Redis client singleton - lazily initialized
let redis: Redis | null = null

export function getRedis(): Redis {
  if (!redis) {
    // Support both Vercel Marketplace naming (KV_*) and standard Upstash naming (UPSTASH_*)
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

    if (!url || !token) {
      throw new Error(
        'Missing Redis credentials. Expected KV_REST_API_URL/KV_REST_API_TOKEN (Vercel Marketplace) ' +
        'or UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN. ' +
        'Install via: vercel integration add upstash'
      )
    }

    redis = new Redis({ url, token })
  }
  return redis
}

// Check if Redis is configured
export function isRedisConfigured(): boolean {
  const hasKvConfig = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
  const hasUpstashConfig = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
  return hasKvConfig || hasUpstashConfig
}

// Simplified Redis keys for embed fix functionality
export const REDIS_KEYS = {
  // Current live stream video ID
  CURRENT_STREAM_ID: 'stream:current_video_id',

  // Cron job tracking
  CRON_LAST_EXECUTION: 'cron:fix_embed:last_execution',

  // Last embed update result
  EMBED_UPDATE_LAST: 'cron:embed_update:last_result',
} as const
