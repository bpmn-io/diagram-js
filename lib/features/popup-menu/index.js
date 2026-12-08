import PopupMenu from './PopupMenu.js';

import Search from '../search/index.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __depends__: [ Search ],
  __init__: [ 'popupMenu' ],
  popupMenu: [ 'type', PopupMenu ]
};
