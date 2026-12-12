import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { StudioProjectIdSchema } from './project-document'
import { StudioRuntimeSelectionSchema, StudioSha256Schema } from './project-environment'
import { copyStudioProjectJson } from './project-json'
import {
  StudioPythonExecutionMetadataSchema,
  verifyStudioPythonExecutionMetadata,
} from './python-execution-content'
import { StudioPythonNamespaceSdkSchema } from './python-namespace-sdk'
import { StudioPythonSdkImportsSchema } from './python-sdk-curation'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from './python-sdk-curation-source'
import { STUDIO_EXECUTION_ID_PATTERN } from './runtime-identity'

export const PYTHON_SDK_SERVICE_LIMITS = Object.freeze({
  lifetimeMs: 15 * 60_000,
  jobMs: 120_000,
  runnerMs: 105_000,
  cleanupMs: 5000,
  retentionMs: 60_000,
  metadataChunkBytes: 64 * 1024,
  requestBytes: 2 * 1024 * 1024,
  rawReportBytes: 4 * 1024 * 1024 + 64 * 1024,
  responseBytes: 2 * 1024 * 1024 + 64 * 1024,
})
const contentSchema = z.strictObject({
  version: z.literal(1),
  contextSha256: StudioSha256Schema,
  curatorSha256: StudioSha256Schema,
  target: StudioPythonExecutionMetadataSchema,
  imports: StudioPythonSdkImportsSchema,
})
export const StudioPythonSdkRequestSchema = contentSchema.extend({
  requestSha256: StudioSha256Schema,
})
export type StudioPythonSdkRequest = z.infer<typeof StudioPythonSdkRequestSchema>
export async function createStudioPythonSdkRequest(raw: unknown): Promise<StudioPythonSdkRequest> {
  const content = contentSchema.parse(
    copyStudioProjectJson(raw, {
      nodes: 20_000,
      textChars: PYTHON_SDK_SERVICE_LIMITS.requestBytes,
      depth: 40,
    }),
  )
  if (content.curatorSha256 !== (await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE)))
    throw new Error('O curador privado mudou.')
  if (
    new TextEncoder().encode(JSON.stringify(content)).byteLength >
    PYTHON_SDK_SERVICE_LIMITS.requestBytes
  )
    throw new Error('Pedido SDK excessivo.')
  await verifyStudioPythonExecutionMetadata(content.target)
  return { ...content, requestSha256: await sha256Hex(canonicalJson(content)) }
}
export async function verifyStudioPythonSdkRequest(raw: unknown) {
  const parsed = StudioPythonSdkRequestSchema.parse(
    copyStudioProjectJson(raw, {
      nodes: 20_000,
      textChars: PYTHON_SDK_SERVICE_LIMITS.requestBytes,
      depth: 40,
    }),
  )
  const { requestSha256, ...content } = parsed
  const expected = await createStudioPythonSdkRequest(content)
  if (expected.requestSha256 !== requestSha256)
    throw new Error('O pedido de curadoria foi alterado.')
  return expected
}
export const StudioPythonSdkScopeSchema = z
  .strictObject({
    owner: StudioSha256Schema,
    requestId: z.uuid(),
    executionId: z.string().regex(STUDIO_EXECUTION_ID_PATTERN),
    issuedAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    expiresAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    requestSha256: StudioSha256Schema,
    runtimeSelection: StudioRuntimeSelectionSchema,
  })
  .refine((scope) => scope.expiresAt === scope.issuedAt + PYTHON_SDK_SERVICE_LIMITS.lifetimeMs)
