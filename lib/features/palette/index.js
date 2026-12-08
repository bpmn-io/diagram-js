import HoverTooltipModule from '../hover-tooltip/index.js';

import Palette from './Palette.js';
import PaletteTooltip from './PaletteTooltip.js';


/**
 * @type { import('../../core/Types.js').ModuleDeclaration }
 */
export default {
  __depends__: [ HoverTooltipModule ],
  __init__: [ 'palette', 'paletteTooltip' ],
  palette: [ 'type', Palette ],
  paletteTooltip: [ 'type', PaletteTooltip ]
};
