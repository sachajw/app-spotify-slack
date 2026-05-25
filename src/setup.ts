import readline from 'readline'
import { setSecret } from './keychain.js'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

function ask(question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, answer => resolve(answer.trim())))
}

async function main() {
  console.log('\nStoring credentials in macOS Keychain (spotify-slack-status)\n')

  const clientId = await ask('Spotify Client ID:     ')
  const clientSecret = await ask('Spotify Client Secret: ')
  const slackToken = await ask('Slack User Token:      ')

  if (!clientId || !clientSecret || !slackToken) {
    console.error('\nAll fields are required.')
    process.exit(1)
  }

  if (!slackToken.startsWith('xoxp-')) {
    console.error('\nSlack token must start with xoxp- (User OAuth Token). Check OAuth & Permissions in your Slack app.')
    process.exit(1)
  }

  setSecret('spotify_client_id', clientId)
  setSecret('spotify_client_secret', clientSecret)
  setSecret('slack_user_token', slackToken)

  console.log('\nCredentials saved to Keychain.')
  console.log('Run `npm run auth` next to authorize Spotify.\n')

  rl.close()
}

main().catch(err => {
  console.error(err.message)
  process.exit(1)
})
