import type { SectionObjectiveRule } from '@sistemazero/core/learning'
import { generateJS } from '../generators/js'
import { SZIRInputSchema } from '../ir/schema'
import type { bindInitialProjectSymbolNames } from './initialProjectSymbols'
import { collectJavaScriptBindingConcepts } from './javaScriptBindingConcepts'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A known private role must be proved against its actual lexical binding.
 * Undefined preserves explicit names outside the model, including public APIs
 * and the existing baseline subtraction for authored code-only concepts.
 */
export function createProjectConceptSymbolEvaluator(
  project: unknown,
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
    if (!concepts) {
      // The compiler lookup already bounds and validates the IR. A captured file
      // is authoritative; never regenerate it to replace stale or different code.
      const source =
        record(project) && record(project.files) ? project.files['script.js'] : undefined
      if (typeof source === 'string') concepts = collectJavaScriptBindingConcepts(source)
      else {
        const ir = SZIRInputSchema.parse(record(project) ? project.ir : undefined)
        concepts = collectJavaScriptBindingConcepts(
          generateJS('behavior' in ir ? { behavior: ir.behavior } : { statements: ir.js }),
        )
      }
    }
    const binding = concepts(reference.identifier)
    if (rule.type === 'declaresVariable') return binding.variables > 0
    if (rule.type === 'definesFunction') return binding.functions > 0
    return binding.calls > 0
  }
}
