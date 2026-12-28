// The names of Vuetify sizes and the values of the kit. 18px of the kit is not a size of Vuetify and is not compared.
const SIZES = { 'x-small': '24px', small: '32px', default: '40px', large: '48px', 'x-large': '56px' }
const SHAPES = { Circular: 'circle', Rounded: 'rounded', Square: 'tile' }
const CONTENTS = { Text: 'text', Icon: 'icon' }
const ROOT_PROPERTIES = ['width', 'height', 'fill', 'radius', 'strokes', 'shadow', 'textVisible', 'textColor', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textCenterY']

export default {
  component: 'VAvatar',
  slotText: '',
  caseWidth: 100,
  textSelector: ':scope',
  parts: { icon: '.v-icon' },
  defaults: { size: 'default', shape: 'circle', content: 'text', state: 'default' },
  virtualAxes: {
    shape: { circle: {}, rounded: { rounded: true }, tile: { tile: true } },
    content: { text: { text: 'OP' }, icon: { icon: 'mdi-account' } },
  },
  states: { default: {} },
  notChecked: {
    '--density-': 'density only makes the avatar 4 or 8 px smaller; the parent sets it in lists and cards',
    '--border': 'a stroke border/default on the instance; md3 has no border',
    '--variant-': 'only flat, the default, is built; the description names the variables of tonal',
    '--start': 'margin inside a chip',
    '--end': 'margin inside a chip',
    '.v-img': 'an image fill of the component',
    'prop:badge': 'not built: measured in Chrome by hand: a bordered dot of 8, 10, 12, 14 and 16 px at the top right',
    'prop:color': 'not built: waits for a decision of the user; the description names the variables',
    'prop:image': 'an image fill of the component, checked by eye',
    'prop:variant': 'not built: only flat, the default',
    'prop:density': 'not built: 4 or 8 px smaller, set by the parent in lists and cards',
    ...Object.fromEntries(['end', 'start', 'border'].map(name => ['prop:' + name, 'see the rules above'])),
  },
  matrices: [{ size: Object.keys(SIZES), shape: Object.values(SHAPES), content: Object.values(CONTENTS) }],
  figma: [
    {
      name: 'Avatar',
      nodeId: '6587:47403',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15786:11421' },
      matrix: 0,
      parts: { icon: '← Icon' },
      axes: {
        Size: { axis: 'size', values: Object.fromEntries(Object.entries(SIZES).map(([name, px]) => [px, name])) },
        Variant: { axis: 'shape', values: SHAPES },
        Content: { axis: 'content', values: CONTENTS },
      },
      only: ROOT_PROPERTIES,
    },
  ],
}
