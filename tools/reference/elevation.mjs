import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import { VUETIFY_PACKAGE } from './paths.mjs'

const LEVEL_CLASS = /^\.elevation-(\d)$/
const LENGTHS = /(?:-?[\d.]+(?:px)? ){4}/g
// elevation/0 has no style in Figma: a component without a shadow has none.
const CURRENT_STYLE = /^elevation\/[1-5]$/

const geometryOf = value => (value.match(LENGTHS) ?? []).map(lengths => lengths.trim().split(' ').map(parseFloat).join(' ')).join(' + ')

/** Returns a function that names the elevation level of a box-shadow of Vuetify, such as elevation/5, or null for another shadow. */
export function createElevationNamer () {
  const levels = new Map()
  postcss.parse(readFileSync(join(VUETIFY_PACKAGE, 'dist/vuetify.css'), 'utf8')).walkRules(LEVEL_CLASS, rule => {
    rule.walkDecls('box-shadow', ({ value }) => levels.set(geometryOf(value), `elevation/${rule.selector.match(LEVEL_CLASS)[1]}`))
  })
  return value => levels.get(geometryOf(value)) ?? null
}

/** Returns what is wrong with the shadow of a Figma layer, or null. styles is the map of styles that REST gives with the nodes. */
export function findShadowProblem ({ effects = [], styles: used = {} }, styles) {
  const drawn = effects.filter(effect => effect.visible !== false && effect.type.endsWith('_SHADOW'))
  if (!drawn.length) return null
  const name = styles[used.effect]?.name
  if (!name) return 'shadow without a style'
  if (!CURRENT_STYLE.test(name)) return `old shadow style ${name}`
  return drawn.some(effect => !effect.boundVariables?.color) ? 'shadow colour without variable' : null
}
