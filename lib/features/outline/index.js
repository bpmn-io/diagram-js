import SelectionModule from '../selection/index.js';

import Outline from './Outline.js';
import MultiSelectionOutline from './MultiSelectionOutline.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __depends__: [
    SelectionModule
  ],
  __init__: [ 'outline', 'multiSelectionOutline' ],
  outline: [ 'type', Outline ],
  multiSelectionOutline: [ 'type', MultiSelectionOutline ]
};