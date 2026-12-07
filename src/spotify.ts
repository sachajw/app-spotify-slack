import SpotifyWebApi from 'spotify-web-api-node'
import { configForAuth } from './config.js'

export class SpotifyAuthError extends Error {}

export interface CurrentTrack {
  trackName: string;
  artistName: string;
  uri: string;
}

const spotify = new SpotifyWebApi({
  clientId: configForAuth.spotifyClientId,
  clientSecret: configForAuth.spotifyClientSecret,
  redirectUri: configForAuth.spotifyRedirectUri,
  refreshToken: configForAuth.spotifyRefreshToken || undefined,
})

let tokenExpiresAt = 0

async function ensureFreshToken(): Promise<void> {
  if (Date.now() < tokenExpiresAt - 60_000) return

  try {
    const data = await spotify.refreshAccessToken()
    spotify.setAccessToken(data.body.access_token)
    tokenExpiresAt = Date.now() + data.body.expires_in * 1000
  } catch (err: unknown) {
    const status = (err as { statusCode?: number }).statusCode
    if (status === 400) {
      throw new SpotifyAuthError('Spotify refresh token expired. Run \'npm run auth\' to re-authorize.')
    }
    throw err
  }
}

export async function getCurrentTrack(): Promise<CurrentTrack | null> {
  await ensureFreshToken()

  let response: Awaited<ReturnType<typeof spotify.getMyCurrentPlayingTrack>>

  try {
    response = await spotify.getMyCurrentPlayingTrack()
  } catch (err: unknown) {
    const status = (err as { statusCode?: number }).statusCode
    if (status === 401) throw new SpotifyAuthError('Spotify auth failed. Run \'npm run auth\' to re-authorize.')
    if (status === 429) return null  // rate limited — skip tick silently
    throw err
  }

  if (response.statusCode === 204) return null

  const body = response.body
  if (!body || !body.is_playing || !body.item) return null

  const item = body.item

  if (item.type === 'episode') {
    return {
      trackName: item.name,
      artistName: (item as SpotifyApi.EpisodeObject).show.name,
      uri: item.uri,
    }
  }

  const track = item as SpotifyApi.TrackObjectFull
  return {
    trackName: track.name,
    artistName: track.artists.map(a => a.name).join(', '),
    uri: track.uri,
  }
}

export function buildAuthUrl(state: string): string {
  return spotify.createAuthorizeURL(['user-read-currently-playing'], state)
}

export async function exchangeCode(code: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const data = await spotify.authorizationCodeGrant(code)
  return {
    accessToken: data.body.access_token,
    refreshToken: data.body.refresh_token,
    expiresIn: data.body.expires_in,
  }
}

export function setAccessToken(token: string): void {
  spotify.setAccessToken(token)
}
