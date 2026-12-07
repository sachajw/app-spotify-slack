import { getCurrentTrack, SpotifyAuthError } from './spotify.js'
import { notify } from './notify.js'
import { setStatus, clearStatus, formatStatusText } from './slack.js'
import { config } from './config.js'

let lastTrackUri: string | null = null
let statusIsSet = false
let consecutiveErrors = 0
let authAlertSent = false

function log(level: 'info' | 'warn' | 'error', message: string): void {
  const ts = new Date().toISOString()
  if (level === 'error') console.error(`[${ts}] ${message}`)
  else if (level === 'warn') console.warn(`[${ts}] ${message}`)
  else console.log(`[${ts}] ${message}`)
}

async function tick(): Promise<void> {
  try {
    const track = await getCurrentTrack()

    if (track !== null) {
      if (track.uri !== lastTrackUri) {
        const text = formatStatusText(track.trackName, track.artistName)
        await setStatus(text, ':musical_note:')
        log('info', `[status] Set: ${text}`)
        lastTrackUri = track.uri
        statusIsSet = true
      }
    } else {
      if (statusIsSet) {
        await clearStatus()
        log('info', '[status] Cleared (nothing playing)')
        lastTrackUri = null
        statusIsSet = false
      }
    }

    consecutiveErrors = 0
    authAlertSent = false
  } catch (err) {
    consecutiveErrors++
    const message = err instanceof Error ? err.message : String(err)
    log('error', `[daemon] tick failed (${consecutiveErrors} in a row): ${message}`)
    if (err instanceof SpotifyAuthError && !authAlertSent) {
      notify('Spotify → Slack status stopped', 'Spotify token expired. Run npm run auth, then restart the daemon.')
      authAlertSent = true
    }
    if (consecutiveErrors === 5) {
      log('error', '[daemon] 5 consecutive errors — check credentials or network')
    }
  }
}

log('info', `Spotify → Slack daemon started. Polling every ${config.pollIntervalMs}ms.`)

tick()
setInterval(tick, config.pollIntervalMs)

process.on('SIGINT', () => { log('info', 'Shutting down.'); process.exit(0) })
process.on('SIGTERM', () => { log('info', 'Shutting down.'); process.exit(0) })
