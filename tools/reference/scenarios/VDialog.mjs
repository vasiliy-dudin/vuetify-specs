const CARD = { title: 'Title', subtitle: 'Subtitle', text: 'Text', appendIcon: 'mdi-close' }
const FLAGS = [false, true]

// VDialog draws only the backdrop and the place; the box is the VCard inside it, with rules of its own there. Density of that card is measured in VCard.
export default {
  component: 'VDialog',
  slotText: '',
  // The box is 444 px wide, plus 24 px of margin and 16 px of padding on both sides.
  caseWidth: 524,
  children: [{ component: 'v-card', props: CARD }],
  rootSelector: '.v-card',
  textSelector: '.v-card-title',
  parts: { item: '.v-card-item', title: '.v-card-title', subtitle: '.v-card-subtitle', text: '.v-card-text', appendIcon: '.v-card-item__append .v-icon' },
  // Without the scrim the corners show the page, as in Figma: the scrim is a component of its own there.
  // attach and contained keep every dialog open inside its own case instead of the end of the page.
  props: {
    modelValue: true, attach: true, contained: true, transition: false, captureFocus: false, retainFocus: false, scrollStrategy: 'none', scrim: false, style: 'position: relative; width: 100%; height: 280px',
  },
  defaults: { fullscreen: false, scrollable: false, state: 'default' },
  states: { default: {} },
  matrices: [{ fullscreen: FLAGS, scrollable: FLAGS }],
  figma: [
    {
      name: 'Dialog',
      // A frame of instances: subtitle and icon are on and the actions off, as in the card above.
      nodeId: '15979:3957',
      matrix: 0,
      // One component without variants: pixels.mjs finds variants by name and cannot read it. Its picture is compared by hand.
      pixels: false,
      fixedAxes: { fullscreen: false, scrollable: false, state: 'default' },
      variablesOf: '14414:16826',
      // Header is not compared as a box: its upper 16 px belong to the component, so that the body keeps them without a header.
      parts: { title: 'Title', subtitle: 'Subtitle', text: 'Body content' },
    },
  ],
  figmaOnlyVariables: { 'text or icon of Text: schemes/primary': 'text of the action buttons; the card of the scenario has none, VCard is measured with them', 'text or icon of Text: schemes/on-primary': 'text of the primary button, Flat; measured in VCardActions apart from the scenario', 'fill of Button / base: schemes/primary': 'the primary button, Flat; measured in VCardActions apart from the scenario' },
  notChecked: {
    '.v-overlay__scrim': 'Dialog Backdrop in the kit, measured apart from the scenario; another colour is a fill on the instance (7)',
    'prop:opacity': 'not built: another opacity of the backdrop on the instance (7)',
    'prop:height': 'the height of the instance',
    '> form': 'a form around the card, no look of its own',
    '> .v-sheet': 'the same box with free content',
    'prop:zIndex': 'order of layers',
    'prop:locationStrategy': 'behaviour, not look',
    'prop:scrollStrategy': 'behaviour, not look',
    'prop:contentClass': 'classes of the author',
    'prop:contentProps': 'props of the author',
    'prop:activator': 'behaviour, not look',
    'prop:activatorProps': 'behaviour, not look',
    'prop:target': 'behaviour, not look',
    'prop:viewportMargin': 'place of the component',
    'prop:origin': 'motion',
    'prop:closeOnBack': 'behaviour, not look',
    'prop:closeOnContentClick': 'behaviour, not look',
    'prop:contextMenu': 'behaviour, not look',
    'prop:eager': 'behaviour, not look',
    'prop:openOnClick': 'behaviour, not look',
    'prop:openOnFocus': 'behaviour, not look',
    'prop:openOnHover': 'behaviour, not look',
    'prop:persistent': 'behaviour, not look',
    'prop:closeDelay': 'behaviour, not look',
    'prop:openDelay': 'behaviour, not look',
    'prop:disabled': 'behaviour, not look: a disabled dialog does not open',
    'prop:noClickAnimation': 'motion',
    'prop:noFlip': 'place of the component',
    'prop:stickToTarget': 'place of the component',
    '.v-card-actions': 'buttons to the right; five contents were measured apart from the scenario',
    '--scroll-blocked': 'behaviour, not look',
    '--justify-': 'place of the component',
    '--align-': 'place of the component',
  },
}
