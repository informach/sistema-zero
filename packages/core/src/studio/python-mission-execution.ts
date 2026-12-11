import { z } from 'zod'
import { canonicalJson } from '../creations/content-fingerprint'
import {
  EXECUTION_LIMITS,
  type ExecutionStep,
  isExecutionStep,
  isExecutionValuePath,
} from '../learning/project-execution'
import {
  PythonProjectExecutionIdentitySchema,
  type PythonProjectExecutionPlan,
  PythonProjectExecutionReportSchema,
  pythonProjectExecutionProbes,
} from '../learning/python-project-execution'
import { StudioProjectIdSchema } from './project-document'
import { copyStudioProjectJson } from './project-json'
import { verifyStudioPythonExecutionMetadata } from './python-execution-content'
import {
  StudioPythonInspectionReportSchema,
  verifyStudioPythonInspectionReport,
  verifyStudioPythonStructureEvidence,
} from './python-inspection'
import { StudioPythonMissionProbeSchema } from './python-mission-observation'
import {
  PythonMissionSelectionSchema,
  verifyPythonMissionSelection,
} from './python-mission-selection'
import { StudioPythonModuleAddressSchema } from './python-module-probe'
import {
  StudioPythonPlaytestRecipeSchema,
  StudioPythonPlaytestReportSchema,
  verifyStudioPythonPlaytestReport,
} from './python-playtest'

export const PYTHON_MISSION_LIMITS = Object.freeze({
  requestBytes: 128_000,
  responseBytes: 3 * 1024 * 1024,
  jobMs: 140_000,
  runnerMs: 125_000,
  callerMs: 150_000,
})
const input = z
  .array(
    z
      .string()
      .max(4096)
      .regex(/^[^\r\n]*$/),
  )
  .max(4)
  .optional()
const identifierPath = z
  .string()
  .max(200)
  .refine((value) => isExecutionValuePath(value, 'python'))
const target = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('value'), path: identifierPath }),
  z.strictObject({ kind: z.literal('console') }),
  z.strictObject({ kind: z.literal('projectValue'), address: StudioPythonModuleAddressSchema }),
  z.strictObject({
    kind: z.literal('projectSpritePosition'),
    address: StudioPythonModuleAddressSchema,
    axis: z.enum(['x', 'y']),
  }),
  z.strictObject({
    kind: z.literal('spritePosition'),
    path: identifierPath,
    axis: z.enum(['x', 'y']),
  }),
])
type MissionStep = Exclude<ExecutionStep, { action: 'clickTarget' }>
const behavior = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/),
  type: z.literal('behavior'),
  stdin: input,
  steps: z
    .array(
      z.custom<MissionStep>(
        (step) =>
          isExecutionStep(step) &&
          step.action !== 'clickTarget' &&
          step.action !== 'approachSprite' &&
          step.action !== 'approachObject3d',
      ),
    )
    .max(EXECUTION_LIMITS.maxSteps),
  target,
  observation: z
    .strictObject({
      type: z.literal('idleBeforeAction'),
      idleMs: z.number().int().positive().max(EXECUTION_LIMITS.maxIdleBaselineMs),
    })
    .optional(),
})
export const PythonProjectExecutionProbeSchema = z.discriminatedUnion('type', [
  behavior,
  StudioPythonMissionProbeSchema.options[2].extend({ stdin: input }),
  StudioPythonMissionProbeSchema.options[4].extend({ stdin: input }),
])
export type PythonProjectExecutionProbe = z.infer<typeof PythonProjectExecutionProbeSchema>
export function pythonMissionProbeBudget(probe: PythonProjectExecutionProbe) {
  return (
    (probe.stdin?.length ?? 0) * 1000 +
    (probe.type === 'functionReturns' || probe.type === 'projectFunctionReturns'
      ? probe.args.length * 2000
      : (probe.observation?.idleMs ?? 0) +
        probe.steps.reduce(
          (sum, step) =>
            sum +
            (step.action === 'wait' ? step.ms : step.action === 'press' ? (step.holdMs ?? 80) : 0),
          0,
        ))
  )
}
export const PythonProjectExecutionRequestSchema = z
  .strictObject({
    version: z.literal(1),
    identity: PythonProjectExecutionIdentitySchema,
    probes: z.array(PythonProjectExecutionProbeSchema).min(1).max(EXECUTION_LIMITS.maxObjectives),
  })
  .superRefine((request, context) => {
    if (
      new Set(request.probes.map((probe) => probe.id)).size !== request.probes.length ||
      request.probes.reduce((sum, probe) => sum + pythonMissionProbeBudget(probe), 0) >
        EXECUTION_LIMITS.maxSectionWaitMs ||
      request.probes.some(
        (probe) =>
          probe.type === 'behavior' &&
          (pythonMissionProbeBudget(probe) >
            EXECUTION_LIMITS.maxTotalWaitMs + EXECUTION_LIMITS.maxIdleBaselineMs ||
            ((probe.target.kind === 'spritePosition' ||
              probe.target.kind === 'projectSpritePosition') &&
              (!probe.observation ||
                probe.steps.length !== 1 ||
                probe.steps[0]?.action !== 'press')) ||
            (probe.observation &&
              probe.target.kind !== 'spritePosition' &&
              probe.target.kind !== 'projectSpritePosition')),
      )
    )
      context.addIssue({
        code: 'custom',
        message: 'As sondas Python são duplicadas, incoerentes ou excedem o orçamento.',
      })
  })
