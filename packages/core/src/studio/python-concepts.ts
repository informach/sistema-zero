import { z } from 'zod'
import { ProjectStructureAnalysisLimitError } from '../learning/project-analysis-limit'
import { ProjectSymbolResolutionError } from '../learning/project-symbol-resolution'
import { StudioPortablePathSchema, StudioSha256Schema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import { StudioPythonStructureRuleSchema } from './python-activity-structure'
import type {
  prepareStudioPythonObjectAnalysis,
  StudioPythonCallTarget,
} from './python-object-methods'
import { StudioPythonStructureFactsSchema } from './python-structure'
import { STUDIO_PYTHON_STRUCTURE_LIMITS as limits } from './python-structure-limits'

type Project = {
  revision: string
  runtimeManifestSha256: string
  files: readonly { path: string; structure: unknown }[]
  objects?: Pick<
    ReturnType<typeof prepareStudioPythonObjectAnalysis>,
    'context' | 'callTarget' | 'receiver'
  >
}
export type StudioPythonConceptRole = {
  owner: number
  file: string
  binding: string
  name: string
  kind: 'variable' | 'function' | 'class' | 'import'
}
type Target = { file: string; binding: string }
const key = (value: unknown) => JSON.stringify(value)

/** Host-owned, static pedagogical concepts only. The caller must attest every
 * source/SDK lease and mapped role, then require original-program execution health.
 * No model executes, no source changes, and no candidate alone grants a grade.
 * Two phases batch all role requests before evaluation; no per-call host RPC.
 */
export function prepareStudioPythonConcepts(input: {
  current: Project
  references: readonly Project[]
  checks: readonly { id: string; rule: unknown }[]
  fileRole(owner: number, file: string): string | undefined
}) {
  let remaining = limits.nodes * 8
  const spend = (count = 1) => {
    remaining -= count
    if (remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  function unavailable(): never {
    throw new ProjectSymbolResolutionError()
  }
  const capture = (project: Project) => {
    const revision = StudioSha256Schema.parse(project.revision)
    const sdk = StudioSha256Schema.parse(project.runtimeManifestSha256)
    const objects = project.objects
    if (
      objects &&
      (objects.context().revision !== revision || objects.context().runtimeManifestSha256 !== sdk)
    )
      unavailable()
    const files = z
      .array(
        z.strictObject({
          path: StudioPortablePathSchema,
          structure: StudioPythonStructureFactsSchema,
        }),
      )
      .min(1)
      .max(80)
      .parse(
        copyStudioProjectJson(project.files, {
          nodes: limits.nodes * 8,
          textChars: 2 * 1024 * 1024,
          depth: limits.bindingDepth,
        }),
      )
    if (new Set(files.map((file) => file.path)).size !== files.length) unavailable()
    const indexed = files.map((file) => {
      spend(file.structure.bindings.symbols.length + file.structure.bindings.calls.length)
      const symbols = new Map(file.structure.bindings.symbols.map((symbol) => [symbol.id, symbol]))
      const roots = new Map(
        file.structure.bindings.symbols
          .filter((symbol) => symbol.scope === 's0')
          .map((symbol) => [symbol.name, symbol]),
      )
      const calls = new Map<
        string,
        { index: number; call: (typeof file.structure.bindings.calls)[number] }[]
      >()
      file.structure.bindings.calls.forEach((call, index) => {
        const name = [call.name, ...call.path].join('.')
        const values = calls.get(name) ?? []
        values.push({ call, index })
        calls.set(name, values)
      })
      return { ...file, symbols, roots, calls }
    })
    return { files: indexed, objects, byFile: new Map(indexed.map((file) => [file.path, file])) }
  }
  const current = capture(input.current)
  const references = input.references.map(capture)
  if (!references.length || references.length > 2) unavailable()
  const checks = z
    .array(
      z.strictObject({ id: z.string().min(1).max(256), rule: StudioPythonStructureRuleSchema }),
    )
    .max(200)
    .parse(copyStudioProjectJson(input.checks))
  if (new Set(checks.map((item) => item.id)).size !== checks.length) unavailable()
  const roles = new Map<string, StudioPythonConceptRole>()
  const role = (owner: number, file: string, binding: string) => {
    spend()
    const symbol = references[owner]?.byFile.get(file)?.symbols.get(binding)
    // Local objects require a scoped role contract; never borrow a homonymous
    // global or choose a same-class receiver just because it happens to exist.
    if (symbol?.scope !== 's0') unavailable()
    const kind = symbol.kinds.includes('function')
      ? 'function'
      : symbol.kinds.includes('class')
        ? 'class'
        : symbol.kinds.includes('import')
          ? 'import'
          : symbol.kinds.includes('variable')
            ? 'variable'
            : unavailable()
    const request: StudioPythonConceptRole = { owner, file, binding, name: symbol.name, kind }
    const id = key([owner, file, binding])
    roles.set(id, request)
    return id
  }
  const targetKey = (target: StudioPythonCallTarget): string | undefined => {
    if (target.kind === 'unknown') return undefined
    return target.kind === 'sdk-method'
      ? key([target.kind, target.owner, target.method, target.receiver])
      : key(target)
  }
  type Expected = { target: StudioPythonCallTarget; role?: string }
  const plans = checks.map(({ id, rule }) => {
    const files = new Set<string>()
    if (rule.file)
      references.forEach((model, owner) => {
        spend()
        if (model.byFile.has(rule.file!))
          files.add(input.fileRole(owner, rule.file!) ?? unavailable())
      })
    if (rule.file && files.size !== 1) unavailable()
    const expected: Expected[] = []
    const declarations: string[] = []
    if ('name' in rule)
      references.forEach((model, owner) => {
        for (const file of model.files) {
          if (rule.file && rule.file !== file.path) continue
          if (rule.type === 'definesFunction' || rule.type === 'declaresVariable') {
            spend()
            const symbol = file.roots.get(rule.name)
            if (symbol) declarations.push(role(owner, file.path, symbol.id))
          } else if (rule.type === 'callsFunction') {
            for (const { index, call } of file.calls.get(rule.name) ?? []) {
              spend()
              const target = model.objects?.callTarget(file.path, index) ?? unavailable()
              if (target.kind === 'unknown') unavailable()
              if (target.kind === 'project')
                expected.push({ target, role: role(owner, target.file, target.binding) })
              else if (target.kind === 'sdk-method') {
                if (call.binding === null) unavailable()
                expected.push({ target, role: role(owner, file.path, call.binding) })
              } else expected.push({ target })
            }
          }
        }
      })
    if (rule.type === 'callsFunction' && !expected.length) unavailable()
    if (
      (rule.type === 'definesFunction' || rule.type === 'declaresVariable') &&
      !declarations.length
    )
      unavailable()
    return { id, rule, files, expected, declarations }
  })
  return {
    roles: () => [...roles.values()].map((request) => ({ ...request })),
    evaluate(resolve: (request: StudioPythonConceptRole) => Target) {
      const mapped = new Map<string, Target>()
      for (const [id, request] of roles) {
        spend()
        const value = resolve({ ...request })
        const file = StudioPortablePathSchema.parse(value.file)
        const symbol = current.byFile.get(file)?.symbols.get(value.binding)
        if (symbol?.scope !== 's0') unavailable()
        mapped.set(id, { file, binding: symbol.id })
      }
      const calls = new Map<string, Set<string>>()
      const unknownCalls = new Set<string>()
      if (plans.some((plan) => plan.rule.type === 'callsFunction'))
        for (const file of current.files) {
          const keys = new Set<string>()
          for (const [index] of file.structure.bindings.calls.entries()) {
            spend()
            const target = current.objects?.callTarget(file.path, index) ?? unavailable()
            const identity = targetKey(target)
            if (identity === undefined) unknownCalls.add(file.path)
            else keys.add(identity)
          }
          calls.set(file.path, keys)
        }
      return plans.map(({ id, rule, files, expected, declarations }) => {
        const selected = current.files.filter((file) => !rule.file || files.has(file.path))
        if (rule.type === 'usesLoop' || rule.type === 'usesConditional')
          return { id, present: selected.some((file) => file.structure[rule.type]) }
        if (rule.type === 'definesFunction' || rule.type === 'declaresVariable') {
          const identities = new Set(declarations.map((id) => key(mapped.get(id) ?? unavailable())))
          if (identities.size !== 1) unavailable()
          const targets = declarations.map((id) => mapped.get(id) ?? unavailable())
          const wanted = rule.type === 'definesFunction' ? 'function' : 'variable'
          return {
            id,
            present: targets.every((target) => {
              const symbol = current.byFile.get(target.file)?.symbols.get(target.binding)
              return symbol?.kinds.includes(wanted) === true && symbol.writes > 0
            }),
          }
        }
        const identities = new Set(
          expected.map(({ target, role }) => {
            if (!role) return targetKey(target) ?? unavailable()
            const mappedRole = mapped.get(role) ?? unavailable()
            if (target.kind === 'project') return targetKey({ kind: 'project', ...mappedRole })!
            if (target.kind !== 'sdk-method') unavailable()
            const receiver =
              current.objects?.receiver(mappedRole.file, mappedRole.binding) ?? unavailable()
            if (receiver.status !== 'candidate') unavailable()
            return targetKey({ ...target, receiver: receiver.receiver })!
          }),
        )
        if (identities.size !== 1) unavailable()
        const [identity] = [...identities]
        const present = selected.some((file) => calls.get(file.path)?.has(identity!))
        if (!present && selected.some((file) => unknownCalls.has(file.path))) unavailable()
        return { id, present }
      })
    },
  }
}
