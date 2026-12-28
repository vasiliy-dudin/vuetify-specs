import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { saveVariables } from './figma-variables.mjs'

// Claude Code writes every tool result of a session to a transcript here, word for word.
const PROJECTS_FOLDER = join(homedir(), '.claude', 'projects')
const MEASUREMENT_START = '{"paints"'
const VARIABLES_START = '{"variables"'
const VARIABLES_OPTION = '--variables'

function newestTranscript () {
  const files = readdirSync(PROJECTS_FOLDER, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(folder => readdirSync(join(PROJECTS_FOLDER, folder.name))
      .filter(name => name.endsWith('.jsonl'))
      .map(name => join(PROJECTS_FOLDER, folder.name, name)))
  if (!files.length) throw new Error(`No session transcript in ${PROJECTS_FOLDER}.`)
  return files.reduce((newest, file) => statSync(file).mtimeMs > statSync(newest).mtimeMs ? file : newest)
}

function collectOutputs (value, start, outputs) {
  if (typeof value === 'string') {
    if (value.startsWith(start)) outputs.push(value)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectOutputs(item, start, outputs)
  }
}

/** Returns the latest tool output in a transcript that begins with the given text. */
function latestOutput (transcript, start) {
  const outputs = []
  for (const line of readFileSync(transcript, 'utf8').split('\n')) {
    if (!line.trim()) continue
    try {
      collectOutputs(JSON.parse(line), start, outputs)
    } catch (error) {
      // A line that is still being written by the session is not JSON yet; it cannot hold a finished result.
      if (!(error instanceof SyntaxError)) throw error
    }
  }
  if (!outputs.length) throw new Error(`No output that begins with ${start} in ${transcript}.`)
  return outputs.at(-1)
}

async function main (outputFile, transcript = newestTranscript()) {
  if (!outputFile) throw new Error('Usage: node tools/reference/save-figma-output.mjs <output file, or --variables> [session transcript]')
  if (outputFile === VARIABLES_OPTION) {
    console.log(`Saved the variable table to ${await saveVariables(latestOutput(transcript, VARIABLES_START))}`)
    return
  }
  const output = latestOutput(transcript, MEASUREMENT_START)
  const { sets } = JSON.parse(output)
  writeFileSync(outputFile, output)
  console.log(`Saved ${output.length} characters to ${outputFile}: ${sets.map(set => `${set.name} (${set.variants.length})`).join(', ')}`)
}

try {
  await main(...process.argv.slice(2))
} catch (error) {
  console.error(`save-figma-output.mjs: ${error.message}`)
  process.exit(1)
}
