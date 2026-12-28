import { BUTTON_COLORS, BUTTON_COLOR_AXES, DENSITIES, LOADER_VARIABLES, NO_COLOR, PLAIN_FOCUS_VARIABLES, SIZES, VARIANTS, states } from './VBtn.mjs'

const PARTS = { icon: 'Icon', loader: 'Loader' }
const LAYOUT_PROPERTIES = ['width', 'height']
// The text of the tool is the icon here, so its font and position are not compared as text.
const LOOK_PROPERTIES = [...LAYOUT_PROPERTIES, 'fill', 'radius', 'strokes', 'shadow', 'textVisible', 'textColor']
const SIZE_AXES = { Size: { axis: 'size' }, Density: { axis: 'density' } }

export default {
  component: 'VBtn',
  slotText: '',
  caseWidth: 100,
  textSelector: '.v-btn__content .v-icon',
  parts: { icon: '.v-btn__content .v-icon', loader: '.v-progress-circular' },
  // The loader spins, so pixels.mjs masks it; its size and colour are compared by compare.mjs.
  animatedParts: ['loader'],
  defaults: { icon: 'mdi-plus', color: 'primary', variant: 'elevated', size: 'default', density: 'default', state: 'default' },
  virtualAxes: { color: NO_COLOR },
  states,
  matrices: [
    { color: BUTTON_COLORS, variant: VARIANTS, state: Object.keys(states).filter(state => state !== 'focus') },
    { size: SIZES, density: DENSITIES },
    { size: SIZES, density: DENSITIES, state: ['loading'] },
    { color: BUTTON_COLORS, variant: VARIANTS, state: ['focus'] },
  ],
  acceptedVariables: LOADER_VARIABLES,
  figma: [
    { name: 'Button Icon', nodeId: '15019:3863', matrix: 0, parts: PARTS, axes: BUTTON_COLOR_AXES, only: LOOK_PROPERTIES },
    // The base owns layout only; its parent sets colours, radius and shadow.
    { name: 'Button Icon / base', nodeId: '15019:3622', matrix: 1, parts: PARTS, axes: SIZE_AXES, only: LAYOUT_PROPERTIES, pixels: false },
    // Focus is a switch and the loader is hidden in the base, so both are measured on temporary frames with instances.
    { name: 'Button Icon / base, loading', matrix: 2, parts: PARTS, axes: SIZE_AXES, fixedAxes: { state: 'loading' }, only: LAYOUT_PROPERTIES, pixels: false },
    { name: 'Button Icon, focus on', matrix: 3, parts: PARTS, axes: BUTTON_COLOR_AXES, fixedAxes: { state: 'focus' }, variablesOf: '15019:3863', shownLayers: ['Focus'], acceptedVariables: PLAIN_FOCUS_VARIABLES, variants: { State: 'Default' }, only: LOOK_PROPERTIES },
  ],
}
