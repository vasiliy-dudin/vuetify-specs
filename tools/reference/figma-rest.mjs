import { existsSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const API = 'https://api.figma.com/v1'
// A local file, not committed, so that a new token works without restarting the terminal.
const ENV_FILE = join(resolve(fileURLToPath(new URL('../..', import.meta.url))), '.env')
// The branch vuetify-md3 of the Design System file: all kit work happens there.
const DEFAULT_FILE_KEY = 'gcNHAfUWogJQWRbtdQoI2c'
// Long id lists make the address too long, so images are requested in batches.
const IDS_PER_REQUEST = 50
// A request that stalls must fail, not wait for ever: a whole run hung once without any message.
const REQUEST_TIMEOUT_MS = 60_000
const ATTEMPTS = 3
// Figma asks to wait after a rate limit; a longer wait than this ends the run with a message instead.
const MAX_RETRY_AFTER_S = 60
const RETRY_DELAY_MS = 2_000
// Images are stored by Figma on a CDN, so several downloads at once are safe and much faster than one by one.
const PARALLEL_DOWNLOADS = 8
// Figma renders a batch in 5–10 s; a few batches at once keep a set of 250 variants under a minute.
const PARALLEL_BATCHES = 4
const HTTP_STATUS_HINTS = {
  400: 'Figma rejected the request: check the node IDs of the scenario.',
  403: 'Figma refused access: the token is wrong, expired, or lacks the scope file_content:read.',
  404: 'Figma did not find the file: check FIGMA_FILE_KEY.',
  429: 'Figma rate limit reached: wait a minute and run again.',
}

/** Returns the key of the file to read: FIGMA_FILE_KEY, else the kit branch. */
export function fileKey () {
  return process.env.FIGMA_FILE_KEY || DEFAULT_FILE_KEY
}

function token () {
  if (!process.env.FIGMA_TOKEN && existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
  const value = process.env.FIGMA_TOKEN
  if (!value) throw new Error(`FIGMA_TOKEN is not set. Create a personal access token in Figma (scope file_content:read) and put the line FIGMA_TOKEN=<token> in ${ENV_FILE}, or set the environment variable.`)
  return value
}

function retryAfterMs (response) {
  const seconds = Number(response.headers.get('retry-after'))
  return Number.isFinite(seconds) && seconds > 0 && seconds <= MAX_RETRY_AFTER_S ? seconds * 1000 : null
}

/** Fetches with a time limit, retrying network failures, server errors and short rate limits. Returns the response. */
async function fetchWithRetry (url, headers = {}) {
  const address = url.split('?')[0]
  for (let attempt = 1; ; attempt++) {
    const isLast = attempt === ATTEMPTS
    let response
    try {
      response = await fetch(url, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    } catch (error) {
      if (isLast) throw new Error(`No answer from ${address} after ${ATTEMPTS} attempts: ${error.message}`)
      await delay(RETRY_DELAY_MS)
      continue
    }
    const wait = response.status === 429 ? retryAfterMs(response) : response.status >= 500 ? RETRY_DELAY_MS : null
    if (response.ok || wait === null || isLast) return response
    await delay(wait)
  }
}

async function request (url) {
  const response = await fetchWithRetry(url, { 'X-Figma-Token': token() })
  if (!response.ok) throw new Error(`${HTTP_STATUS_HINTS[response.status] ?? 'Figma request failed.'} (HTTP ${response.status}, ${url.split('?')[0]})`)
  return response
}

/** Returns the node trees of the given IDs, with the components map that names the main component of each instance. */
export async function getNodes (ids) {
  const url = `${API}/files/${fileKey()}/nodes?ids=${encodeURIComponent(ids.join(','))}`
  const { nodes } = await (await request(url)).json()
  const missing = ids.filter(id => !nodes[id])
  if (missing.length) throw new Error(`Figma has no nodes ${missing.join(', ')} in file ${fileKey()}.`)
  return nodes
}

/** Returns the ID and the name of every page of the file. */
export async function getPages () {
  const { document } = await (await request(`${API}/files/${fileKey()}?depth=1`)).json()
  return document.children.map(({ id, name }) => ({ id, name: name.trim() }))
}

async function batchUrls (ids, scale) {
  const query = `ids=${encodeURIComponent(ids.join(','))}&scale=${scale}&format=png&use_absolute_bounds=true`
  const { err, images } = await (await request(`${API}/images/${fileKey()}?${query}`)).json()
  if (err) throw new Error(`Figma could not render images: ${err}`)
  return images
}

async function imageUrls (ids, scale) {
  const batches = Array.from({ length: Math.ceil(ids.length / IDS_PER_REQUEST) }, (_, index) => ids.slice(index * IDS_PER_REQUEST, (index + 1) * IDS_PER_REQUEST))
  const urls = {}
  for (let start = 0; start < batches.length; start += PARALLEL_BATCHES) {
    Object.assign(urls, ...await Promise.all(batches.slice(start, start + PARALLEL_BATCHES).map(batch => batchUrls(batch, scale))))
  }
  return urls
}

async function downloadOne (id, url, path) {
  if (!url) throw new Error(`Figma rendered no image for node ${id}: it may be hidden or empty.`)
  const response = await fetchWithRetry(url)
  if (!response.ok) throw new Error(`Download of the image of node ${id} failed (HTTP ${response.status}).`)
  writeFileSync(path, Buffer.from(await response.arrayBuffer()))
}

/** Renders the nodes as PNG and saves them. Returns the file path of each node ID. */
export async function downloadImages (ids, scale, pathOf) {
  const urls = await imageUrls(ids, scale)
  const paths = Object.fromEntries(ids.map(id => [id, pathOf(id)]))
  for (let start = 0; start < ids.length; start += PARALLEL_DOWNLOADS) {
    await Promise.all(ids.slice(start, start + PARALLEL_DOWNLOADS).map(id => downloadOne(id, urls[id], paths[id])))
  }
  return paths
}
