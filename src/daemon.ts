import { getCurrentTrack } from './spotify.js';
import { setStatus, clearStatus, formatStatusText } from './slack.js';
import { config } from './config.js';

let lastTrackUri: string | null = null;
let statusIsSet = false;

async function tick(): Promise<void> {
  try {
    const track = await getCurrentTrack();

    if (track !== null) {
      if (track.uri !== lastTrackUri) {
        const text = formatStatusText(track.trackName, track.artistName);
        await setStatus(text, ':musical_note:');
        console.log(`[status] Set: ${text}`);
        lastTrackUri = track.uri;
        statusIsSet = true;
      }
    } else {
      if (statusIsSet) {
        await clearStatus();
        console.log('[status] Cleared (nothing playing)');
        lastTrackUri = null;
        statusIsSet = false;
      }
    }
  } catch (err) {
    console.error('[daemon] Error in tick:', err);
  }
}

console.log(`Spotify → Slack daemon started. Polling every ${config.pollIntervalMs}ms.`);

tick();
setInterval(tick, config.pollIntervalMs);

process.on('SIGINT', () => {
  console.log('\nShutting down.');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down.');
  process.exit(0);
});
