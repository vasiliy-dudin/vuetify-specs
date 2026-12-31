import field, { FIELD_AXES, FIELD_MATRIX, SET_ID, VALUES } from './VTextField.mjs'
import { extrasOf } from '../field-extras.mjs'

// Prefix, Suffix and Loading of TextField. In one scenario with VTextField the page is too long for a screenshot.
export default extrasOf(field, { name: 'TextField', setId: SET_ID, axes: FIELD_AXES, matrix: FIELD_MATRIX, values: Object.values(VALUES) })
