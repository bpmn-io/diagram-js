import Keyboard from './Keyboard.js';
import KeyboardBindings from './KeyboardBindings.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __init__: [ 'keyboard', 'keyboardBindings' ],
  keyboard: [ 'type', Keyboard ],
  keyboardBindings: [ 'type', KeyboardBindings ]
};
