# Google Cloud Setup Guide

This guide walks you through setting up Google Cloud credentials for the YouTube Embed Fix.

## Prerequisites

- A Google account that owns/manages the YouTube channel
- Access to [Google Cloud Console](https://console.cloud.google.com)

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click the project dropdown at the top
3. Click "New Project"
4. Name it something like "YouTube Embed Fix"
5. Click "Create"
6. Wait for the project to be created, then select it

## Step 2: Enable YouTube Data API v3

1. Go to [APIs & Services → Library](https://console.cloud.google.com/apis/library)
2. Search for "YouTube Data API v3"
3. Click on it
4. Click "Enable"

## Step 3: Create an API Key (for Search API)

1. Go to [APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials)
2. Click "Create Credentials" → "API Key"
3. Copy the API key
4. (Optional but recommended) Click "Edit API key" to restrict it:
   - Under "API restrictions", select "Restrict key"
   - Select "YouTube Data API v3"
   - Click "Save"

Save this as `YOUTUBE_API_KEY` in your environment variables.

## Step 4: Configure OAuth Consent Screen

1. Go to [APIs & Services → OAuth consent screen](https://console.cloud.google.com/apis/credentials/consent)
2. Select "External" (unless you have Google Workspace)
3. Click "Create"
4. Fill in the required fields:
   - **App name**: YouTube Embed Fix
   - **User support email**: Your email
   - **Developer contact email**: Your email
5. Click "Save and Continue"
6. On the Scopes page, click "Add or Remove Scopes"
7. Find and select: `https://www.googleapis.com/auth/youtube`
8. Click "Update" then "Save and Continue"
9. On the Test Users page, click "Add Users"
10. Add the email of your YouTube channel account
11. Click "Save and Continue"

## Step 5: Create OAuth 2.0 Credentials

1. Go to [APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials)
2. Click "Create Credentials" → "OAuth client ID"
3. Select "Web application"
4. Name it "YouTube Embed Fix"
5. Under "Authorized redirect URIs", add:
   ```
   https://your-app.vercel.app/api/youtube/oauth
   ```
   Replace `your-app.vercel.app` with your actual domain.

   For local development, also add:
   ```
   http://localhost:3000/api/youtube/oauth
   ```
6. Click "Create"
7. Copy the **Client ID** and **Client Secret**

Save these as:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`

## Step 6: Get Your Channel ID

1. Go to [YouTube Studio](https://studio.youtube.com)
2. Click your profile icon → "Settings"
3. Click "Advanced settings"
4. Copy your "Channel ID" (starts with UC...)

Or visit: https://www.youtube.com/account_advanced

Save this as `NEXT_PUBLIC_YOUTUBE_CHANNEL_ID`

## Step 7: Get the Refresh Token

1. Deploy your app to Vercel with the credentials above
2. Visit `https://your-app.vercel.app/api/youtube/oauth`
3. Sign in with the Google account that owns the YouTube channel
4. Grant the requested permissions
5. Copy the refresh token displayed
6. Add it to Vercel as `YOUTUBE_REFRESH_TOKEN`
7. Redeploy your app

## Troubleshooting

### "Access blocked: This app's request is invalid"

- Make sure the redirect URI in Google Cloud exactly matches your app URL
- Check that you're using HTTPS (not HTTP) for production

### "No refresh token returned"

- You've previously authorized this app
- Go to [Google Account Permissions](https://myaccount.google.com/permissions)
- Remove the app's access
- Try the OAuth flow again

### "Quota exceeded"

- The YouTube Data API has a daily quota of 10,000 units
- Each embed fix uses ~151 quota units
- Wait for quota reset (midnight Pacific time) or request a quota increase

### "The user is not authorized to use this scope"

- Make sure you added your email to the Test Users in the OAuth consent screen
- Or publish your app (requires verification for sensitive scopes)
