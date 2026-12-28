import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createJiti } from 'jiti'
import { parseColor } from './colour.mjs'
import { TOKENS_REPOSITORY } from './paths.mjs'

const MODES = { light: 'Light', dark: 'Dark' }
const MAX_CHANNEL = 255
const CHANNEL_STEP = 15
// Vuetify doubles the state layers of colours below this luminance (composables/theme.js). A marker keeps the side of its
// colour, or the formulas of the tokens, which are written for the real colours, would not fit any more.
const LUMINANCE_LIMIT = 0.18
const LUMINANCE_MARGIN = 0.05
// Every opacity gets its own value, so that hover and pressed, or focus and activated, can be told apart.
// The doubled state opacities differ from all the others too, because Vuetify doubles them on dark colours.
const OPACITY_MARKERS = {
  'idle-opacity': 0.04, 'border-opacity': 0.06, 'hover-opacity': 0.11, 'selected-opacity': 0.15, 'focus-opacity': 0.19,
  'activated-opacity': 0.25, 'pressed-opacity': 0.33, 'dragged-opacity': 0.45, 'disabled-opacity': 0.56,
  'medium-emphasis-opacity': 0.8, 'high-emphasis-opacity': 0.95,
}
// D12 in the kit's docs 08: text/* is black or white on purpose. Here it takes the meaning it stands for.
const ACCEPTED_MEANINGS = {
  primary: 'alpha({schemes.on-surface}, {vuetify-variables.high-emphasis-opacity})',
  secondary: 'alpha({schemes.on-surface}, {vuetify-variables.medium-emphasis-opacity})',
  disabled: 'alpha({schemes.on-surface}, {vuetify-variables.disabled-opacity})',
}
const PERCENT = 100

