import { execFile } from 'child_process'

// Title and message go in as argv, never into the script text, so they can't inject AppleScript.
const SCRIPT = 'on run argv\ndisplay notification (item 2 of argv) with title (item 1 of argv) sound name "Basso"\nend run'

export function notify(title: string, message: string): void {
  execFile('osascript', ['-e', SCRIPT, title, message], (err) => {
    if (err) console.error(`[${new Date().toISOString()}] [notify] failed: ${err.message}`)
  })
}
