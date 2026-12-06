import type { ProjectBlockPattern, SectionStructureRule } from '@sistemazero/core/learning'
import { isProjectBlockPattern } from '@sistemazero/core/learning'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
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

/** Translate criteria's typed references, never the learner document, text or asset IDs. */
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
  if (rule.type !== 'usesBlock' || !isProjectBlockPattern(rule)) return rule
  const map = (pattern: ProjectBlockPattern): ProjectBlockPattern => {
    const kinds = fields.get(pattern.blockType)
    const value = (key: string, literal: string | number | boolean) => {
      if (typeof literal !== 'string') return literal
      const kind = kinds?.get(key)
      return kind === 'variable'
        ? symbolsFor().variable(literal)
        : kind === 'function'
          ? symbolsFor().function(literal)
          : literal
    }
    const fieldMap = (values: Record<string, string | number | boolean>) =>
      Object.fromEntries(Object.entries(values).map(([key, literal]) => [key, value(key, literal)]))
    return {
      ...pattern,
      ...(pattern.fields ? { fields: fieldMap(pattern.fields) } : {}),
      ...(pattern.fieldOptions
        ? {
            fieldOptions: Object.fromEntries(
              Object.entries(pattern.fieldOptions).map(([key, options]) => [
                key,
                options.map((option) => String(value(key, option))),
              ]),
            ),
          }
        : {}),
      ...(pattern.fieldAlternatives
        ? { fieldAlternatives: pattern.fieldAlternatives.map(fieldMap) }
        : {}),
      ...(pattern.beforePattern ? { beforePattern: map(pattern.beforePattern) } : {}),
      ...(pattern.inputBlocks
        ? {
            inputBlocks: Object.fromEntries(
              Object.entries(pattern.inputBlocks).map(([key, child]) => [key, map(child)]),
            ),
          }
        : {}),
      ...(pattern.inputBlocksAll
        ? {
            inputBlocksAll: Object.fromEntries(
              Object.entries(pattern.inputBlocksAll).map(([key, children]) => [
                key,
                children.map(map),
              ]),
            ),
          }
        : {}),
    }
  }
  return { ...rule, ...map(rule) }
}
