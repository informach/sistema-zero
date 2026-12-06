/** JavaScript identifier spelling shared by generation and objective contracts.
 * Keep distinct spellings distinct: JavaScript does not normalize binding names.
 * This is syntax only; callers retain their own property-path and authority guards.
 */
const IDENTIFIER = /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u

export function isJavaScriptIdentifier(value: unknown): value is string {
  return typeof value === 'string' && IDENTIFIER.test(value)
}
