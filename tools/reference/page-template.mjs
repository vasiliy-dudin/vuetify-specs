import { join } from 'node:path'
import { caseProps } from './cases.mjs'
import { FONT_STYLESHEETS, VUE_SCRIPT, VUETIFY_PACKAGE, fileUrl } from './paths.mjs'
import { loadThemes } from './theme.mjs'

// Transitions are off and animations are frozen at one moment, so the result does not depend on timing.
const PAGE_CSS = `
*, *::before, *::after {
  transition: none !important;
  animation-play-state: paused !important;
  animation-delay: -600ms !important;
}
body { margin: 0; }
.cases { display: flex; flex-wrap: wrap; }
.case { box-sizing: border-box; padding: 16px; width: var(--case-width); }
.case-label { font: 10px/14px Roboto, sans-serif; opacity: .6; margin-bottom: 8px; }
`

const APP_TEMPLATE = `
<v-app><v-card flat rounded="0"><div class="cases">
  <div v-for="item in cases" :key="item.key" class="case">
    <div class="case-label">{{ item.label }}</div>
    <div :data-case="item.key" :class="caseClass" style="display: flex">
      <component :is="component" v-bind="item.props"><template v-if="slotText || children.length" #default>{{ slotText }}<component v-for="(child, index) in children" :key="index" :is="child.component" v-bind="child.props"></component></template></component>
    </div>
  </div>
</div></v-card></v-app>`

function stylesheetTags () {
  return [join(VUETIFY_PACKAGE, 'dist/vuetify.css'), ...FONT_STYLESHEETS]
    .map(path => `<link rel="stylesheet" href="${fileUrl(path)}">`)
    .join('\n')
}

function pageData (scenario, cases) {
  return {
    component: scenario.component,
    slotText: scenario.slotText,
    // Components inside the slot, such as the checkboxes of a group: { component, props }.
    children: scenario.children ?? [],
    caseClass: scenario.caseClass,
    cases: cases.map(({ key, axes }) => ({
      key,
      label: Object.values(axes).join(' · '),
      props: caseProps(scenario, axes),
    })),
  }
}

/** Returns a page that renders all cases with the md3 blueprint and one theme, from the design tokens unless themes are given. */
export async function buildPage (scenario, cases, themeName, themes) {
  const { md3 } = await import(fileUrl(join(VUETIFY_PACKAGE, 'lib/blueprints/md3.js')))
  const options = { blueprint: md3, theme: { defaultTheme: themeName, themes: themes ?? await loadThemes() } }
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${scenario.component} ${themeName}</title>
${stylesheetTags()}
<style>${PAGE_CSS} :root { --case-width: ${scenario.caseWidth ?? 180}px; }</style></head>
<body><div id="app"></div>
<script src="${fileUrl(VUE_SCRIPT)}"></script>
<script src="${fileUrl(join(VUETIFY_PACKAGE, 'dist/vuetify.js'))}"></script>
<script>
const data = ${JSON.stringify(pageData(scenario, cases))}
Vue.createApp({ template: ${JSON.stringify(APP_TEMPLATE)}, setup: () => data })
  .use(Vuetify.createVuetify(${JSON.stringify(options)}))
  .mount('#app')
</script></body></html>`
}
