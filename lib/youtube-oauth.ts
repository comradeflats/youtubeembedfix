/**
 * YouTube OAuth Token Management
 *
 * Uses OAuth 2.0 to authenticate with the YouTube Data API for operations
 * that require user authorization (like updating video embed settings).
 *
 * Required environment variables:
 * - YOUTUBE_CLIENT_ID: OAuth client ID from Google Cloud Console
 * - YOUTUBE_CLIENT_SECRET: OAuth client secret
 * - YOUTUBE_REFRESH_TOKEN: Long-lived refresh token (obtained via one-time auth flow)
 */

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'

interface TokenResponse {
  access_token: string
  expires_in: number
  token_type: string
  scope: string
  refresh_token?: string
}

interface CachedToken {
  accessToken: string
  expiresAt: number
}

// In-memory token cache (refreshed per-function invocation if needed)
let cachedToken: CachedToken | null = null

/**
 * Get OAuth configuration from environment
 */
export function getOAuthConfig() {
  const clientId = process.env.YOUTUBE_CLIENT_ID
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET
  const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN

  return {
    clientId,
    clientSecret,
    refreshToken,
    isConfigured: !!(clientId && clientSecret && refreshToken),
    isMissingCredentials: !clientId || !clientSecret,
    isMissingRefreshToken: !refreshToken,
  }
}

/**
 * Build the OAuth authorization URL for initial setup
 */
export function getAuthorizationUrl(redirectUri: string, state?: string): string {
  const config = getOAuthConfig()

  if (!config.clientId) {
    throw new Error('YOUTUBE_CLIENT_ID not configured')
  }

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/youtube',
    access_type: 'offline',
    prompt: 'consent select_account',
  })

  if (state) {
    params.set('state', state)
  }

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(
  code: string,
  redirectUri: string
): Promise<TokenResponse> {
  const config = getOAuthConfig()

  if (!config.clientId || !config.clientSecret) {
    throw new Error('YouTube OAuth credentials not configured')
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Token exchange failed: ${error}`)
  }

  return response.json()
}

/**
 * Get a fresh access token using the refresh token
 */
export async function getAccessToken(): Promise<string> {
  // Check if we have a valid cached token
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) {
    return cachedToken.accessToken
  }

  const config = getOAuthConfig()

  if (!config.isConfigured) {
    throw new Error(
      'YouTube OAuth not fully configured. ' +
        (config.isMissingCredentials
          ? 'Missing YOUTUBE_CLIENT_ID or YOUTUBE_CLIENT_SECRET. '
          : '') +
        (config.isMissingRefreshToken
          ? 'Missing YOUTUBE_REFRESH_TOKEN. Visit /api/youtube/oauth to authorize.'
          : '')
    )
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: config.clientId!,
      client_secret: config.clientSecret!,
      refresh_token: config.refreshToken!,
      grant_type: 'refresh_token',
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Token refresh failed: ${error}`)
  }

  const data: TokenResponse = await response.json()

  // Cache the new token
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }

  return data.access_token
}

/**
 * Make an authenticated request to the YouTube API
 */
export async function youtubeApiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const accessToken = await getAccessToken()

  const response = await fetch(`${YOUTUBE_API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`YouTube API error (${response.status}): ${error}`)
  }

  return response.json()
}

/**
 * Video resource interface for videos.list/update API
 */
interface VideoResource {
  id: string
  status?: {
    embeddable?: boolean
    privacyStatus?: 'private' | 'public' | 'unlisted'
    license?: string
    publicStatsViewable?: boolean
    madeForKids?: boolean
    selfDeclaredMadeForKids?: boolean
  }
}

interface VideoListResponse {
  items: VideoResource[]
  pageInfo: {
    totalResults: number
    resultsPerPage: number
  }
}

export interface EnableVideoEmbedResult {
  success: boolean
  videoId: string
  action: 'enabled' | 'already_enabled' | 'error'
  message: string
  error?: string
}

/**
 * Enable embedding on a video using the videos.update API
 *
 * This is the core fix for the YouTube bug where scheduled broadcasts
 * lose embedding when they go live.
 *
 * Quota cost:
 * - videos.list: 1 unit
 * - videos.update: 50 units (only if needed)
 */
export async function enableVideoEmbed(videoId: string): Promise<EnableVideoEmbedResult> {
  try {
    // First, check current embed status using videos.list (1 quota unit)
    const listParams = new URLSearchParams({
      part: 'status',
      id: videoId,
    })

    const listResponse = await youtubeApiRequest<VideoListResponse>(
      `/videos?${listParams}`
    )

    if (!listResponse.items || listResponse.items.length === 0) {
      return {
        success: false,
        videoId,
        action: 'error',
        message: `Video ${videoId} not found`,
        error: 'VIDEO_NOT_FOUND',
      }
    }

    const video = listResponse.items[0]
    const currentStatus = video.status

    // Check if embedding is already enabled
    if (currentStatus?.embeddable === true) {
      console.log(JSON.stringify({
        event: 'enable_video_embed_skipped',
        videoId,
        reason: 'already_enabled',
        timestamp: new Date().toISOString(),
      }))

      return {
        success: true,
        videoId,
        action: 'already_enabled',
        message: 'Embedding is already enabled on this video',
      }
    }

    // Update the video to enable embedding (50 quota units)
    // Preserve existing status fields to avoid YouTube resetting them
    const updateBody: VideoResource = {
      id: videoId,
      status: {
        ...currentStatus,
        embeddable: true,
      },
    }

    await youtubeApiRequest<VideoResource>('/videos?part=status', {
      method: 'PUT',
      body: JSON.stringify(updateBody),
    })

    console.log(JSON.stringify({
      event: 'enable_video_embed_success',
      videoId,
      previousEmbeddable: currentStatus?.embeddable,
      timestamp: new Date().toISOString(),
    }))

    return {
      success: true,
      videoId,
      action: 'enabled',
      message: 'Successfully enabled embedding on video',
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    console.log(JSON.stringify({
      event: 'enable_video_embed_error',
      videoId,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }))

    return {
      success: false,
      videoId,
      action: 'error',
      message: 'Failed to enable embedding',
      error: errorMessage,
    }
  }
}
