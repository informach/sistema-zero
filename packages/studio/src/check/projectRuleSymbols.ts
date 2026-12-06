import type { ProjectBlockFieldMatcher, SectionStructureRule } from '@sistemazero/core/learning'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { createBlockSymbolScopes } from './blockSymbolScopes'
import type { bindInitialProjectSymbolNames } from './initialProjectSymbols'

type Symbols = ReturnType<typeof bindInitialProjectSymbolNames>
const fields = new Map(
  SERVER_BLOCK_CATALOG.map((block) => [
    block.type,
    new Map(
      block.parameters
        .filter((parameter) => parameter.identifierKind !== undefined)
        .map((parameter) => [parameter.name, parameter.identifierKind]),
    ),
  ]),
)

/** Causal readers operate on the game's observable root bindings. */
export function bindStructureRuleSymbols(
  rule: SectionStructureRule,
  symbolsFor: () => Symbols,
): SectionStructureRule {
  if (rule.type === 'collectionMemory')
    return {
      ...rule,
      actor: symbolsFor().variable(rule.actor),
      item: symbolsFor().variable(rule.item),
      destination: symbolsFor().variable(rule.destination),
    }
  if (rule.type === 'changedGamePosition')
    return { ...rule, object: symbolsFor().variable(rule.object) }
  if (rule.type === 'gameCausality') return { ...rule, actor: symbolsFor().variable(rule.actor) }
  return rule
}

/** Resolve a pattern's references at the actual occurrence, retaining socket/branch scope.
 * No project, criteria, asset ID, text, API property or source string is rewritten.
 */
export function createBlockSymbolFieldMatcher(
  project: unknown,
  symbolsFor: () => Symbols,
): ProjectBlockFieldMatcher {
  let localAt: ReturnType<typeof createBlockSymbolScopes> | undefined
  return ({ block, blockType, field, expected, actual, area }) => {
    const kind = fields.get(blockType)?.get(field)
    if (!kind || typeof expected !== 'string') return undefined
    const symbols = symbolsFor(),
      scope = area === 'molds' ? 'global' : 'game'
    const reference = symbols.reference(expected, kind, scope)
    if (reference.source === 'literal') return undefined
    if (reference.source === 'inaccessible' || String(actual) !== reference.name) return false
    localAt ??= createBlockSymbolScopes(project)
    return (
      !localAt(block, reference.name) &&
      symbols.currentScope(reference.name, scope) === reference.scope
    )
  }
}
