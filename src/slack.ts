import { WebClient } from '@slack/web-api'
import { config } from './config.js'

const slack = new WebClient(config.slackUserToken)

export async function setStatus(text: string, emoji: string): Promise<void> {
  try {
    await slack.users.profile.set({
      profile: {
        status_text: text,
        status_emoji: emoji,
        status_expiration: 0,
      },
    })
  } catch (err: unknown) {
    const code = (err as { data?: { error?: string } }).data?.error
    if (code === 'token_revoked' || code === 'invalid_auth') {
      throw new Error('Slack token invalid. Run \'npm run setup\' to update it.')
    }
    if (code === 'ratelimited') {
      console.warn('[slack] Rate limited, skipping status update')
      return
    }
    throw err
  }
}

export async function clearStatus(): Promise<void> {
  await setStatus('', '')
}

export function formatStatusText(trackName: string, artistName: string): string {
  const text = `${trackName} — ${artistName}`
  if (text.length <= 100) return text
  return text.slice(0, 97) + '...'
}
