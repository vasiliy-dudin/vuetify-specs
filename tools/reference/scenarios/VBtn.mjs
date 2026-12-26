const COLORS = ['primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error', 'default']
const VARIANTS = ['elevated', 'flat', 'tonal', 'outlined', 'text', 'plain']
const SIZES = ['x-small', 'small', 'default', 'large', 'x-large']
const DENSITIES = ['default', 'comfortable', 'compact']

const states = {
  default: {},
  hover: { pseudo: ['hover'] },
  focus: { pseudo: ['focus', 'focus-visible'] },
  active: { props: { active: true } },
  disabled: { props: { disabled: true } },
  loading: { props: { loading: true } },
}

const FIGMA_COLORS = Object.fromEntries(COLORS.map(color => [color[0].toUpperCase() + color.slice(1), color]))
const FIGMA_VARIANTS = { Default: 'flat', Elevated: 'elevated', tonal: 'tonal', outlined: 'outlined', text: 'text', plain: 'plain' }

export default {
  component: 'VBtn',
  slotText: 'Button',
  textSelector: '.v-btn__content',
  defaults: { color: 'primary', variant: 'elevated', size: 'default', density: 'default', state: 'default' },
  states,
  matrices: [
    { color: COLORS, variant: VARIANTS, state: Object.keys(states) },
    { size: SIZES, density: DENSITIES },
  ],
  figma: [
    {
      name: 'Button NEW',
      nodeId: '14986:4506',
      matrix: 0,
      axes: {
        Color: { axis: 'color', values: FIGMA_COLORS },
        Variant: { axis: 'variant', values: FIGMA_VARIANTS },
        State: { axis: 'state', values: Object.fromEntries(Object.keys(states).map(state => [state[0].toUpperCase() + state.slice(1), state])) },
      },
    },
    {
      name: 'Button / base',
      nodeId: '14986:4452',
      matrix: 1,
      axes: { Size: { axis: 'size' }, Density: { axis: 'density' } },
      // The base owns layout only; its parent sets colours, radius and shadow.
      only: ['width', 'height', 'textLeft', 'textCenterY', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight'],
    },
  ],
}