const COLOR_TEXT = /^(#[\da-f]{6}|rgba?\([\d.]+)/i
const HEX_COLOR = /^#(..)(..)(..)(..)?$/

function parseToken (text) {
  const [, ...channels] = text.match(HEX_COLOR) ?? []
  if (!channels.length) return parseColor(text)
  const [red, green, blue, alpha = 'ff'] = channels.map(channel => channel ?? 'ff')
  return { rgb: [red, green, blue].map(channel => parseInt(channel, 16)), a: parseInt(alpha, 16) / MAX_CHANNEL }
}

function luminance (rgb) {
  const [red, green, blue] = rgb.map(channel => channel / MAX_CHANNEL).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const distance = (first, second) => Math.max(...first.map((channel, index) => Math.abs(channel - second[index])))
const hex = rgb => '#' + rgb.map(channel => channel.toString(16).padStart(2, '0')).join('')

function colorGrid () {
  const steps = Array.from({ length: Math.floor(MAX_CHANNEL / CHANNEL_STEP) + 1 }, (_, index) => index * CHANNEL_STEP)
  const colors = steps.flatMap(red => steps.flatMap(green => steps.map(blue => [red, green, blue])))
  return colors.map(rgb => ({ rgb, luminance: luminance(rgb) })).filter(color => Math.abs(color.luminance - LUMINANCE_LIMIT) > LUMINANCE_MARGIN)
}

/** Lists the colours that tokens hold as plain values. A marker equal to one of them would let a wrong variable pass. */
function writtenColorsOf (group) {
  return Object.values(group).flatMap(item => item.$value === undefined
    ? (item && typeof item === 'object' ? writtenColorsOf(item) : [])
    : Object.values(typeof item.$value === 'object' ? item.$value : [item.$value]).filter(value => COLOR_TEXT.test(value)).map(value => parseToken(value).rgb))
}

/** Returns a function that gives each colour a marker on the same side of the luminance limit, as far as possible from the earlier ones. */
function createPicker (writtenColors) {
  const free = colorGrid().map(color => ({ ...color, nearest: Math.min(...writtenColors.map(written => distance(color.rgb, written))) }))
  return original => {
    const isLight = luminance(original) > LUMINANCE_LIMIT
    const best = free.filter(color => (color.luminance > LUMINANCE_LIMIT) === isLight).reduce((first, second) => second.nearest > first.nearest ? second : first)
    for (const color of free) color.nearest = Math.min(color.nearest, distance(color.rgb, best.rgb))
    return hex(best.rgb)
  }
}

const isFormula = value => String(value).includes('(') && String(value).includes('{')

/** Replaces the values of the theme with markers. A formula stays: it must give the same result from the new values. */
function markTokens (tokens, resolve) {
  const { schemes, text, 'vuetify-variables': variables } = tokens.Theme
  const marked = structuredClone(tokens)
  const writtenColors = Object.values(tokens).flatMap(writtenColorsOf)
  for (const mode of Object.values(MODES)) {
    const pick = createPicker(writtenColors)
    const colors = [...Object.keys(schemes).map(name => ['schemes', name]), ['vuetify-variables', 'border-color']]
    for (const [group, name] of colors) {
      if (isFormula(tokens.Theme[group][name].$value[mode])) continue
      marked.Theme[group][name].$value[mode] = pick(resolve(`${group}.${name}`, mode).rgb)
    }
    for (const [name, value] of Object.entries(OPACITY_MARKERS)) if (variables[name]) marked.Theme['vuetify-variables'][name].$value[mode] = value
    for (const [name, formula] of Object.entries(ACCEPTED_MEANINGS)) if (text[name]) marked.Theme.text[name].$value[mode] = formula
  }
  return marked
}

/** Reads the design tokens with the resolver of their own repository, so the formulas are computed as in Figma. */
async function createResolver () {
  const jiti = createJiti(import.meta.url)
  const core = join(TOKENS_REPOSITORY, 'scripts/vuetify-theme/core')
  const { createTokenMap } = await jiti.import(join(core, 'tokenUtils.ts'))
  const { resolveToken } = await jiti.import(join(core, 'resolver.ts'))
  return tokens => {
    const map = createTokenMap(tokens)
    const resolve = (path, mode) => {
      const result = resolveToken(path, mode, map)
      if (result.isAlias) return resolve(result.targetPath, mode)
      const { value } = result
      if (typeof value === 'object') return { rgb: [value.r, value.g, value.b].map(channel => channel * MAX_CHANNEL), a: value.a }
      return COLOR_TEXT.test(value) ? parseToken(value) : value
    }
    return { resolve, has: path => map.has(path) }
  }
}

function buildThemes (tokens, resolve) {
  const cssValue = value => value?.rgb ? `rgba(${value.rgb.map(Math.round).join(', ')}, ${value.a})` : value
  const section = (group, mode) => Object.fromEntries(Object.keys(tokens.Theme[group]).map(name => {
    const value = resolve(`${group}.${name}`, mode)
    return [name, value.a === 1 ? hex(value.rgb.map(Math.round)) : cssValue(value)]
  }))
  return Object.fromEntries(Object.entries(MODES).map(([theme, mode]) => [theme, { dark: theme === 'dark', colors: section('schemes', mode), variables: section('vuetify-variables', mode) }]))
}

/**
 * Returns a theme in which every colour role and every opacity has a value of its own, and the value of any Figma variable in it.
 * Two variables that look the same in the real theme differ here, so only the right one still matches Vuetify.
 */
export async function loadMarkerTheme () {
  const tokens = JSON.parse(readFileSync(join(TOKENS_REPOSITORY, 'dist/tokens.json'), 'utf8'))
  const createTokens = await createResolver()
  const marked = markTokens(tokens, createTokens(tokens).resolve)
  const { resolve, has } = createTokens(marked)
  const pathOf = variable => variable.replaceAll('/', '.')
  return {
    themes: buildThemes(marked, resolve),
    /** Returns the marker colour of a Figma variable, its number for an opacity in percent as 0–1, or null when the tokens do not have it. */
    valueOf (variable, theme) {
      if (!has(pathOf(variable))) return null
      const value = resolve(pathOf(variable), MODES[theme])
      return typeof value === 'number' ? value / PERCENT : value
    },
  }
}
