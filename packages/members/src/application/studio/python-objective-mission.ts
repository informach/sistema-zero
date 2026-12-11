import { canonicalJson } from '@sistemazero/core/creations'
import {
  isPythonProjectExecutionRule,
  ProjectSymbolResolutionError,
  PythonProjectExecutionIdentitySchema,
  type PythonProjectExecutionPlan,
  preparePythonProjectExecution,
  SectionPythonProjectCheckDraftSchema,
} from '@sistemazero/core/learning'
import { StudioPortablePathSchema } from '@sistemazero/core/studio/project-environment'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import {
  bindPythonMissionRequest,
  type PythonProjectExecutionRequest,
  pythonMissionRequest,
  verifyPythonMissionRequest,
} from '@sistemazero/core/studio/python-mission-execution'
import type { StudioPythonNamespaceProbeRecipe } from '@sistemazero/core/studio/python-namespace-probe'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'
import type { PythonObjectiveNamespaceResult } from './python-objective-namespace.service'

export interface PreparedPythonObjectiveMission {
  readonly request: PythonProjectExecutionRequest
  assertCurrent(): Promise<void>
}
type Namespace = {
  resolveMemberPaths(
    requests: readonly {
      file: string
      path: readonly string[]
      probe?: StudioPythonNamespaceProbeRecipe
    }[],
  ): Promise<PythonObjectiveNamespaceResult>
  attest(results: readonly PythonObjectiveNamespaceResult[]): Promise<{ contextSha256: string }>
}

/** Private host composition only. The namespace owns source/SDK leases; its caller owns retirement. */
export async function preparePythonObjectiveMission(input: {
  plan: PythonProjectExecutionPlan
  checks: unknown
  learnerSnapshot: unknown
  modelEntrypoint?: string
  contextSha256: string
  namespace: Namespace
  assertCurrent(): Promise<void>
}): Promise<PreparedPythonObjectiveMission> {
  const checks = SectionPythonProjectCheckDraftSchema.array().parse(
    copyStudioProjectJson(input.checks),
  )
  const identity = PythonProjectExecutionIdentitySchema.parse(
    copyStudioProjectJson(input.plan.identity),
  )
  const { objectivesSha256: _objectivesSha256, ...baseIdentity } = identity
  const capturedPlan = preparePythonProjectExecution(baseIdentity, input.plan.objectives)
  const capturedSnapshot = verifyStudioPythonExecutionMetadata(input.learnerSnapshot)
  const modelEntrypoint =
    input.modelEntrypoint === undefined
      ? undefined
      : StudioPortablePathSchema.parse(input.modelEntrypoint)
  const contextSha256 = input.contextSha256
  const resolve = input.namespace.resolveMemberPaths.bind(input.namespace)
  const attest = input.namespace.attest.bind(input.namespace)
  const check = input.assertCurrent
  const [plan, snapshot] = await Promise.all([capturedPlan, capturedSnapshot])
  const expected = checks.flatMap((check) =>
    isPythonProjectExecutionRule(check.rule)
      ? [{ id: check.id, rule: check.rule, ...(check.stdin ? { stdin: check.stdin } : {}) }]
      : [],
  )
  if (
    canonicalJson(plan.identity) !== canonicalJson(identity) ||
    canonicalJson(plan.objectives) !== canonicalJson(expected) ||
    identity.projectId !== snapshot.projectId ||
    identity.revision !== snapshot.revision ||
    identity.runtimeManifestSha256 !== snapshot.configuration.runtime.manifestSha256
  )
    throw new StudioPythonProjectCheckUnavailableError()
  const selections: {
    id: string
    file: string
    path: string[]
    probe: StudioPythonNamespaceProbeRecipe
  }[] = []
  for (const probe of pythonMissionRequest(plan).probes) {
    if (probe.type === 'behavior' && probe.target.kind === 'console') continue
    if (!modelEntrypoint) throw new ProjectSymbolResolutionError()
    if (probe.type === 'functionReturns') {
      selections.push({
        id: probe.id,
        file: probe.module ?? modelEntrypoint,
        path: [probe.name.normalize('NFKC')],
        probe: { type: 'projectFunctionReturns', id: probe.id, args: probe.args },
      })
    } else if (
      probe.type === 'behavior' &&
      (probe.target.kind === 'value' || probe.target.kind === 'spritePosition')
    ) {
      selections.push({
        id: probe.id,
        file: modelEntrypoint,
        path: probe.target.path.split('.').map((part) => part.normalize('NFKC')),
        probe: { type: probe.target.kind === 'value' ? 'projectValue' : 'projectSprite' },
      })
    } else throw new StudioPythonProjectCheckUnavailableError()
  }
  await check()
  const result = selections.length
    ? await resolve(selections.map(({ file, path, probe }) => ({ file, path, probe })))
    : undefined
  if (
    result &&
    (result.inputId !== 'learner' ||
      result.contextSha256 !== contextSha256 ||
      result.probes?.length !== selections.length)
  )
    throw new StudioPythonProjectCheckUnavailableError()
  const proofs = result ? [structuredClone(result)] : []
  const seen = new Set<number>()
  const bindings = (result?.probes ?? []).map((item) => {
    const selected = selections[item.lookupIndex]
    if (!selected || seen.has(item.lookupIndex))
      throw new StudioPythonProjectCheckUnavailableError()
    seen.add(item.lookupIndex)
    return { id: selected.id, probe: item.probe }
  })
  const request = await verifyPythonMissionRequest(
    bindPythonMissionRequest(plan, bindings),
    snapshot,
  )
  const issued = canonicalJson(request)
  const assertCurrent = async () => {
    await check()
    if (canonicalJson(copyStudioProjectJson(request)) !== issued)
      throw new StudioPythonProjectCheckUnavailableError()
    const receipt = await attest(proofs)
    if (receipt.contextSha256 !== contextSha256)
      throw new StudioPythonProjectCheckUnavailableError()
    await check()
  }
  await assertCurrent()
  return Object.freeze({ request, assertCurrent })
}
