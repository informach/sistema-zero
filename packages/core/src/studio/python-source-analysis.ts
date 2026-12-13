import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { StudioProjectIdSchema } from './project-document'
import { StudioSha256Schema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import {
  StudioPythonExecutionMetadataSchema,
  verifyStudioPythonExecutionMetadata,
} from './python-execution-content'
import {
  STUDIO_PYTHON_INSPECTION_LIMITS,
  StudioPythonInspectionFileSchema,
} from './python-inspection'
import { STUDIO_PYTHON_MATERIAL_LIMITS } from './python-material-policy'

export const STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS = Object.freeze({
  inputs: 3,
  sourceBytes: 1024 * 1024,
  filesPerInput: STUDIO_PYTHON_INSPECTION_LIMITS.files,
  requestBytes: 2 * 1024 * 1024,
  /** Original request plus the trusted compiler deployment/file manifest. */
  optionsBytes: 4 * 1024 * 1024,
  reportBytes: 3 * STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes,
  totalSourceBytes: 3 * STUDIO_PYTHON_MATERIAL_LIMITS.snapshotBytes,
  deadlineMs: STUDIO_PYTHON_INSPECTION_LIMITS.deadlineMs,
})
const limits = STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS
const inputId = z.enum(['learner', 'initial', 'solution'])
/** Identity of the COMPILER, deliberately separate from each project's execution SDK. */
export const StudioPythonSourceCompilerSchema = z.strictObject({
  manifestSha256: StudioSha256Schema,
  pythonVersion: z
    .string()
    .max(32)
    .regex(/^\d+\.\d+\.\d+$/),
  pyodideVersion: z
    .string()
    .max(32)
    .regex(/^\d+\.\d+\.\d+$/),
})
export type StudioPythonSourceCompiler = z.infer<typeof StudioPythonSourceCompilerSchema>
const contentSchema = z
  .strictObject({
    version: z.literal(1),
    /** Protected lesson/mission/library context + authoring revision, captured by the host. */
    contextSha256: StudioSha256Schema,
    compiler: StudioPythonSourceCompilerSchema,
    inputs: z
      .array(z.strictObject({ id: inputId, snapshot: StudioPythonExecutionMetadataSchema }))
      .min(1)
      .max(limits.inputs),
  })
  .superRefine((value, context) => {
    if (
      value.inputs[0]?.id !== 'learner' ||
      new Set(value.inputs.map((item) => item.id)).size !== value.inputs.length
    )
      context.addIssue({
        code: 'custom',
        message: 'As fontes não pertencem a um lote Python único.',
      })
  })
export const StudioPythonSourceBatchRequestSchema = contentSchema.safeExtend({
  requestSha256: StudioSha256Schema,
})
export type StudioPythonSourceBatchRequest = z.infer<typeof StudioPythonSourceBatchRequestSchema>
export type StudioPythonSourceInputId = z.infer<typeof inputId>
const requestJsonLimits = { nodes: 100_000, textChars: limits.requestBytes, depth: 32 }
const reportJsonLimits = { nodes: 2_400_000, textChars: limits.reportBytes, depth: 128 }

/** Selects only compilable source metadata; retains the ORIGINAL complete revision. */
export function studioPythonAnalysisSources(
  snapshot: StudioPythonSourceBatchRequest['inputs'][number]['snapshot'],
) {
  return snapshot.files.filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
}
async function verifyContent(content: z.infer<typeof contentSchema>) {
  let total = 0
  for (const input of content.inputs) {
    await verifyStudioPythonExecutionMetadata(input.snapshot)
    const sources = studioPythonAnalysisSources(input.snapshot)
    if (
      input.snapshot.configuration.python.dependencyLock.pythonVersion !==
        content.compiler.pythonVersion ||
      !sources.length ||
      sources.length > limits.filesPerInput ||
      sources.some((file) => file.byteLength > limits.sourceBytes)
    )
      throw new Error('As fontes não correspondem à versão ou aos limites do compilador Python.')
    total += sources.reduce((sum, file) => sum + file.byteLength, 0)
  }
  if (total > limits.totalSourceBytes) throw new Error('O lote excede o limite de fontes Python.')
  if (new TextEncoder().encode(JSON.stringify(content)).byteLength > limits.requestBytes)
    throw new Error('Os metadados excedem o limite do lote Python.')
}
/** No grant: caller must authorize the original projects and protected references before/after use. */
export async function prepareStudioPythonSourceBatch(
  raw: unknown,
): Promise<StudioPythonSourceBatchRequest> {
  const content = contentSchema.parse(copyStudioProjectJson(raw, requestJsonLimits))
  await verifyContent(content)
  return { ...content, requestSha256: await sha256Hex(canonicalJson(content)) }
}
export async function verifyStudioPythonSourceBatchRequest(
  raw: unknown,
): Promise<StudioPythonSourceBatchRequest> {
  const request = StudioPythonSourceBatchRequestSchema.parse(
    copyStudioProjectJson(raw, requestJsonLimits),
  )
  const { requestSha256, ...content } = request
  await verifyContent(content)
  if (requestSha256 !== (await sha256Hex(canonicalJson(content))))
    throw new Error('O lote não corresponde ao contexto e às fontes Python.')
  return request
}
const inputReport = z
  .strictObject({
    id: inputId,
    projectId: StudioProjectIdSchema,
    revision: StudioSha256Schema,
    /** Never label the compiler pin as the project's execution-runtime pin. */
    executionRuntimeManifestSha256: StudioSha256Schema,
    status: z.enum(['passed', 'failed']),
    files: z.array(StudioPythonInspectionFileSchema).min(1).max(limits.filesPerInput),
  })
  .superRefine((value, context) => {
    if (
      new Set(value.files.map((file) => file.path)).size !== value.files.length ||
      (value.status === 'passed') !== value.files.every((file) => file.status === 'passed') ||
      value.files.some((file) => file.status === 'passed' && !file.structure)
    )
      context.addIssue({
        code: 'custom',
        message: 'O lote Python não oferece evidência estrutural completa.',
      })
  })
const reportSchema = z.strictObject({
  version: z.literal(1),
  requestSha256: StudioSha256Schema,
  compiler: StudioPythonSourceCompilerSchema,
  inputs: z.array(inputReport).min(1).max(limits.inputs),
  compilation: z.strictObject({
    uniqueSources: z
      .number()
      .int()
      .min(1)
      .max(limits.inputs * limits.filesPerInput),
    cacheHits: z
      .number()
      .int()
      .min(0)
      .max(limits.inputs * limits.filesPerInput),
  }),
})
export type StudioPythonSourceBatchReport = z.infer<typeof reportSchema>

/** Service-owned compiler output only. This does NOT authorize, execute or grade any program. */
export async function verifyStudioPythonSourceBatchReport(
  raw: unknown,
  requestInput: unknown,
): Promise<StudioPythonSourceBatchReport> {
  // Capture BOTH inputs before the first await; caller edits cannot change acceptance.
  const report = reportSchema.parse(copyStudioProjectJson(raw, reportJsonLimits))
  const requestPromise = verifyStudioPythonSourceBatchRequest(requestInput)
  const request = await requestPromise
  if (
    report.requestSha256 !== request.requestSha256 ||
    canonicalJson(report.compiler) !== canonicalJson(request.compiler) ||
    report.inputs.length !== request.inputs.length ||
    report.inputs.some((input, index) => input.id !== request.inputs[index]?.id) ||
    new Set(report.inputs.map((input) => input.id)).size !== report.inputs.length
  )
    throw new Error('O relatório não pertence ao compilador e ao lote Python solicitados.')
  if (
    report.compilation.uniqueSources + report.compilation.cacheHits !==
    report.inputs.reduce((sum, input) => sum + input.files.length, 0)
  )
    throw new Error('Os contadores não correspondem às fontes do lote Python.')
  let total = 0
  for (const result of report.inputs) {
    const input = request.inputs.find((item) => item.id === result.id)
    if (
      !input ||
      result.projectId !== input.snapshot.projectId ||
      result.revision !== input.snapshot.revision ||
      result.executionRuntimeManifestSha256 !== input.snapshot.configuration.runtime.manifestSha256
    )
      throw new Error('O relatório não pertence à revisão original do projeto Python.')
    const sources = studioPythonAnalysisSources(input.snapshot)
    const byPath = new Map(sources.map((file) => [file.path, file]))
    if (
      result.files.length !== sources.length ||
      result.files.some((file) => {
        const expected = byPath.get(file.path)
        return (
          !expected ||
          expected.sha256 !== file.sha256 ||
          file.diagnostics.some(
            (diagnostic) => diagnostic.range && diagnostic.range.end > expected.byteLength,
          )
        )
      })
    )
      throw new Error('O relatório não corresponde a todas as fontes Python do projeto.')
    const size = new TextEncoder().encode(JSON.stringify(result)).byteLength
    if (size > STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes)
      throw new Error('A evidência de um projeto excede o limite do compilador.')
    total += size
  }
  if (
    total > limits.reportBytes ||
    new TextEncoder().encode(JSON.stringify(report)).byteLength > limits.reportBytes
  )
    throw new Error('A evidência do lote Python excede o limite.')
  return report
}
