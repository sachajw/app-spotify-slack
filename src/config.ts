import { getSecret, tryGetSecret } from './keychain.js';

export const configForAuth = {
  get spotifyClientId()     { return getSecret('spotify_client_id'); },
  get spotifyClientSecret() { return getSecret('spotify_client_secret'); },
  get spotifyRedirectUri()  { return 'http://127.0.0.1:8888/callback'; },
  get spotifyRefreshToken() { return tryGetSecret('spotify_refresh_token'); },
  get slackUserToken()      { return tryGetSecret('slack_user_token'); },
  get pollIntervalMs()      { return parseInt(process.env['POLL_INTERVAL_MS'] ?? '30000', 10); },
};

export const config = {
  get spotifyClientId()     { return getSecret('spotify_client_id'); },
  get spotifyClientSecret() { return getSecret('spotify_client_secret'); },
  get spotifyRedirectUri()  { return 'http://127.0.0.1:8888/callback'; },
  get spotifyRefreshToken() { return getSecret('spotify_refresh_token'); },
  get slackUserToken()      { return getSecret('slack_user_token'); },
  get pollIntervalMs()      { return parseInt(process.env['POLL_INTERVAL_MS'] ?? '30000', 10); },
};
