import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const BROWSER_PATHS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const START_ATTEMPTS = 100
const START_INTERVAL_MS = 100
const FLAGS = [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--allow-file-access-from-files',
  '--force-color-profile=srgb',
  '--remote-debugging-port=0',
  '--window-size=1280,900',
]

async function waitFor (read, description) {
  for (let attempt = 0; attempt < START_ATTEMPTS; attempt++) {
    const value = await read()
    if (value) return value
    await delay(START_INTERVAL_MS)
  }
  throw new Error(`Browser: ${description} did not appear in time.`)
}

async function findPageSocket (profile) {
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(() => existsSync(portFile) && readFileSync(portFile, 'utf8').split('\n')[0], 'debugging port')
  return waitFor(async () => {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    return targets.find(target => target.type === 'page')?.webSocketDebuggerUrl
  }, 'page')
}

function openSession (socket) {
  const pending = new Map()
  let lastId = 0
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data)
    const request = pending.get(id)
    if (!request) return
    pending.delete(id)
    error ? request.reject(new Error(`Browser: ${request.method}: ${error.message}`)) : request.resolve(result)
  })
  return (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++lastId
    pending.set(id, { method, resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

async function stop (process, profile) {
  if (process.exitCode === null) {
    const exited = new Promise(resolve => process.once('exit', resolve))
    process.kill()
    await exited
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: START_INTERVAL_MS })
}

/** Starts a headless browser with an empty temporary profile, runs the task and always closes the browser. */
export async function withBrowser (task) {
  const executable = BROWSER_PATHS.find(path => path && existsSync(path))
  if (!executable) throw new Error('Browser: Chrome or Edge not found. Set CHROME_PATH.')
  const profile = mkdtempSync(join(tmpdir(), 'vuetify-reference-'))
  const process = spawn(executable, [...FLAGS, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
  try {
    const socket = new WebSocket(await findPageSocket(profile))
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', () => reject(new Error('Browser: connection failed.')), { once: true })
    })
    return await task(openSession(socket))
  } finally {
    await stop(process, profile)
  }
}

/** Evaluates an expression in the page and returns its value. */
export async function evaluate (send, expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) throw new Error(`Page: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`)
  return result.value
}
