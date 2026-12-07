# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

macOS-only daemon that polls Spotify's "currently playing" endpoint every 30s and mirrors it to the user's Slack status (`Track — Artist` with :musical_note:), clearing the status when playback stops.

## Commands

```sh
npm run setup        # prompt for Spotify client ID/secret + Slack xoxp- user token, store in Keychain
npm run auth         # one-time Spotify OAuth: prints URL, listens on 127.0.0.1:8888/callback, saves refresh token
npm start            # run the daemon in the foreground (tsx src/daemon.ts)
npm run dev          # same, with tsx watch
npm run lint         # eslint (neostandard, ts) ; lint:fix to autofix
npx tsc --noEmit     # typecheck (no npm script for it)
```

There is no test suite and no build step: everything runs through `tsx`; `dist/` is never produced.

Running service (launchd, `KeepAlive` + `RunAtLoad`):

```sh
launchctl kickstart -k gui/$(id -u)/com.sachawharton.spotify-slack-status   # restart after code or credential changes
tail -f ~/Library/Logs/spotify-slack-status.log                             # stdout+stderr of the daemon
```

The plist lives at `~/Library/LaunchAgents/com.sachawharton.spotify-slack-status.plist` and is **not** tracked in this repo (the README says it is). It runs `~/.local/share/mise/installs/node/22/bin/node node_modules/tsx/dist/cli.mjs src/daemon.ts`.

## Architecture

- `daemon.ts` — the loop. `tick()` calls `getCurrentTrack()`, and only calls Slack when the track URI changes or playback stops (`lastTrackUri` / `statusIsSet` in memory). Errors are caught per tick and logged; the process never exits on its own, so failures only show up in the log, plus a one-shot macOS notification on `SpotifyAuthError` (re-armed after the next successful tick).
- `spotify.ts` — module-level `SpotifyWebApi` client built **once at import time** from Keychain values. `ensureFreshToken()` refreshes the access token a minute before expiry. A 400 on refresh or 401 on the playing endpoint throws `SpotifyAuthError`; 429 returns `null` (skip the tick). Also exports `buildAuthUrl`/`exchangeCode` used by `auth.ts`.
- `slack.ts` — `users.profile.set` via a user token (`xoxp-`, scope `users.profile:write`). Outbound only: no events or interactivity, so no Request URL and no Socket Mode needed. Status text is truncated to 100 chars.
- `notify.ts` — macOS notification via `osascript`; title/message are passed as argv, never interpolated into the AppleScript.
- `config.ts` / `keychain.ts` — all credentials come from macOS Keychain, service `spotify-slack-status`, accounts `spotify_client_id`, `spotify_client_secret`, `spotify_refresh_token`, `slack_user_token`, read through the `security` CLI. `config` throws if missing; `configForAuth` returns `''` (used by `spotify.ts` so `auth.ts` can import it before a refresh token exists). The only env var read is `POLL_INTERVAL_MS`.
- `auth.ts` — throwaway Express server on 127.0.0.1:8888 with state/CSRF check; exits after saving the refresh token. Spotify app redirect URI must be exactly `http://127.0.0.1:8888/callback`.

## Gotchas

- **Re-auth needs a daemon restart.** The refresh token is read once when `spotify.ts` is imported, so after `npm run auth` (or rotating any Keychain credential) run the `launchctl kickstart -k` above.
- "Spotify refresh token expired" is raised for **any** 400 from the token refresh, so it can also mean a wrong or rotated client secret (`npm run setup` to fix).
- `.env.example` and the `dotenv` dependency are leftovers: nothing loads `.env`. Credentials go in the Keychain only.
- `tsconfig.json` compiles to CommonJS, so `tsx -e "import('./src/x.ts')"` puts exports under `.default`. For a one-off script, write a temp `.ts` file with a static import and run `npx tsx` on it.
- Lint style is neostandard with `space-before-function-paren: never` (`async(req, res) =>`, `function foo()`); imports use `.js` extensions.
