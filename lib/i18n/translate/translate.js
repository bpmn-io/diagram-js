/**
 * @typedef { {
 *   [key: string]: string | number | boolean;
 * } } TranslateReplacements
 */

/**
 * A simple translation stub to be used for multi-language support
 * in diagrams. Can be easily replaced with a more sophisticated
 * solution.
 *
 * @example
 *
 * ```javascript
 * // use it inside any diagram component by injecting `translate`.
 *
 * function MyService(translate) {
 *   alert(translate('HELLO {you}', { you: 'You!' }));
 * }
 * ```
 *
 * @param {string} template to interpolate
 * @param {TranslateReplacements} [replacements] a map with substitutes;
 *   placeholders without a substitute (`null` or `undefined`) are kept as is
 *
 * @return {string} the translated string
 */
export default function translate(template, replacements) {

  replacements = replacements || {};

  return template.replace(/{([^}]+)}/g, function(_, key) {
    const replacement = replacements[key];

    return replacement == null ? '{' + key + '}' : String(replacement);
  });
}