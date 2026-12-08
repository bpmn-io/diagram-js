import GridSnappingBehaviorModule from './behavior/index.js';

import GridSnapping from './GridSnapping.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __depends__: [ GridSnappingBehaviorModule ],
  __init__: [ 'gridSnapping' ],
  gridSnapping: [ 'type', GridSnapping ]
};