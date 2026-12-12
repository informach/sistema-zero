import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { generatedJavaScriptIdentifierLookup, generateJS } from '../generators/js'
import { SZIRInputSchema } from '../ir/schema'
import {
  collectJavaScriptBindingConcepts,
  type JavaScriptRootBinding,
} from './javaScriptBindingConcepts'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
export type ProjectJavaScriptIndex = ReturnType<typeof collectJavaScriptBindingConcepts>

/** One captured-source/compiler cache per objective preparation, never across revisions. */
export function createProjectSymbolSyntax() {
  const parsed = new Map<unknown, ReturnType<typeof SZIRInputSchema.parse>>()
  const indexes = new Map<unknown, ProjectJavaScriptIndex>()
  const lookups = new Map<unknown, ReturnType<typeof generatedJavaScriptIdentifierLookup>>()
  const sourceModes = new Map<unknown, boolean>()
  const bounded = (input: unknown) => {
    const pending: { value: unknown; depth: number }[] = [{ value: input, depth: 0 }]
    let remaining = 200_000,
      chars = 2_000_000,
      raw = false
    while (pending.length) {
      const entry = pending.pop()
      if (!entry) continue
      if (--remaining < 0 || entry.depth > 64) throw new ProjectStructureAnalysisLimitError()
      if (typeof entry.value === 'string') {
        chars -= entry.value.length
        if (chars < 0) throw new ProjectStructureAnalysisLimitError()
      } else if (typeof entry.value === 'object' && entry.value !== null) {
        if (
          record(entry.value) &&
          entry.value.type === 'rawJS' &&
          entry.value.disabled !== true &&
          entry.value.enabled !== false
        )
          raw = true
        for (const value of Object.values(entry.value)) {
          if (pending.length >= remaining) throw new ProjectStructureAnalysisLimitError()
          pending.push({ value, depth: entry.depth + 1 })
        }
      }
    }
    return raw
  }
  const ir = (project: unknown) => {
    const known = parsed.get(project)
    if (known) return known
    if (!record(project) || !record(project.ir)) throw new ProjectSymbolResolutionError()
    bounded(project.ir)
    const read = SZIRInputSchema.safeParse(project.ir)
    if (!read.success) throw new ProjectSymbolResolutionError()
    parsed.set(project, read.data)
    return read.data
  }
  const compiled = (project: unknown) => {
    let known = lookups.get(project)
    if (!known) {
      const value = ir(project)
      known = generatedJavaScriptIdentifierLookup(
        'behavior' in value ? { behavior: value.behavior } : { statements: value.js },
      )
      lookups.set(project, known)
    }
    return known
  }
  const index = (project: unknown): ProjectJavaScriptIndex => {
    const known = indexes.get(project)
    if (known) return known
    if (
      !record(project) ||
      project.kind === 'pro' ||
      project.bridgeCodeAhead === true ||
      (project.programmingLanguage !== undefined && project.programmingLanguage !== 'javascript')
    )
      throw new ProjectSymbolResolutionError()
    let source: string
    if (record(project.files) && Object.hasOwn(project.files, 'script.js')) {
      if (typeof project.files['script.js'] !== 'string') throw new ProjectSymbolResolutionError()
      source = project.files['script.js']
    } else {
      const value = ir(project)
      source = generateJS(
        'behavior' in value ? { behavior: value.behavior } : { statements: value.js },
      )
    }
    const result = collectJavaScriptBindingConcepts(source)
    indexes.set(project, result)
    return result
  }
  const sourceRootsNeeded = (project: unknown) => {
    const known = sourceModes.get(project)
    if (known !== undefined) return known
    const needed =
      record(project) &&
      project.kind !== 'pro' &&
      project.bridgeCodeAhead !== true &&
      (project.programmingLanguage === undefined || project.programmingLanguage === 'javascript') &&
      (record(project.ir)
        ? bounded(project.ir)
        : record(project.files) && typeof project.files['script.js'] === 'string')
    sourceModes.set(project, needed)
    return needed
  }
  const identifier = (project: unknown, name: string) => {
    if (record(project) && record(project.ir)) {
      const emitted = compiled(project)(name)
      if (emitted) return emitted
    }
    const roots = index(project).rootsNamed(name)
    if (roots.length > 1) throw new ProjectSymbolResolutionError()
    return roots[0]?.name
  }
  const root = (project: unknown, name: string, native?: JavaScriptRootBinding) => {
    const emitted = native?.name ?? identifier(project, name)
    if (!emitted) throw new ProjectSymbolResolutionError()
    const roots = index(project)
      .rootsNamed(emitted)
      .filter((root) => !native || root.identity === native.identity)
    if (roots.length !== 1 || !roots[0]) throw new ProjectSymbolResolutionError()
    return roots[0]
  }
  return {
    index,
    compiled,
    sourceRootsNeeded,
    root,
    identifier: (project: unknown, name: string, native?: JavaScriptRootBinding) =>
      root(project, name, native).name,
  }
}
