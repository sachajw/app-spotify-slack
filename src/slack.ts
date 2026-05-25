import { WebClient } from '@slack/web-api';
import { config } from './config.js';

const slack = new WebClient(config.slackUserToken);

export async function setStatus(text: string, emoji: string): Promise<void> {
  await slack.users.profile.set({
    profile: {
      status_text:       text,
      status_emoji:      emoji,
      status_expiration: 0,
    },
  });
}

export async function clearStatus(): Promise<void> {
  await setStatus('', '');
}

export function formatStatusText(trackName: string, artistName: string): string {
  const text = `${trackName} — ${artistName}`;
  if (text.length <= 100) return text;
  return text.slice(0, 97) + '...';
}
