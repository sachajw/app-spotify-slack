# Spotify → Slack Status Daemon — Setup TODO

## Step 1 — Create Spotify App
- [x] Go to https://developer.spotify.com/dashboard
- [x] Create a new app
- [x] Copy **Client ID** and **Client Secret**
- [ ] Add `http://127.0.0.1:8888/callback` as a Redirect URI (under Edit Settings)

## Step 2 — Create Slack App via CLI

A `slack-manifest.yaml` is included in this repo with the correct scope pre-configured.

**Option A — Slack CLI (recommended):**
```sh
slack login          # if not already authenticated
slack api apps.manifest.create --payload "$(cat slack-manifest.json)"
```
Copy the `app_id` from the response, open https://api.slack.com/apps/{app_id} → **Install to Workspace**.

**Option B — Web UI:**
- [ ] Go to https://api.slack.com/apps → **Create New App** → **From a manifest**
- [ ] Select your workspace, paste the contents of `slack-manifest.yaml`
- [ ] Click **Install to Workspace**

**Both options:**
- [ ] Copy the **User OAuth Token** from **OAuth & Permissions** (starts with `xoxp-`)

## Step 3 — Store credentials in Keychain
- [ ] `npm run setup`
- [ ] Enter Spotify Client ID, Client Secret, and Slack User Token when prompted
- [ ] Credentials are saved to macOS Keychain under `spotify-slack-status` — no files involved

## Step 4 — Authorize Spotify (one-time)
- [ ] `npm run auth`
- [ ] Open the printed URL in your browser
- [ ] Authorize the app
- [ ] Terminal should print "Refresh token saved to .env" — check `.env` to confirm

## Step 5 — Run the daemon
- [ ] `npm start`
- [ ] Play something in Spotify
- [ ] Check your Slack status updates within 30 seconds
- [ ] Pause playback — status should clear within 30 seconds
