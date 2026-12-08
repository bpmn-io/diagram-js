import PreviewSupportModule from '../preview-support/index.js';

import ComplexPreview from './ComplexPreview.js';

/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __depends__: [ PreviewSupportModule ],
  __init__: [ 'complexPreview' ],
  complexPreview: [ 'type', ComplexPreview ]
};