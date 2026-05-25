# Spotify Slack Status

Automatically sets your Slack status to whatever is currently playing in Spotify. Runs as a background daemon on macOS, polls every 30 seconds, and clears your status when playback stops.

## How it works

1. Polls the Spotify Web API for the currently playing track or podcast episode
2. Sets your Slack user status to `Track Name — Artist` with a 🎵 emoji
3. Clears your status when nothing is playing
4. Skips redundant updates — only calls Slack when the track changes

## Requirements

- macOS (uses Keychain and launchd)
- Node.js 18+
- Spotify Premium account
- A Slack workspace where you can install apps

## Setup

### 1. Create a Spotify app

1. Go to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard)
2. Create a new app — select **Web API** as the API
3. Under **Edit Settings**, add `http://127.0.0.1:8888/callback` as a Redirect URI
4. Note your **Client ID** and **Client Secret**

### 2. Create a Slack app

1. Go to [api.slack.com/apps](https://api.slack.com/apps) → **Create New App** → **From a manifest**
2. Select your workspace, switch to the **YAML** tab, and paste the contents of `slack-manifest.yaml`
3. Click **Next** → **Create**
4. Go to **OAuth & Permissions** → **Install to Workspace** → **Allow**
5. Copy the **User OAuth Token** (starts with `xoxp-`)

> **Slack CLI alternative:** If you have the [Slack CLI](https://docs.slack.dev/tools/slack-cli/) installed and authenticated, you can create the app with:
>
> ```sh
> slack api apps.manifest.create --json "$(cat slack-manifest.json)"
> ```
>
> Then install it via the URL in the response.

### 3. Install dependencies

```sh
npm install
```

### 4. Store credentials in Keychain

```sh
npm run setup
```

Prompts for your Spotify Client ID, Client Secret, and Slack User Token. Everything is stored in macOS Keychain under the service name `spotify-slack-status` — nothing is written to disk.

### 5. Authorize Spotify

```sh
npm run auth
```

Opens a browser to the Spotify authorization page. After you approve, the refresh token is saved to Keychain automatically.

### 6. Run the daemon

```sh
npm start
```

Play something in Spotify — your Slack status should update within 30 seconds.

## Running as a background service (launchd)

To have the daemon start automatically on login and run in the background:

```sh
launchctl load ~/Library/LaunchAgents/com.sachawharton.spotify-slack-status.plist
```

The plist at `~/Library/LaunchAgents/com.sachawharton.spotify-slack-status.plist` is included in this repo. It uses `KeepAlive` to restart the daemon if it crashes.

**View logs:**

```sh
tail -f ~/Library/Logs/spotify-slack-status.log
```

**Stop the service:**

```sh
launchctl unload ~/Library/LaunchAgents/com.sachawharton.spotify-slack-status.plist
```

**Restart the service:**

```sh
launchctl kickstart -k gui/$(id -u)/com.sachawharton.spotify-slack-status
```

## Credentials

All credentials are stored in macOS Keychain under `spotify-slack-status`. To inspect or edit them:

```sh
# View a stored credential
security find-generic-password -s spotify-slack-status -a spotify_client_id -w

# Update a credential (e.g. after rotating your Slack token)
security add-generic-password -U -s spotify-slack-status -a slack_user_token -w "xoxp-..."
```

Stored keys: `spotify_client_id`, `spotify_client_secret`, `spotify_refresh_token`, `slack_user_token`.

## Configuration

One optional environment variable:

| Variable           | Default | Description                              |
| ------------------ | ------- | ---------------------------------------- |
| `POLL_INTERVAL_MS` | `30000` | How often to poll Spotify (milliseconds) |

## Project structure

```
src/
  daemon.ts    — polling loop, orchestrates Spotify → Slack updates
  spotify.ts   — Spotify Web API client, token refresh
  slack.ts     — Slack Web API client, status formatting
  config.ts    — reads credentials from Keychain
  keychain.ts  — macOS Keychain helpers (security CLI)
  auth.ts      — one-time Spotify OAuth flow
  setup.ts     — interactive credential setup
```

## Scripts

| Command            | Description                            |
| ------------------ | -------------------------------------- |
| `npm run setup`    | Store credentials in Keychain          |
| `npm run auth`     | One-time Spotify OAuth authorization   |
| `npm start`        | Start the daemon                       |
| `npm run dev`      | Start with auto-reload on file changes |
| `npm run lint`     | Check code style (neostandard/ESLint)  |
| `npm run lint:fix` | Auto-fix lint issues                   |
