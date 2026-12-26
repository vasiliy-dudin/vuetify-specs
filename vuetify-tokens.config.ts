// Theme source of pnpm extract: the md3 blueprint and the admin themes.
// The themes come straight from the design tokens, so the specs follow the tokens, not the copy in OSA.
// Rebuild the tokens first (npm run build in lenta-cs-design-tokens), then run pnpm extract.
import tokensTheme from '../lenta-cs-design-tokens/dist/vuetify-theme.js'

export default {
  blueprint: 'md3',
  theme: {
    defaultTheme: 'light',
    themes: tokensTheme.themes,
  },
}
