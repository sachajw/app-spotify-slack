import crypto from 'crypto'
import express from 'express'
import { buildAuthUrl, exchangeCode, setAccessToken } from './spotify.js'
import { setSecret } from './keychain.js'

const PORT = 8888
const state = crypto.randomBytes(16).toString('hex')
const authUrl = buildAuthUrl(state)

console.log('\nOpen this URL in your browser to authorize Spotify:\n')
console.log(authUrl)
console.log('\nWaiting for Spotify to redirect back...\n')

const app = express()

app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  next()
})

app.get('/callback', async(req, res) => {
  if (!req.query['code'] && !req.query['error']) {
    res.status(204).end()
    return
  }

  if (req.query['error']) {
    res.send('Authorization denied. You can close this tab.')
    console.error('\nAuthorization was denied.')
    setTimeout(() => process.exit(1), 500)
    return
  }

  if (req.query['state'] !== state) {
    res.status(400).send('State mismatch. Possible CSRF. Please try again.')
    setTimeout(() => process.exit(1), 500)
    return
  }

  const code = req.query['code']
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]+$/.test(code)) {
    res.status(400).send('Invalid authorization code.')
    setTimeout(() => process.exit(1), 500)
    return
  }

  try {
    const tokens = await Promise.race([
      exchangeCode(code),
      new Promise<never>((_resolve, reject) =>
        setTimeout(() => reject(new Error('Token exchange timed out')), 10_000)
      ),
    ])
    setAccessToken(tokens.accessToken)
    setSecret('spotify_refresh_token', tokens.refreshToken)

    console.log('Refresh token saved to Keychain.')
    console.log('Run `npm start` to start the daemon.\n')

    res.send('<html><body><h2>Authentication successful!</h2><p>You can close this tab and return to your terminal.</p></body></html>')
    setTimeout(() => process.exit(0), 500)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('Token exchange failed:', message)
    res.status(500).send('Token exchange failed. Check your terminal.')
    setTimeout(() => process.exit(1), 500)
  }
})

const server = app.listen(PORT, '127.0.0.1')
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Run: kill $(lsof -ti :${PORT})`)
    process.exit(1)
  }
  throw err
})
