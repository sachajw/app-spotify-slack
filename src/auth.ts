import crypto from 'crypto';
import express from 'express';
import { buildAuthUrl, exchangeCode, setAccessToken } from './spotify.js';
import { setSecret } from './keychain.js';

const PORT = 8888;
const state = crypto.randomBytes(16).toString('hex');
const authUrl = buildAuthUrl(state);

console.log('\nOpen this URL in your browser to authorize Spotify:\n');
console.log(authUrl);
console.log('\nWaiting for Spotify to redirect back...\n');

const app = express();

app.get('/callback', async (req, res) => {
  if (!req.query['code'] && !req.query['error']) {
    res.status(204).end();
    return;
  }

  if (req.query['error']) {
    res.send('Authorization denied. You can close this tab.');
    console.error('\nAuthorization was denied.');
    setTimeout(() => process.exit(1), 500);
    return;
  }

  if (req.query['state'] !== state) {
    res.status(400).send('State mismatch. Possible CSRF. Please try again.');
    setTimeout(() => process.exit(1), 500);
    return;
  }

  const code = req.query['code'] as string;

  try {
    const tokens = await exchangeCode(code);
    setAccessToken(tokens.accessToken);
    setSecret('spotify_refresh_token', tokens.refreshToken);

    console.log('Refresh token saved to Keychain.');
    console.log('Run `npm start` to start the daemon.\n');

    res.send('<html><body><h2>Authentication successful!</h2><p>You can close this tab and return to your terminal.</p></body></html>');
    setTimeout(() => process.exit(0), 500);
  } catch (err) {
    console.error('Token exchange failed:', err);
    res.status(500).send('Token exchange failed. Check your terminal.');
    setTimeout(() => process.exit(1), 500);
  }
});

app.listen(PORT, '127.0.0.1');
