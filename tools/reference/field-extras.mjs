const TONAL_REASON = 'the background of tonal in the kit; Vuetify draws the track with the colour of the text at the opacity written in VProgressLinear'
const COVER_REASON = 'Vuetify hides the line of the field during loading; in Figma the background of Loader covers it'
const LINE_VARIABLES = ['input/filled/border', 'input/filled/border-hover', 'input/filled/border-focus', 'input/filled/border-disabled', 'schemes/error']
const LOADER_REASONS = {
  acceptedVariables: Object.fromEntries(['Track', 'Buffer'].flatMap(layer => ['default', 'error', 'on-surface-variant'].map(role => [`fill of ${layer}: tonal/${role}`, TONAL_REASON]))),
  figmaOnlyVariables: {
    'fill of Loader: schemes/surface': COVER_REASON,
    ...Object.fromEntries(LINE_VARIABLES.map(name => [`stroke of Input: ${name}`, COVER_REASON])),
  },
}

/** Returns the scenario with the prefix, the suffix and the loading line of a text field, built on the scenario of the field. */
export function extrasOf (field, { name, setId, axes, matrix, values }) {
  const target = { axes, variablesOf: setId }
  return {
    ...field,
    virtualAxes: { ...field.virtualAxes, content: { affix: { prefix: 'Prefix', suffix: 'Suffix' }, loading: { loading: true } } },
    defaults: { ...field.defaults, content: 'affix' },
    matrices: [
      { ...matrix, value: ['value'], content: ['affix'] },
      // The line stands at the bottom in every density, so one density is enough.
      { ...matrix, density: ['default'], value: values, content: ['loading'] },
    ],
    figma: [
      { ...target, name: `${name}, Prefix and Suffix`, matrix: 0, fixedAxes: { content: 'affix' }, shownLayers: ['Prefix', 'Suffix'], variants: { 'Has Value': 'True' } },
      { ...target, name: `${name}, Loading`, matrix: 1, fixedAxes: { content: 'loading' }, shownLayers: ['Loader'], variants: { Density: 'default' }, ...LOADER_REASONS },
    ],
  }
}
