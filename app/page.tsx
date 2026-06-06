import { getOAuthConfig } from '@/lib/youtube-oauth'
import { isRedisConfigured } from '@/lib/redis'

interface ConfigItemProps {
  label: string
  configured: boolean
  hint?: string
}

function ConfigItem({ label, configured, hint }: ConfigItemProps) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-zinc-800 last:border-0">
      <div>
        <span className="text-zinc-300">{label}</span>
        {hint && <p className="text-xs text-zinc-500 mt-0.5">{hint}</p>}
      </div>
      <span className={configured ? 'text-green-400' : 'text-red-400'}>
        {configured ? 'Configured' : 'Missing'}
      </span>
    </div>
  )
}

export default function Home() {
  const oauthConfig = getOAuthConfig()
  const redisConfigured = isRedisConfigured()
  const cronSecretConfigured = !!process.env.CRON_SECRET
  const apiKeyConfigured = !!process.env.YOUTUBE_API_KEY
  const channelIdConfigured = !!process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID

  const allConfigured =
    oauthConfig.isConfigured &&
    redisConfigured &&
    cronSecretConfigured &&
    apiKeyConfigured &&
    channelIdConfigured

  return (
    <main className="flex-1 bg-zinc-950 text-white">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold mb-2">YouTube Embed Fix</h1>
        <p className="text-zinc-400 mb-8">
          Automatically re-enable embedding when your scheduled broadcasts go live.
        </p>

        {/* Status Banner */}
        <div
          className={`p-4 rounded-lg mb-8 ${
            allConfigured
              ? 'bg-green-900/30 border border-green-800'
              : 'bg-amber-900/30 border border-amber-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`text-xl ${allConfigured ? 'text-green-400' : 'text-amber-400'}`}>
              {allConfigured ? '●' : '○'}
            </span>
            <span className={allConfigured ? 'text-green-300' : 'text-amber-300'}>
              {allConfigured ? 'Ready to use' : 'Configuration required'}
            </span>
          </div>
        </div>

        {/* Configuration Status */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Configuration Status</h2>
          <div className="bg-zinc-900 rounded-lg p-4">
            <ConfigItem
              label="YouTube API Key"
              configured={apiKeyConfigured}
              hint="YOUTUBE_API_KEY - for searching live streams"
            />
            <ConfigItem
              label="YouTube Channel ID"
              configured={channelIdConfigured}
              hint="NEXT_PUBLIC_YOUTUBE_CHANNEL_ID"
            />
            <ConfigItem
              label="OAuth Client"
              configured={!oauthConfig.isMissingCredentials}
              hint="YOUTUBE_CLIENT_ID & YOUTUBE_CLIENT_SECRET"
            />
            <ConfigItem
              label="OAuth Refresh Token"
              configured={!oauthConfig.isMissingRefreshToken}
              hint="YOUTUBE_REFRESH_TOKEN"
            />
            <ConfigItem
              label="Redis"
              configured={redisConfigured}
              hint="KV_REST_API_URL & KV_REST_API_TOKEN (via Upstash)"
            />
            <ConfigItem
              label="Cron Secret"
              configured={cronSecretConfigured}
              hint="CRON_SECRET - for authenticating cron requests"
            />
          </div>
        </section>

        {/* Actions */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Actions</h2>
          <div className="flex flex-wrap gap-3">
            {oauthConfig.isMissingRefreshToken && !oauthConfig.isMissingCredentials && (
              <a
                href="/api/youtube/oauth"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Authorize YouTube
              </a>
            )}
            <a
              href="/api/status"
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
            >
              View Status API
            </a>
          </div>
        </section>

        {/* Documentation Links */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Documentation</h2>
          <div className="bg-zinc-900 rounded-lg p-4 space-y-3">
            <p className="text-zinc-400">
              See the <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-sm">docs/</code> folder for detailed setup instructions:
            </p>
            <ul className="text-zinc-400 text-sm space-y-1 ml-4 list-disc">
              <li>GOOGLE_CLOUD_SETUP.md - OAuth app creation</li>
              <li>CRON_SETUP.md - External cron configuration</li>
              <li>ENVIRONMENT_VARIABLES.md - All env vars explained</li>
            </ul>
          </div>
        </section>

        {/* Testing */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Testing the Fix</h2>
          <div className="bg-zinc-900 rounded-lg p-4">
            <p className="text-zinc-400 mb-3">
              To manually trigger the embed fix:
            </p>
            <pre className="bg-zinc-950 p-3 rounded text-sm overflow-x-auto text-zinc-300">
{`curl -X GET "https://your-app.vercel.app/api/cron/fix-embed" \\
  -H "Authorization: Bearer YOUR_CRON_SECRET"`}
            </pre>
          </div>
        </section>
      </div>
    </main>
  )
}
