import DefaultRenderer from './DefaultRenderer.js';
import Styles from './Styles.js';

/**
 * @type { import('../core/Types.js').ModuleDeclaration }
 */
export default {
  __init__: [ 'defaultRenderer' ],
  defaultRenderer: [ 'type', DefaultRenderer ],
  styles: [ 'type', Styles ]
};
