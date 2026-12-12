import type {
  ExecutionExpectation,
  ExecutionStep,
  ProjectBlockFieldMatcher,
  SectionExecutionRule,
  SectionStructureRule,
} from '@sistemazero/core/learning'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { createBlockSymbolScopes } from './blockSymbolScopes'
import {
  type bindInitialProjectSymbolNames,
  MissingProjectRoleError,
} from './initialProjectSymbols'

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
  return ({ block, blockType, field, expected, actual }) => {
    const kind = fields.get(blockType)?.get(field)
    if (!kind || typeof expected !== 'string') return undefined
    const symbols = symbolsFor()
    const reference = symbols.reference(expected, kind)
    if (reference.source === 'literal') return undefined
    if (reference.source === 'absent') return false
    if (String(actual) !== reference.name) return false
    localAt ??= createBlockSymbolScopes(project)
    return (
      !localAt(block, reference.name) && symbols.currentScope(reference.name) === reference.scope
    )
  }
}

/** Bind only compiler-owned private roots. Properties, exports and script text stay literal. */
export function bindExecutionRuleSymbols(
  rule: SectionExecutionRule,
  symbolsFor: () => Symbols,
): SectionExecutionRule {
  const path = (value: string) => {
    const [root, ...properties] = value.split('.')
    if (!root) return value
    return [symbolsFor().emittedVariable(root), ...properties].join('.')
  }
  const step = (value: ExecutionStep): ExecutionStep => {
    if (value.action === 'approachSprite' || value.action === 'approachObject3d')
      return {
        ...value,
        actorPath: path(value.actorPath),
        targetPath: path(value.targetPath),
        ...(value.avoidPaths
          ? {
              avoidPaths: value.avoidPaths.flatMap((value) => {
                try {
                  return [path(value)]
                } catch (error) {
                  if (error instanceof MissingProjectRoleError) return []
                  throw error
                }
              }),
            }
          : {}),
      }
    if (value.action === 'clickTarget' && value.target.kind !== 'lastPoint')
      return {
        ...value,
        target:
          value.target.kind === 'sprite'
            ? {
                ...value.target,
                path: path(value.target.path),
                groupPath: path(value.target.groupPath),
              }
            : { ...value.target, path: path(value.target.path) },
      }
    return value
  }
  const expectation = (value: ExecutionExpectation): ExecutionExpectation => {
    const target = value.target
    return target.kind === 'value' || target.kind === 'spritePosition'
      ? { ...value, target: { ...target, path: path(target.path) } }
      : value
  }
  if (rule.type === 'functionReturns')
    return rule.module
      ? rule
      : {
          ...rule,
          name: symbolsFor().emittedFunction(rule.name),
        }
  const steps = rule.steps.map(step)
  if (rule.type === 'script') return { ...rule, steps }
  return {
    ...rule,
    steps,
    expect: expectation(rule.expect),
    ...(rule.checkpoints
      ? {
          checkpoints: rule.checkpoints.map((point) => ({
            ...point,
            expect: expectation(point.expect),
          })),
        }
      : {}),
  }
}