export type PythonProjectExecutionRequest = z.infer<typeof PythonProjectExecutionRequestSchema>
export function pythonMissionRequest(
  plan: PythonProjectExecutionPlan,
): PythonProjectExecutionRequest {
  return PythonProjectExecutionRequestSchema.parse({
    version: 1,
    identity: plan.identity,
    probes: pythonProjectExecutionProbes(plan).map((probe, index) => ({
      ...probe,
      ...(plan.objectives[index]?.stdin ? { stdin: plan.objectives[index].stdin } : {}),
    })),
  })
}
export function pythonMissionRecipe(probe: PythonProjectExecutionProbe) {
  return StudioPythonPlaytestRecipeSchema.parse({
    version: 1,
    mission: true,
    capture: false,
    observeMs: 250,
    stdin: probe.stdin ?? [],
    keys: [],
    clicks: [],
    requireGraphics: false,
  })
}
const resolvedBindingSchema = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/),
  probe: z.discriminatedUnion('type', [
    StudioPythonMissionProbeSchema.options[3],
    StudioPythonMissionProbeSchema.options[4],
    StudioPythonMissionProbeSchema.options[5],
  ]),
})
/** Host-only selectors from the verified namespace; no expected values cross this boundary. */
export function bindPythonMissionRequest(plan: PythonProjectExecutionPlan, raw: unknown) {
  const bindings = z
    .array(resolvedBindingSchema)
    .max(EXECUTION_LIMITS.maxObjectives)
    .parse(
      copyStudioProjectJson(raw, {
        nodes: 20_000,
        depth: 64,
        textChars: PYTHON_MISSION_LIMITS.requestBytes,
      }),
    )
  const remaining = new Map(bindings.map((binding) => [binding.id, binding.probe]))
  if (remaining.size !== bindings.length) throw new Error('Seleções Python duplicadas.')
  const request = pythonMissionRequest(plan)
  const probes = request.probes.map((probe) => {
    if (probe.type === 'behavior' && probe.target.kind === 'console') return probe
    const selected = remaining.get(probe.id)
    if (!selected) throw new Error('Falta a seleção verificada do objetivo Python.')
    remaining.delete(probe.id)
    if (probe.type === 'functionReturns') {
      if (
        selected.type !== 'projectFunctionReturns' ||
        selected.id !== probe.id ||
        canonicalJson(selected.args) !== canonicalJson(probe.args)
      )
        throw new Error('A seleção alterou os casos da função Python.')
      return { ...selected, ...(probe.stdin ? { stdin: probe.stdin } : {}) }
    }
    if (probe.type !== 'behavior') throw new Error('Tipo de seleção Python incoerente.')
    if (probe.target.kind === 'value' && selected.type === 'projectValue')
      return { ...probe, target: { kind: 'projectValue' as const, address: selected.address } }
    if (probe.target.kind === 'spritePosition' && selected.type === 'projectSprite')
      return {
        ...probe,
        target: {
          kind: 'projectSpritePosition' as const,
          address: selected.address,
          axis: probe.target.axis,
        },
      }
    throw new Error('A seleção não corresponde ao alvo do objetivo Python.')
  })
  if (remaining.size) throw new Error('Seleção de um objetivo Python não solicitado.')
  return PythonProjectExecutionRequestSchema.parse({ ...request, probes })
}
export function pythonMissionCanonicalType(probe: PythonProjectExecutionProbe) {
  return probe.type === 'projectFunctionReturns' ? 'functionReturns' : probe.type
}
/** A concept-only objective still needs an actual responsive, error-free program. */
export function pythonProjectStructureRecipe() {
  return StudioPythonPlaytestRecipeSchema.parse({
    version: 1,
    mission: true,
    capture: false,
    observeMs: 250,
    stdin: [],
    keys: [],
    clicks: [],
    requireGraphics: false,
  })
}
export const PythonMissionExecutionArtifactsSchema = z.strictObject({
  mission: PythonProjectExecutionReportSchema,
  executions: z
    .array(
      z.strictObject({
        id: z.string().min(1).max(100),
        report: StudioPythonPlaytestReportSchema,
        selection: PythonMissionSelectionSchema.optional(),
      }),
    )
    .min(1)
    .max(EXECUTION_LIMITS.maxObjectives),
})
export const PythonMissionValidationReportSchema = z.strictObject({
  version: z.literal(1),
  projectId: StudioProjectIdSchema,
  status: z.enum(['passed', 'failed']),
  inspection: StudioPythonInspectionReportSchema,
  mission: PythonProjectExecutionReportSchema.optional(),
  executions: z
    .array(
      z.strictObject({
        id: z.string().min(1).max(100),
        report: StudioPythonPlaytestReportSchema,
        selection: PythonMissionSelectionSchema.optional(),
      }),
    )
    .min(1)
    .max(EXECUTION_LIMITS.maxObjectives)
    .optional(),
})
export type PythonMissionValidationReport = z.infer<typeof PythonMissionValidationReportSchema>

