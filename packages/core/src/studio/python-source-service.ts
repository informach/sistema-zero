import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { StudioProjectIdSchema } from './project-document'
import { StudioRuntimeSelectionSchema, StudioSha256Schema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import {
  StudioPythonSourceBatchRequestSchema,
  StudioPythonSourceCompilerSchema,
  verifyStudioPythonSourceBatchRequest,
} from './python-source-analysis'
import { STUDIO_EXECUTION_ID_PATTERN } from './runtime-identity'

export const PYTHON_SOURCE_SERVICE_LIMITS = Object.freeze({
  lifetimeMs: 15 * 60_000,
  jobMs: 120_000,
  cleanupMs: 5000,
  retentionMs: 60_000,
  metadataChunkBytes: 64 * 1024,
  openBytes: 2 * 1024 * 1024 + 4096,
})
const scopeFields = {
  owner: StudioSha256Schema,
  requestId: z.uuid(),
  executionId: z.string().regex(STUDIO_EXECUTION_ID_PATTERN),
  issuedAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  expiresAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  requestSha256: StudioSha256Schema,
  compilerSelection: StudioRuntimeSelectionSchema,
}
export const StudioPythonSourceScopeSchema = z
  .strictObject(scopeFields)
  .refine(
    (scope) => scope.expiresAt === scope.issuedAt + PYTHON_SOURCE_SERVICE_LIMITS.lifetimeMs,
    'Prazo da análise privada inválido.',
  )
export type StudioPythonSourceScope = z.infer<typeof StudioPythonSourceScopeSchema>
export const StudioPythonSourceOpenSchema = z
  .strictObject({
    version: z.literal(1),
    ...scopeFields,
    batch: StudioPythonSourceBatchRequestSchema,
  })
  .refine(
    (value) =>
      value.requestSha256 === value.batch.requestSha256 &&
      value.compilerSelection.manifestSha256 === value.batch.compiler.manifestSha256 &&
      value.expiresAt === value.issuedAt + PYTHON_SOURCE_SERVICE_LIMITS.lifetimeMs,
    'O pedido não corresponde ao lote privado.',
  )
export type StudioPythonSourceOpen = z.infer<typeof StudioPythonSourceOpenSchema>
export const StudioPythonSourceReferenceSchema = z.strictObject({
  version: z.literal(1),
  kind: z.literal('python-source-analysis'),
  jobId: StudioSha256Schema,
  generation: z.uuid(),
  scope: StudioPythonSourceScopeSchema,
})
export type StudioPythonSourceReference = z.infer<typeof StudioPythonSourceReferenceSchema>
export function studioPythonSourceScope(open: StudioPythonSourceOpen): StudioPythonSourceScope {
  const { owner, requestId, executionId, issuedAt, expiresAt, requestSha256, compilerSelection } =
    open
  return StudioPythonSourceScopeSchema.parse({
    owner,
    requestId,
    executionId,
    issuedAt,
    expiresAt,
    requestSha256,
    compilerSelection,
  })
}
export async function studioPythonSourceJobId(scopeInput: unknown) {
  const scope = StudioPythonSourceScopeSchema.parse(scopeInput)
  return sha256Hex(canonicalJson(['private-python-source-job-v1', scope.owner, scope.requestId]))
}
/** Caller-owned scope and project metadata are captured before any await. This grants no access. */
export async function verifyStudioPythonSourceOpen(raw: unknown, now = Date.now()) {
  const open = StudioPythonSourceOpenSchema.parse(
    copyStudioProjectJson(raw, {
      nodes: 100_000,
      textChars: PYTHON_SOURCE_SERVICE_LIMITS.openBytes,
      depth: 40,
    }),
  )
  assertStudioPythonSourceLifetime(studioPythonSourceScope(open), now)
  await verifyStudioPythonSourceBatchRequest(open.batch)
  const lengths = new Map<string, number>()
  for (const input of open.batch.inputs)
    for (const file of input.snapshot.files.filter(
      (file) => file.kind === 'source' && /\.pyi?$/.test(file.path),
    )) {
      if (lengths.has(file.sha256) && lengths.get(file.sha256) !== file.byteLength)
        throw new Error('O lote repete um hash com tamanhos diferentes.')
      lengths.set(file.sha256, file.byteLength)
    }
  return open
}
export function assertStudioPythonSourceLifetime(scope: StudioPythonSourceScope, now = Date.now()) {
  if (!Number.isSafeInteger(now) || scope.issuedAt > now + 5000 || scope.expiresAt <= now)
    throw new Error('A análise privada expirou ou tem horário inválido.')
}
const proofContentSchema = z.strictObject({
  version: z.literal(1),
  kind: z.literal('python-source-compilation'),
  reference: StudioPythonSourceReferenceSchema,
  contextSha256: StudioSha256Schema,
  compiler: StudioPythonSourceCompilerSchema,
  reportSha256: StudioSha256Schema,
  learner: z.strictObject({
    projectId: StudioProjectIdSchema,
    revision: StudioSha256Schema,
    executionRuntimeManifestSha256: StudioSha256Schema,
    pythonVersion: z.string().max(32),
  }),
})
export const StudioPythonSourceReceiptSchema = proofContentSchema.extend({
  receiptSha256: StudioSha256Schema,
})
export type StudioPythonSourceReceipt = z.infer<typeof StudioPythonSourceReceiptSchema>
function assertReceiptIdentity(content: z.infer<typeof proofContentSchema>) {
  if (
    content.compiler.manifestSha256 !== content.reference.scope.compilerSelection.manifestSha256 ||
    content.learner.pythonVersion !== content.compiler.pythonVersion
  )
    throw new Error('O comprovante não corresponde ao compilador admitido.')
}
/** A syntax-only receipt, never a verdict or permission; only the service may mint/attest it. */
export async function createStudioPythonSourceReceipt(
  raw: unknown,
): Promise<StudioPythonSourceReceipt> {
  const content = proofContentSchema.parse(raw)
  assertReceiptIdentity(content)
  await verifyStudioPythonSourceReference(content.reference)
  return { ...content, receiptSha256: await sha256Hex(canonicalJson(content)) }
}
export async function verifyStudioPythonSourceReceipt(
  raw: unknown,
): Promise<StudioPythonSourceReceipt> {
  const receipt = StudioPythonSourceReceiptSchema.parse(raw)
  const { receiptSha256, ...content } = receipt
  assertReceiptIdentity(content)
  await verifyStudioPythonSourceReference(content.reference)
  if (receiptSha256 !== (await sha256Hex(canonicalJson(content))))
    throw new Error('O comprovante de compilação foi alterado.')
  return receipt
}
export const StudioPythonSourceJobStateSchema = z
  .strictObject({
    version: z.literal(1),
    stateVersion: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    reference: StudioPythonSourceReferenceSchema,
    status: z.enum(['uploading', 'running', 'succeeded', 'failed', 'cancelled']),
    configuration: StudioSha256Schema.optional(),
    deadline: z.number().int().nonnegative().optional(),
    retired: z.boolean(),
    sandboxCreated: z.boolean(),
    cleanupConfirmed: z.boolean(),
    receipt: StudioPythonSourceReceiptSchema.optional(),
  })
  .superRefine((state, ctx) => {
    if ((state.status === 'uploading' || state.status === 'running') && !state.configuration)
      ctx.addIssue({ code: 'custom', message: 'Admissão sem configuração de compilador.' })
    if (
      state.status === 'running' &&
      (!state.deadline || state.deadline > state.reference.scope.expiresAt)
    )
      ctx.addIssue({ code: 'custom', message: 'Prazo de execução da análise inválido.' })
    if (state.status === 'succeeded' && (!state.sandboxCreated || !state.cleanupConfirmed))
      ctx.addIssue({ code: 'custom', message: 'A análise não encerrou seu sandbox.' })
    if (
      state.receipt &&
      (state.status !== 'succeeded' ||
        canonicalJson(state.receipt.reference) !== canonicalJson(state.reference))
    )
      ctx.addIssue({ code: 'custom', message: 'Comprovante fora do job compilado.' })
  })
export type StudioPythonSourceJobState = z.infer<typeof StudioPythonSourceJobStateSchema>

export async function verifyStudioPythonSourceReference(
  raw: unknown,
): Promise<StudioPythonSourceReference> {
  const reference = StudioPythonSourceReferenceSchema.parse(raw)
  if (reference.jobId !== (await studioPythonSourceJobId(reference.scope)))
    throw new Error('A análise pertence a outro coordenador.')
  return reference
}
