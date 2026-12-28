/** Describes a list of variants by the axis values they share, for example "state: disabled; 12 of 90". */
export function describeVariants (variants, allVariants) {
  const parts = Object.keys(allVariants[0]).flatMap(axis => {
    const values = [...new Set(variants.map(axes => axes[axis]))]
    const allValues = new Set(allVariants.map(axes => axes[axis]))
    return values.length === allValues.size ? [] : [`${axis}: ${values.join(', ')}`]
  })
  const total = new Set(allVariants.map(axes => JSON.stringify(axes))).size
  return parts.join('; ') || (variants.length === total ? 'all' : 'no common property')
}

// Colours differ for every value of the "color" axis, so such rows are joined and show one example.
function groupKey ({ property, isColor, expected, actual }, theme, { color, ...otherAxes }) {
  return JSON.stringify(isColor ? [property, theme, otherAxes] : [property, theme, expected, actual])
}

function groupDifferences (results) {
  const groups = new Map()
  for (const { theme, axes, differences } of results) {
    for (const difference of differences) {
      const key = groupKey(difference, theme, axes)
      if (!groups.has(key)) groups.set(key, { ...difference, theme, variants: [] })
      groups.get(key).variants.push(axes)
    }
  }
  return mergeThemes([...groups.values()])
}

function mergeThemes (groups) {
  const merged = new Map()
  for (const group of groups) {
    const values = group.isColor ? [] : [group.expected, group.actual]
    const key = JSON.stringify([group.property, values, group.variants])
    const existing = merged.get(key)
    if (existing) existing.theme = 'both'
    else merged.set(key, { ...group })
  }
  return [...merged.values()]
}

/** Returns a Markdown table. */
export function table (headers, rows) {
  return [headers, headers.map(() => '---'), ...rows].map(row => `| ${row.join(' | ')} |`).join('\n')
}

function differencesTable (results) {
  const allVariants = results.map(result => result.axes)
  const rows = groupDifferences(results).map(({ property, isColor, theme, expected, actual, variants }) => {
    const example = isColor && variants.length > 1 ? 'for example ' : ''
    return [property, example + expected, example + actual, theme, describeVariants(variants, allVariants), variants.length]
  })
  return rows.length ? table(['Property', 'Vuetify', 'Figma', 'Theme', 'Where', 'Variants'], rows) : 'No differences.'
}

/** Returns the Markdown report of one component set. */
export function setReport ({ name, nodeId, results, missing, unknown, issues }) {
  const failed = new Set(results.filter(result => result.differences.length).map(result => JSON.stringify(result.axes)))
  const total = new Set(results.map(result => JSON.stringify(result.axes))).size
  return [
    `## ${name}${nodeId ? ` (${nodeId})` : ''}`,
    `Variants without differences: ${total - failed.size} of ${total}.`,
    '### Differences', differencesTable(results),
    '### In Vuetify, missing in Figma', missing.length ? missing.map(item => `- ${item}`).join('\n') : 'None.',
    '### In Figma, unknown to the scenario', unknown.length ? unknown.map(item => `- ${item}`).join('\n') : 'None.',
    '### Binding problems', Object.entries(issues).map(([text, count]) => `- ${text} (${count})`).join('\n') || 'None.',
  ].join('\n\n')
}
