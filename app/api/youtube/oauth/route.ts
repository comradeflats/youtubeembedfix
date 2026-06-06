import { NextRequest, NextResponse } from 'next/server'
import {
  getOAuthConfig,
  getAuthorizationUrl,
  exchangeCodeForTokens,
} from '@/lib/youtube-oauth'

/**
 * GET /api/youtube/oauth
 *
 * One-time OAuth authorization flow for YouTube API.
 *
 * Without query params: Redirects to Google OAuth consent screen
 * With ?code=xxx: Exchanges code for tokens and displays the refresh token
 *
 * IMPORTANT: This endpoint should only be used during initial setup.
 * After obtaining the refresh token, store it in YOUTUBE_REFRESH_TOKEN env var.
 */
export async function GET(request: NextRequest) {
  const config = getOAuthConfig()
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  // Build the redirect URI based on the request
  const protocol = request.headers.get('x-forwarded-proto') || 'https'
  const host = request.headers.get('host') || 'localhost:3000'
  const redirectUri = `${protocol}://${host}/api/youtube/oauth`

  // Handle error from OAuth
  if (error) {
    return new NextResponse(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>OAuth Error</title>
          <style>
            body { font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px; background: #111; color: #fff; }
            .error { background: #7f1d1d; padding: 20px; border-radius: 8px; }
            a { color: #60a5fa; }
          </style>
        </head>
        <body>
          <h1>OAuth Error</h1>
          <div class="error">
            <p>Authorization was denied or an error occurred:</p>
            <code>${error}</code>
          </div>
          <p><a href="/api/youtube/oauth">Try again</a></p>
        </body>
      </html>
      `,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    )
  }

  // Handle callback with authorization code
  if (code) {
    try {
      const tokens = await exchangeCodeForTokens(code, redirectUri)

      if (!tokens.refresh_token) {
        return new NextResponse(
          `
          <!DOCTYPE html>
          <html>
            <head>
              <title>Missing Refresh Token</title>
              <style>
                body { font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px; background: #111; color: #fff; }
                .warning { background: #78350f; padding: 20px; border-radius: 8px; }
                a { color: #60a5fa; }
              </style>
            </head>
            <body>
              <h1>Missing Refresh Token</h1>
              <div class="warning">
                <p>No refresh token was returned. This usually means you've already authorized this app before.</p>
                <p>To get a new refresh token:</p>
                <ol>
                  <li>Go to <a href="https://myaccount.google.com/permissions" target="_blank">Google Account Permissions</a></li>
                  <li>Find and remove this app's access</li>
                  <li><a href="/api/youtube/oauth">Try authorization again</a></li>
                </ol>
              </div>
            </body>
          </html>
          `,
          {
            headers: { 'Content-Type': 'text/html' },
          }
        )
      }

      return new NextResponse(
        `
        <!DOCTYPE html>
        <html>
          <head>
            <title>YouTube OAuth Success</title>
            <style>
              body { font-family: system-ui; max-width: 700px; margin: 50px auto; padding: 20px; background: #111; color: #fff; }
              .success { background: #14532d; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
              .token-box { background: #1f2937; padding: 15px; border-radius: 8px; font-family: monospace; word-break: break-all; margin: 15px 0; user-select: all; cursor: pointer; }
              .warning { background: #78350f; padding: 15px; border-radius: 8px; margin-top: 20px; }
              code { background: #374151; padding: 2px 6px; border-radius: 4px; }
              h2 { margin-top: 30px; }
            </style>
          </head>
          <body>
            <h1>YouTube OAuth Success</h1>
            <div class="success">
              <p>Authorization successful! Save the refresh token below to your environment variables.</p>
            </div>

            <h2>Your Refresh Token</h2>
            <div class="token-box" title="Click to select all">${tokens.refresh_token}</div>

            <h2>Next Steps</h2>
            <ol>
              <li>Copy the refresh token above (click to select all)</li>
              <li>Add it to your Vercel environment variables:
                <br><code>YOUTUBE_REFRESH_TOKEN=&lt;your token&gt;</code>
              </li>
              <li>Redeploy your application</li>
            </ol>

            <div class="warning">
              <strong>Security Warning:</strong>
              <p>This refresh token grants access to manage your YouTube channel. Keep it secure and never share it publicly.</p>
            </div>
          </body>
        </html>
        `,
        {
          headers: { 'Content-Type': 'text/html' },
        }
      )
    } catch (err) {
      return new NextResponse(
        `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Token Exchange Error</title>
            <style>
              body { font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px; background: #111; color: #fff; }
              .error { background: #7f1d1d; padding: 20px; border-radius: 8px; }
              a { color: #60a5fa; }
            </style>
          </head>
          <body>
            <h1>Token Exchange Error</h1>
            <div class="error">
              <p>Failed to exchange authorization code for tokens:</p>
              <code>${String(err)}</code>
            </div>
            <p><a href="/api/youtube/oauth">Try again</a></p>
          </body>
        </html>
        `,
        {
          headers: { 'Content-Type': 'text/html' },
        }
      )
    }
  }

  // No code - start the authorization flow
  if (config.isMissingCredentials) {
    return new NextResponse(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>YouTube OAuth Setup</title>
          <style>
            body { font-family: system-ui; max-width: 700px; margin: 50px auto; padding: 20px; background: #111; color: #fff; }
            .error { background: #7f1d1d; padding: 20px; border-radius: 8px; }
            .steps { background: #1f2937; padding: 20px; border-radius: 8px; margin-top: 20px; }
            code { background: #374151; padding: 2px 6px; border-radius: 4px; }
            a { color: #60a5fa; }
          </style>
        </head>
        <body>
          <h1>YouTube OAuth Setup Required</h1>
          <div class="error">
            <p>YouTube OAuth credentials are not configured.</p>
          </div>

          <div class="steps">
            <h2>Setup Instructions</h2>
            <ol>
              <li>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank">Google Cloud Console - Credentials</a></li>
              <li>Create an OAuth 2.0 Client ID (Web application type)</li>
              <li>Add this redirect URI: <code>${redirectUri}</code></li>
              <li>Add these environment variables to Vercel:
                <ul>
                  <li><code>YOUTUBE_CLIENT_ID=&lt;your client id&gt;</code></li>
                  <li><code>YOUTUBE_CLIENT_SECRET=&lt;your client secret&gt;</code></li>
                </ul>
              </li>
              <li>Redeploy and visit this page again</li>
            </ol>
          </div>
        </body>
      </html>
      `,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    )
  }

  // Credentials configured - redirect to Google OAuth
  if (config.isConfigured) {
    return new NextResponse(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>YouTube OAuth Already Configured</title>
          <style>
            body { font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px; background: #111; color: #fff; }
            .success { background: #14532d; padding: 20px; border-radius: 8px; }
            .button { display: inline-block; background: #2563eb; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; margin-top: 15px; }
            a { color: #60a5fa; }
          </style>
        </head>
        <body>
          <h1>YouTube OAuth Already Configured</h1>
          <div class="success">
            <p>You already have a refresh token configured. Re-authorizing will generate a new one (the old one will still work until revoked).</p>
          </div>
          <a href="${getAuthorizationUrl(redirectUri)}" class="button">Re-authorize Anyway</a>
        </body>
      </html>
      `,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    )
  }

  // Missing only refresh token - redirect to OAuth
  const authUrl = getAuthorizationUrl(redirectUri)
  return NextResponse.redirect(authUrl)
}
