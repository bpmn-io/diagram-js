import AutoPlace from './AutoPlace.js';
import AutoPlaceSelectionBehavior from './AutoPlaceSelectionBehavior.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __init__: [ 'autoPlaceSelectionBehavior' ],
  autoPlace: [ 'type', AutoPlace ],
  autoPlaceSelectionBehavior: [ 'type', AutoPlaceSelectionBehavior ]
};