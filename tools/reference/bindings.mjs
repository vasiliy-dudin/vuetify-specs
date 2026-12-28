import { findShadowProblem } from './elevation.mjs'
import { variantAxes } from './figma-json.mjs'
import { collectFigmaPaints } from './figma-paints.mjs'
import { getNodes } from './figma-rest.mjs'
import { loadVariables } from './figma-variables.mjs'
import { describeVariants, table } from './report.mjs'
import { findWrongPurpose } from './variable-purpose.mjs'

const COLOR_NAMES = /(primary|secondary|tertiary|info|success|warning|error)(?=$|\/)/g
const KIND_NAMES = { area: 'fill', line: 'stroke', content: 'text or icon', shadow: 'shadow' }

function describePaint ({ kind, layer, variable }, variant, tokenGroups, byId) {
  if (!variable) return { variable: 'none', remark: 'colour without variable', kind, layer }
  const name = byId.get(variable)?.name
  if (!name) return { variable: 'none', remark: 'deleted or external variable', kind, layer }
  // text/primary names an emphasis, not a colour.
  const shortName = name.startsWith('text/') ? name : name.replace(COLOR_NAMES, '<color>')
  const purpose = findWrongPurpose(name, { kind, layer }, tokenGroups)
  return { variable: shortName, remark: purpose ? `look: ${purpose}` : '', kind, layer: layer === variant.name ? 'the component' : layer }
}

/** Lists the shadows of a variant with the names of their effect styles. */
function collectShadows (node, variant, styles) {
  if (node.visible === false) return []
  const nested = (node.children ?? []).flatMap(child => collectShadows(child, variant, styles))
  if (!node.effects?.some(effect => effect.visible !== false && effect.type.endsWith('_SHADOW'))) return nested
  return [{ kind: 'shadow', layer: node === variant ? 'the component' : node.name, variable: styles[node.styles?.effect]?.name ?? 'none', remark: findShadowProblem(node, styles) ?? '' }, ...nested]
}

function setReport ({ document, styles }, tokenGroups, byId) {
  const variants = document.type === 'COMPONENT_SET' ? document.children : [document]
  const rows = variants.flatMap(variant => [
    ...collectFigmaPaints(variant, ['Focus']).map(paint => describePaint(paint, variant, tokenGroups, byId)),
    ...collectShadows(variant, variant, styles),
  ].map(row => ({ axes: variantAxes(variant), ...row })))
  const groups = Map.groupBy(rows, ({ kind, layer, variable, remark }) => JSON.stringify([kind, layer, variable, remark]))
  const allAxes = variants.map(variantAxes)
  return [`## ${document.name} (${document.id})`, table(['Place', 'Variable or style', 'Remark', 'Where'], [...groups.values()].map(items => {
    const [{ kind, layer, variable, remark }] = items
    const axes = [...new Map(items.map(item => [JSON.stringify(item.axes), item.axes])).values()]
    return [`${KIND_NAMES[kind]} of ${layer}`, variable, remark, describeVariants(axes, allAxes)]
  }))].join('\n\n')
}

async function main (args) {
  const nodeIds = args.filter(argument => argument.includes(':'))
  const tokenGroups = args.filter(argument => !argument.includes(':'))
  if (!nodeIds.length) throw new Error('Usage: node tools/reference/bindings.mjs <node ID> ... [token group of the component, such as badge]')
  const { byId } = loadVariables()
  const nodes = await getNodes(nodeIds)
  console.log(nodeIds.map(id => setReport(nodes[id], tokenGroups, byId)).join('\n\n'))
}

main(process.argv.slice(2)).catch(error => {
  console.error(`bindings.mjs: ${error.message}`)
  process.exit(1)
})
