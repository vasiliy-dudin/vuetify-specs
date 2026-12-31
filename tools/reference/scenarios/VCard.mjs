import { BUTTON_COLORS, DENSITIES, NO_COLOR, VARIANTS } from './VBtn.mjs'

const TEXTS = { title: 'Title', subtitle: 'Subtitle', text: 'Text' }
const ICONS = { prependIcon: 'mdi-account', appendIcon: 'mdi-close' }
const AVATARS = { prependAvatar: ' ', appendAvatar: ' ' }
// Only a card that can be clicked has an overlay, so every case is a link; at rest it looks like a card without one.
const states = {
  default: {},
  hover: { pseudo: ['hover'] },
  // VCard has no focus ring of its own. The outline that a browser draws is not a part of Vuetify, so it is switched off here.
  focus: { pseudo: ['focus', 'focus-visible'], props: { style: 'outline: none' } },
  // The code of VCard never sets the class of an active card. A card that opens a menu gets the same look.
  active: { props: { 'aria-haspopup': 'menu', 'aria-expanded': 'true' } },
  disabled: { props: { disabled: true } },
}

const FIGMA_PARTS = { item: 'Header', title: 'Title', subtitle: 'Subtitle', text: 'Text content' }
const LAYOUT_PROPERTIES = ['width', 'height', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'textLeft', 'textCenterY']
const capitalize = value => value[0].toUpperCase() + value.slice(1)

export default {
  component: 'VCard',
  slotText: '',
  // The card is 320 px wide, plus 16 px of padding on both sides of a case.
  caseWidth: 352,
  textSelector: '.v-card-title',
  parts: {
    item: '.v-card-item',
    title: '.v-card-title',
    subtitle: '.v-card-subtitle',
    text: '.v-card-text',
    prependIcon: '.v-card-item__prepend .v-icon',
    appendIcon: '.v-card-item__append .v-icon',
    prependAvatar: '.v-card-item__prepend .v-avatar',
    appendAvatar: '.v-card-item__append .v-avatar',
    loader: '.v-card__loader',
  },
  animatedParts: ['loader'],
  props: { link: true, width: 320 },
  defaults: { color: 'none', variant: 'elevated', density: 'default', content: 'texts', border: false, hover: false, loading: false, state: 'default' },
  virtualAxes: {
    color: NO_COLOR,
    content: {
      texts: TEXTS,
      icons: { ...TEXTS, ...ICONS },
      avatars: { ...TEXTS, ...AVATARS },
      title: { title: TEXTS.title },
      titleAndText: { title: TEXTS.title, text: TEXTS.text },
      text: { text: TEXTS.text },
    },
  },
  states,
  matrices: [
    { variant: VARIANTS, color: BUTTON_COLORS, state: Object.keys(states) },
    { density: DENSITIES, content: ['texts', 'icons', 'avatars', 'title', 'titleAndText', 'text'] },
    { variant: VARIANTS, border: [true] },
    { variant: VARIANTS, hover: [true], state: ['default', 'hover'] },
    { variant: VARIANTS, color: BUTTON_COLORS, loading: [true] },
  ],
  figma: [
    {
      name: 'Card',
      nodeId: '15971:6009',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15974:3712' },
      matrix: 0,
      parts: FIGMA_PARTS,
      axes: {
        Color: { axis: 'color', values: Object.fromEntries(BUTTON_COLORS.map(color => [capitalize(color), color])) },
        Variant: { axis: 'variant', values: Object.fromEntries(VARIANTS.map(variant => [capitalize(variant), variant])) },
        State: { axis: 'state', values: Object.fromEntries(Object.keys(states).map(state => [capitalize(state), state])) },
      },
    },
    {
      name: 'Card / base',
      nodeId: '15970:3701',
      matrix: 1,
      parts: FIGMA_PARTS,
      variants: { Header: 'True' },
      axes: {
        Density: { axis: 'density', values: Object.fromEntries(DENSITIES.map(density => [capitalize(density), density])) },
        Header: { axis: 'content', values: { True: 'texts' } },
      },
      only: LAYOUT_PROPERTIES,
      pixels: false,
    },
  ],
  notChecked: {
    'prop:flat': 'looks like the variant flat',
    'prop:rounded': 'not built: another radius on the instance (7)',
    'prop:tile': 'not built: radius 0 on the instance (7)',
    'prop:elevation': 'not built: another effect style on the instance (7)',
    'prop:hoverElevation': 'not built: another effect style on the instance (7)',
    'prop:height': 'the height of the instance',
    'prop:image': 'an image fill of the component (7)',
    '.v-card__image': 'see prop:image',
    '.v-card--flat': 'see prop:flat',
    '--absolute': 'place of the component',
    '--fixed': 'place of the component',
    '--active:hover': 'not built: sum of two states, the kit draws none of these',
    '="true"]:hover': 'not built: sum of two states, the kit draws none of these',
    '--active:focus-visible': 'not built: sum of two states, the kit draws none of these',
    '="true"]:focus-visible': 'not built: sum of two states, the kit draws none of these',
    'state:hover+active': 'not built: sum of two states, the kit draws none of these',
    'state:focus+active': 'not built: sum of two states, the kit draws none of these',
    '.v-card--active >': 'same look as the opened menu, which is drawn; the code of VCard never sets this class',
  },
}
