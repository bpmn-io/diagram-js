import Replace from './Replace.js';
import ReplaceSelectionBehavior from './ReplaceSelectionBehavior.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __init__: [ 'replace', 'replaceSelectionBehavior' ],
  replaceSelectionBehavior: [ 'type', ReplaceSelectionBehavior ],
  replace: [ 'type', Replace ]
};