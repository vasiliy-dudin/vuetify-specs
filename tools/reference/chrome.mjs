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
// No single browser command may take longer: a crashed or stuck page must end the run with a message, not hang it.
const COMMAND_TIMEOUT_MS = 180_000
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
    // The browser writes its port before it answers on it, longer so when several browsers start at once: waitFor asks again.
    const response = await fetch(`http://127.0.0.1:${port}/json/list`).catch(() => null)
    const targets = response ? await response.json() : []
    return targets.find(target => target.type === 'page')?.webSocketDebuggerUrl
  }, 'page')
}

function openSession (socket) {
  const pending = new Map()
  let lastId = 0
  const settle = (id, settleRequest) => {
    const request = pending.get(id)
    if (!request) return
    pending.delete(id)
    clearTimeout(request.timer)
    settleRequest(request)
  }
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data)
    settle(id, request => error ? request.reject(new Error(`Browser: ${request.method}: ${error.message}`)) : request.resolve(result))
  })
  // Without this a closed connection would leave every waiting command unanswered for ever.
  socket.addEventListener('close', () => {
    for (const id of [...pending.keys()]) settle(id, request => request.reject(new Error(`Browser: connection closed during ${request.method}.`)))
  })
  return (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++lastId
    const timer = setTimeout(() => settle(id, request => request.reject(new Error(`Browser: ${method} took longer than ${COMMAND_TIMEOUT_MS / 1000} s.`))), COMMAND_TIMEOUT_MS)
    pending.set(id, { method, resolve, reject, timer })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

async function stop (process, profile) {
  if (process.exitCode === null) {
    const exited = new Promise(resolve => process.once('exit', resolve))
    process.kill()
    await exited
  }
  // Windows can hold files of the closed browser for a while. A folder left in the temporary folder must not cost the result.
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: START_INTERVAL_MS })
  } catch (error) {
    console.error(`Browser: could not remove the temporary profile ${profile}: ${error.code}`)
  }
}

/** Starts a headless browser with an empty temporary profile, runs the task and always closes the browser. */
export async function withBrowser (task) {
  const executable = BROWSER_PATHS.find(path => path && existsSync(path))
  if (!executable) throw new Error('Browser: Chrome or Edge not found. Set CHROME_PATH.')
  const profile = mkdtempSync(join(tmpdir(), 'vuetify-reference-'))
  const process = spawn(executable, [...FLAGS, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
  // If the script exits early, for example at its time limit, the browser must not be left running.
  const killOnExit = () => process.kill()
  globalThis.process.once('exit', killOnExit)
  try {
    const socket = new WebSocket(await findPageSocket(profile))
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', () => reject(new Error('Browser: connection failed.')), { once: true })
    })
    return await task(openSession(socket))
  } finally {
    globalThis.process.off('exit', killOnExit)
    await stop(process, profile)
  }
}

/** Evaluates an expression in the page and returns its value. */
export async function evaluate (send, expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) throw new Error(`Page: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`)
  return result.value
}