export async function verifyPythonMissionRequest(raw: unknown, snapshotInput: unknown) {
  const request = PythonProjectExecutionRequestSchema.parse(
    copyStudioProjectJson(raw, {
      nodes: 20_000,
      depth: 64,
      textChars: PYTHON_MISSION_LIMITS.requestBytes,
    }),
  )
  const snapshot = await verifyStudioPythonExecutionMetadata(snapshotInput)
  if (
    request.identity.projectId !== snapshot.projectId ||
    request.identity.revision !== snapshot.revision ||
    request.identity.runtimeManifestSha256 !== snapshot.configuration.runtime.manifestSha256
  )
    throw new Error('As sondas não pertencem à revisão Python solicitada.')
  for (const probe of request.probes) {
    const address =
      probe.type === 'projectFunctionReturns'
        ? probe.address
        : probe.type === 'behavior' &&
            (probe.target.kind === 'projectValue' || probe.target.kind === 'projectSpritePosition')
          ? probe.target.address
          : undefined
    for (const module of address?.modules ?? []) {
      const file = snapshot.files.find(
        (file) => file.path === module.file && file.kind === 'source',
      )
      if (
        !file ||
        file.sha256 !== module.sha256 ||
        (module.name === '__main__' && module.file !== snapshot.configuration.python.entrypoint)
      )
        throw new Error('A seleção Python não pertence aos módulos da revisão solicitada.')
    }
  }
  return request
}

/** Authenticated service evidence; never accepts learner browser feedback. */
export async function verifyPythonMissionValidationReport(
  raw: unknown,
  snapshotInput: unknown,
  requestInput: unknown,
  structure: boolean,
) {
  // Capture every boundary before hashing can yield to edits in the caller.
  const requestJson = copyStudioProjectJson(requestInput, {
    nodes: 20_000,
    depth: 64,
    textChars: PYTHON_MISSION_LIMITS.requestBytes,
  })
  const report = PythonMissionValidationReportSchema.parse(copyStudioProjectJson(raw))
  const snapshot = await verifyStudioPythonExecutionMetadata(snapshotInput)
  const request = await verifyPythonMissionRequest(requestJson, snapshot)
  if (report.projectId !== snapshot.projectId) throw new Error('Relatório de outro projeto Python.')
  const inspection = await verifyStudioPythonInspectionReport(report.inspection, snapshot)
  if (inspection.status === 'passed' && structure)
    await verifyStudioPythonStructureEvidence(inspection, snapshot)
  const compiled = inspection.status === 'passed'
  if (
    compiled !== Boolean(report.mission && report.executions) ||
    (!compiled && (report.mission || report.executions || report.status !== 'failed'))
  )
    throw new Error('As fases da verificação Python estão incompletas.')
  if (report.mission && report.executions) {
    if (
      canonicalJson(report.mission.identity) !== canonicalJson(request.identity) ||
      report.executions.length !== request.probes.length ||
      report.mission.observations.length !== request.probes.length ||
      new Set(report.executions.map((item) => item.report.runId)).size !== report.executions.length
    )
      throw new Error('A execução Python não corresponde às sondas e gerações solicitadas.')
    for (const [index, probe] of request.probes.entries()) {
      const execution = report.executions[index],
        observation = report.mission.observations[index]
      if (
        execution?.id !== probe.id ||
        observation?.id !== probe.id ||
        observation.type !== pythonMissionCanonicalType(probe)
      )
        throw new Error('A execução omitiu ou trocou uma sonda Python.')
      await verifyStudioPythonPlaytestReport(execution.report, snapshot, pythonMissionRecipe(probe))
      if (!execution.report.stopped)
        throw new Error('A execução Python não confirmou o encerramento.')
      if (canonicalJson(observation.errors ?? []) !== canonicalJson(execution.report.errors))
        throw new Error('A observação não preservou os erros da execução Python.')
      verifyPythonMissionSelection(probe, execution.selection, observation, execution.report)
    }
    if (
      (report.status === 'passed') !==
      report.executions.every((item) => item.report.status === 'passed')
    )
      throw new Error('O resultado não corresponde às execuções Python.')
  }
  if (
    new TextEncoder().encode(JSON.stringify(report)).byteLength >
    PYTHON_MISSION_LIMITS.responseBytes
  )
    throw new Error('O relatório das missões Python excede o limite.')
  return report
}
