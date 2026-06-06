/**
 * YouTube Data API helpers (using API Key, no OAuth required)
 *
 * Uses the Search API to find live streams on a channel.
 */

/**
 * Clean channel ID by removing whitespace and escaped newlines
 */
function cleanChannelId(channelId: string): string {
  return channelId.trim().replace(/\\n/g, '').replace(/\n/g, '')
}

/**
 * Search for an active live stream on a YouTube channel.
 * Uses the Search API with eventType=live.
 * @returns The video ID of the live stream, or null if none found.
 */
export async function getChannelLiveStream(
  channelId: string
): Promise<string | null> {
  const apiKey = process.env.YOUTUBE_API_KEY
  const cleanedChannelId = cleanChannelId(channelId)

  if (!apiKey) {
    console.log(JSON.stringify({
      event: 'youtube_api_error',
      function: 'getChannelLiveStream',
      error: 'api_key_missing',
      timestamp: new Date().toISOString(),
    }))
    return null
  }

  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?` +
        `part=id&` +
        `channelId=${cleanedChannelId}&` +
        `eventType=live&` +
        `type=video&` +
        `maxResults=1&` +
        `key=${apiKey}`
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      // Handle quota exceeded (403) and rate limit (429) gracefully
      if (response.status === 403 || response.status === 429) {
        console.log(JSON.stringify({
          event: 'youtube_api_quota_exceeded',
          function: 'getChannelLiveStream',
          status: response.status,
          errorReason: errorData?.error?.errors?.[0]?.reason || 'unknown',
          timestamp: new Date().toISOString(),
        }))
        return null
      }
      console.log(JSON.stringify({
        event: 'youtube_api_error',
        function: 'getChannelLiveStream',
        status: response.status,
        statusText: response.statusText,
        errorReason: errorData?.error?.errors?.[0]?.reason || 'unknown',
        errorMessage: errorData?.error?.message || 'unknown',
        timestamp: new Date().toISOString(),
      }))
      return null
    }

    const data = await response.json()
    const itemCount = data.items?.length || 0
    const videoId = itemCount > 0 ? data.items[0].id.videoId : null

    console.log(JSON.stringify({
      event: 'youtube_api_response',
      function: 'getChannelLiveStream',
      status: response.status,
      itemCount,
      found: !!videoId,
      videoId: videoId || null,
      timestamp: new Date().toISOString(),
    }))

    return videoId
  } catch (error) {
    console.log(JSON.stringify({
      event: 'youtube_api_exception',
      function: 'getChannelLiveStream',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }))
    return null
  }
}