export type StudioPythonSdkScope = z.infer<typeof StudioPythonSdkScopeSchema>
export function assertStudioPythonSdkLifetime(scope: StudioPythonSdkScope, now = Date.now()) {
  if (!Number.isSafeInteger(now) || scope.issuedAt > now + 5000 || scope.expiresAt <= now)
    throw new Error('A curadoria privada expirou.')
}
export const StudioPythonSdkOpenSchema = z.strictObject({
  version: z.literal(1),
  scope: StudioPythonSdkScopeSchema,
  request: StudioPythonSdkRequestSchema,
})
export async function verifyStudioPythonSdkOpen(raw: unknown, now = Date.now()) {
  const open = StudioPythonSdkOpenSchema.parse(
    copyStudioProjectJson(raw, {
      nodes: 21_000,
      textChars: PYTHON_SDK_SERVICE_LIMITS.requestBytes,
      depth: 40,
    }),
  )
  assertStudioPythonSdkLifetime(open.scope, now)
  const request = await verifyStudioPythonSdkRequest(open.request)
  if (
    open.scope.requestSha256 !== request.requestSha256 ||
    canonicalJson(open.scope.runtimeSelection) !==
      canonicalJson(request.target.configuration.runtime)
  )
    throw new Error('O escopo não corresponde ao SDK original.')
  return { ...open, request }
}
export const StudioPythonSdkReferenceSchema = z.strictObject({
  version: z.literal(1),
  kind: z.literal('python-sdk-curation'),
  jobId: StudioSha256Schema,
  generation: z.uuid(),
  scope: StudioPythonSdkScopeSchema,
})
export type StudioPythonSdkReference = z.infer<typeof StudioPythonSdkReferenceSchema>
export async function studioPythonSdkJobId(raw: unknown) {
  const scope = StudioPythonSdkScopeSchema.parse(raw)
  return sha256Hex(canonicalJson(['private-python-sdk-job-v1', scope.owner, scope.requestId]))
}
export async function verifyStudioPythonSdkReference(raw: unknown) {
  const reference = StudioPythonSdkReferenceSchema.parse(raw)
  if (reference.jobId !== (await studioPythonSdkJobId(reference.scope)))
    throw new Error('A curadoria pertence a outro coordenador.')
  return reference
}
const receiptContent = z.strictObject({
  version: z.literal(1),
  kind: z.literal('python-sdk-namespace'),
  reference: StudioPythonSdkReferenceSchema,
  configuration: StudioSha256Schema,
  contextSha256: StudioSha256Schema,
  curatorSha256: StudioSha256Schema,
  target: z.strictObject({
    projectId: StudioProjectIdSchema,
    revision: StudioSha256Schema,
    runtimeManifestSha256: StudioSha256Schema,
  }),
  sdkSha256: StudioSha256Schema,
})
export const StudioPythonSdkReceiptSchema = receiptContent.extend({
  receiptSha256: StudioSha256Schema,
})
export type StudioPythonSdkReceipt = z.infer<typeof StudioPythonSdkReceiptSchema>
/** Digest only; authority comes from the current S2S coordinator attestation and caller lease. */
export async function createStudioPythonSdkReceipt(raw: unknown) {
  const receipt = receiptContent.parse(raw)
  await verifyStudioPythonSdkReference(receipt.reference)
  if (
    receipt.target.runtimeManifestSha256 !==
      receipt.reference.scope.runtimeSelection.manifestSha256 ||
    receipt.curatorSha256 !== (await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE))
  )
    throw new Error('O comprovante não corresponde ao SDK/curador.')
  return { ...receipt, receiptSha256: await sha256Hex(canonicalJson(receipt)) }
}
export async function verifyStudioPythonSdkReceipt(
  raw: unknown,
  requestInput?: StudioPythonSdkRequest,
  sdkInput?: unknown,
) {
  const parsed = StudioPythonSdkReceiptSchema.parse(raw)
  const sdk = sdkInput === undefined ? undefined : StudioPythonNamespaceSdkSchema.parse(sdkInput)
  const { receiptSha256, ...content } = parsed
  const [expected, request] = await Promise.all([
    createStudioPythonSdkReceipt(content),
    requestInput ? verifyStudioPythonSdkRequest(requestInput) : undefined,
  ])
  if (expected.receiptSha256 !== receiptSha256) throw new Error('O comprovante SDK foi alterado.')
  if (request) {
    if (
      parsed.reference.scope.requestSha256 !== request.requestSha256 ||
      parsed.contextSha256 !== request.contextSha256 ||
      parsed.target.projectId !== request.target.projectId ||
      parsed.target.revision !== request.target.revision ||
      parsed.target.runtimeManifestSha256 !== request.target.configuration.runtime.manifestSha256
    )
      throw new Error('O comprovante pertence a outro alvo/contexto.')
  }
  if (sdk) {
    if (
      sdk.projectRevision !== parsed.target.revision ||
      sdk.runtimeManifestSha256 !== parsed.target.runtimeManifestSha256 ||
      (await sha256Hex(canonicalJson(sdk))) !== parsed.sdkSha256
    )
      throw new Error('O inventário SDK foi alterado.')
  }
  return parsed
}

export const StudioPythonSdkStateSchema = z
  .strictObject({
    version: z.literal(1),
    stateVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    reference: StudioPythonSdkReferenceSchema,
    status: z.enum(['prepared', 'running', 'succeeded', 'failed', 'cancelled']),
    configuration: StudioSha256Schema.optional(),
    deadline: z.number().int().nonnegative().optional(),
    retired: z.boolean(),
    sandboxCreated: z.boolean(),
    cleanupConfirmed: z.boolean(),
    receipt: StudioPythonSdkReceiptSchema.optional(),
  })
  .superRefine((state, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (['prepared', 'running'].includes(state.status) && !state.configuration)
      fail('Curadoria sem catálogo admitido.')
    if (
      state.status === 'running' &&
      (!state.deadline || state.deadline > state.reference.scope.expiresAt)
    )
      fail('Prazo de curadoria inválido.')
    if (
      state.status === 'succeeded' &&
      (!state.sandboxCreated || !state.cleanupConfirmed || !state.receipt)
    )
      fail('Curadoria sem resultado/limpeza confirmados.')
    if (
      state.receipt &&
      (state.status !== 'succeeded' ||
        canonicalJson(state.receipt.reference) !== canonicalJson(state.reference) ||
        state.receipt.configuration !== state.configuration)
    )
      fail('Recibo fora da curadoria original.')
  })
export type StudioPythonSdkState = z.infer<typeof StudioPythonSdkStateSchema>
