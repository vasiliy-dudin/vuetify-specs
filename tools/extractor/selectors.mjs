export const STATE_PSEUDOS = ['hover', 'focus-visible', 'focus', 'active', 'disabled', 'checked', 'focus-within']

// The minifier shortens `::before` to `:before`, so these four are matched with one colon too.
const PSEUDO_ELEMENT_RE = /^(?:::([a-z-]+)|:(before|after|first-line|first-letter)$)/

// Splits one selector into compound selectors, ignoring combinators.
// Parenthesis-aware so `:not(.a .b)` stays inside its compound.
export function splitCompounds (selector) {
  const compounds = []
  let current = ''
  let depth = 0
  for (const ch of selector) {
    if (ch === '(') depth++
    else if (ch === ')') depth--
    if (depth === 0 && /[\s>+~]/.test(ch)) {
      if (current) compounds.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  if (current) compounds.push(current)
  return compounds
}

function closingParenIndex (text, openIndex) {
  let depth = 0
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return i
  }
  return text.length - 1
}

// Removes :not(...) and :has(...) together with nested parentheses.
function withoutNotAndHas (compound) {
  let result = ''
  let i = 0
  while (i < compound.length) {
    if (/^:(?:not|has)\(/.test(compound.slice(i))) {
      i = closingParenIndex(compound, compound.indexOf('(', i)) + 1
    } else {
      result += compound[i++]
    }
  }
  return result
}

// Class tokens the compound's own element has. Classes inside :not(...) are absent from it,
// classes inside :has(...) belong to its descendants or siblings.
export function classTokens (compound) {
  const outside = withoutNotAndHas(compound)
  return [...outside.matchAll(/\.([A-Za-z0-9_-]+)/g)].map(m => m[1])
}

export function pseudosOf (compound) {
  const outside = compound.replace(/:not\([^)]*\)/g, '')
  return [...outside.matchAll(/::?[a-z-]+(?:\([^)]*\))?/g)]
    .map(m => m[0])
    .filter(p => !p.startsWith(':not'))
}

export function attributesOf (compound) {
  const outside = compound.replace(/:not\([^)]*\)/g, '')
  return [...outside.matchAll(/\[[^\]]+\]/g)].map(m => m[0])
}

// `td.v-foo:not(.v-bar:hover)::after` → ['td', '.v-foo', ':not(.v-bar:hover)', '::after']
function splitSimpleSelectors (compound) {
  const parts = []
  let current = ''
  let depth = 0
  for (const ch of compound) {
    const startsNext = depth === 0 && /[.:[]/.test(ch) && current !== ':'
    if (startsNext && current) {
      parts.push(current)
      current = ''
    }
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    current += ch
  }
  if (current) parts.push(current)
  return parts
}

// States, attributes and pseudo-elements are left out because they get their own key parts.
// Every other condition stays, otherwise `:last-child` styles would overwrite the general ones.
export function layerName (compound) {
  const name = splitSimpleSelectors(compound)
    .filter(part => !part.startsWith('[') && !PSEUDO_ELEMENT_RE.test(part) && !STATE_PSEUDOS.includes(part.slice(1)))
    .join('')
    .replace(/\s+/g, '')
  if (!name || name.startsWith(':')) return `*${name}`
  return name.replace(/^\./, '')
}

export function pseudoElementOf (compound) {
  const match = splitSimpleSelectors(compound).map(part => part.match(PSEUDO_ELEMENT_RE)).find(Boolean)
  return match ? match[1] ?? match[2] : null
}

export function hasConditionsOf (compound) {
  return splitSimpleSelectors(compound)
    .filter(part => part.startsWith(':has('))
    .map(part => part.slice(':has('.length, -1).replace(/\s+/g, ''))
}
