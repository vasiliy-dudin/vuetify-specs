import field, { FIELD_AXES, FIELD_MATRIX, SET_ID, VALUES } from './VTextarea.mjs'
import { extrasOf } from '../field-extras.mjs'

// Prefix, Suffix and Loading of Textarea. In one scenario with VTextarea the page is too long for a screenshot.
export default extrasOf(field, { name: 'Textarea', setId: SET_ID, axes: FIELD_AXES, matrix: FIELD_MATRIX, values: Object.values(VALUES) })
