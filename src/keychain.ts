import { execFileSync } from 'child_process';

const SERVICE = 'spotify-slack-status';

export function getSecret(account: string): string {
  try {
    return execFileSync('security', ['find-generic-password', '-s', SERVICE, '-a', account, '-w'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    throw new Error(`Credential not found in Keychain: ${account}. Run 'npm run setup' first.`);
  }
}

export function tryGetSecret(account: string): string {
  try {
    return getSecret(account);
  } catch {
    return '';
  }
}

export function setSecret(account: string, value: string): void {
  try {
    execFileSync('security', ['delete-generic-password', '-s', SERVICE, '-a', account], {
      stdio: 'ignore',
    });
  } catch {
    // not found — that's fine
  }
  execFileSync('security', ['add-generic-password', '-s', SERVICE, '-a', account, '-w', value]);
}
