import { collectIssues } from './figma-issues.mjs'
import { getNodes, getPages } from './figma-rest.mjs'
import { loadVariables } from './figma-variables.mjs'
import { table } from './report.mjs'

// Figma limits the number of requests per minute, not their size, so several pages share one request.
const PAGES_PER_REQUEST = 8
const SEPARATOR_PAGE = /^(●|-+$)/
const COMPONENT_TYPES = ['COMPONENT_SET', 'COMPONENT']
const NOT_A_PROBLEM = /^not compared/
// "deleted or external variable on fills: Label" → the problem, without the layer.
const problemOf = issue => issue.slice(0, issue.indexOf(': '))

function findComponents (node) {
  return COMPONENT_TYPES.includes(node.type) ? [node] : (node.children ?? []).flatMap(findComponents)
}

function auditComponent (component, variables, styles) {
  const variants = component.type === 'COMPONENT_SET' ? component.children : [component]
  const problems = {}
  for (const [issue, count] of Object.entries(collectIssues(component, variants, variables, styles))) {
    if (!NOT_A_PROBLEM.test(issue)) problems[problemOf(issue)] = (problems[problemOf(issue)] ?? 0) + count
  }
  return Object.entries(problems)
}

function auditPage (page, { document, styles }, variables, filter) {
  return findComponents(document).flatMap(component => auditComponent(component, variables, styles)
    .filter(([problem]) => problem.includes(filter))
    .map(([problem, count]) => [page.name, `${component.name.trim()} (${component.id})`, problem, count]))
}

/** Audits every component of the file. filter keeps the problems that contain it, such as "shadow". */
async function main (filter = '') {
  const variables = loadVariables()
  const pages = (await getPages()).filter(({ name }) => !SEPARATOR_PAGE.test(name))
  const batches = Array.from({ length: Math.ceil(pages.length / PAGES_PER_REQUEST) }, (_, index) => pages.slice(index * PAGES_PER_REQUEST, (index + 1) * PAGES_PER_REQUEST))
  const answers = await Promise.all(batches.map(batch => getNodes(batch.map(({ id }) => id))))
  const nodes = Object.assign({}, ...answers)
  const rows = pages.flatMap(page => auditPage(page, nodes[page.id], variables, filter))
  console.log(`Components with problems: ${new Set(rows.map(([, component]) => component)).size}.\n\n${table(['Page', 'Component', 'Problem', 'Layers'], rows)}`)
}

main(process.argv[2]).catch(error => {
  console.error(`audit.mjs: ${error.message}`)
  process.exit(1)
})
