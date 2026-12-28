import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// Claude Code writes every tool result of a session to a transcript here, word for word.
const PROJECTS_FOLDER = join(homedir(), '.claude', 'projects')
const OUTPUT_START = '{"paints"'

function newestTranscript () {
  const files = readdirSync(PROJECTS_FOLDER, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(folder => readdirSync(join(PROJECTS_FOLDER, folder.name))
      .filter(name => name.endsWith('.jsonl'))
      .map(name => join(PROJECTS_FOLDER, folder.name, name)))
  if (!files.length) throw new Error(`No session transcript in ${PROJECTS_FOLDER}.`)
  return files.reduce((newest, file) => statSync(file).mtimeMs > statSync(newest).mtimeMs ? file : newest)
}

function collectOutputs (value, outputs) {
  if (typeof value === 'string') {
    if (value.startsWith(OUTPUT_START)) outputs.push(value)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectOutputs(item, outputs)
  }
}

/** Returns the latest output of figma-measure.js in a transcript. */
function latestOutput (transcript) {
  const outputs = []
  for (const line of readFileSync(transcript, 'utf8').split('\n')) {
    if (!line.trim()) continue
    try {
      collectOutputs(JSON.parse(line), outputs)
    } catch (error) {
      // A line that is still being written by the session is not JSON yet; it cannot hold a finished result.
      if (!(error instanceof SyntaxError)) throw error
    }
  }
  if (!outputs.length) throw new Error(`No output of figma-measure.js in ${transcript}.`)
  return outputs.at(-1)
}

function main (outputFile, transcript = newestTranscript()) {
  if (!outputFile) throw new Error('Usage: node tools/reference/save-figma-output.mjs <output file> [session transcript]')
  const output = latestOutput(transcript)
  const { sets } = JSON.parse(output)
  writeFileSync(outputFile, output)
  console.log(`Saved ${output.length} characters to ${outputFile}: ${sets.map(set => `${set.name} (${set.variants.length})`).join(', ')}`)
}

try {
  main(...process.argv.slice(2))
} catch (error) {
  console.error(`save-figma-output.mjs: ${error.message}`)
  process.exit(1)
}
