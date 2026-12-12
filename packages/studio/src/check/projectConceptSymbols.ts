import type { SectionObjectiveRule } from '@sistemazero/core/learning'
import type { bindInitialProjectSymbolNames } from './initialProjectSymbols'
import type { collectJavaScriptBindingConcepts } from './javaScriptBindingConcepts'

/** A known private role must be proved against its actual lexical binding.
 * Undefined preserves explicit names outside the model, including public APIs
 * and the existing baseline subtraction for authored code-only concepts.
 */
export function createProjectConceptSymbolEvaluator(
  symbolsFor: () => ReturnType<typeof bindInitialProjectSymbolNames>,
) {
  let concepts: ReturnType<typeof collectJavaScriptBindingConcepts> | undefined
  return (rule: SectionObjectiveRule): boolean | undefined => {
    if (
      rule.type !== 'declaresVariable' &&
      rule.type !== 'definesFunction' &&
      rule.type !== 'callsFunction'
    )
      return undefined
    const reference = symbolsFor().conceptReference(
      rule.name,
      rule.type === 'declaresVariable' ? 'variable' : 'function',
    )
    if (reference.source === 'literal') return undefined
    if (reference.source === 'absent') return false
    concepts ??= symbolsFor().concepts()
    const binding = concepts(reference.identifier)
    if (rule.type === 'declaresVariable')
      return binding.variables > (reference.baseline?.variables ?? 0)
    if (rule.type === 'definesFunction')
      return binding.functions > (reference.baseline?.functions ?? 0)
    return binding.calls > (reference.baseline?.calls ?? 0)
  }
}
