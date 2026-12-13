import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { awaitWithSignal, readJsonBodyWithLimit } from '../http'
import { StudioRuntimeSelectionSchema } from './project-environment'
import { StudioPythonRuntimeError } from './python-runtime-client'
import {
  STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS,
  type StudioPythonSourceBatchRequest,
  type StudioPythonSourceInputId,
  verifyStudioPythonSourceBatchReport,
  verifyStudioPythonSourceBatchRequest,
} from './python-source-analysis'
import {
  PYTHON_SOURCE_SERVICE_LIMITS,
  StudioPythonSourceOpenSchema,
  type StudioPythonSourceReference,
  studioPythonSourceScope,
  verifyStudioPythonSourceReceipt,
  verifyStudioPythonSourceReference,
} from './python-source-service'

/** Authenticated server client only. The caller supplies protected, server-selected
 * references and current authorization, never browser pass flags/model overrides.
 */
export async function analyzeStudioPythonSourceBatch(options: {
  batch: unknown
  compilerSelection: unknown
  owner: string
  requestId: string
  executionId: string
  /** Persist with the nonce; retries must not create a new validity window. */
  issuedAt: number
  runtimeUrl: string
  runtimeToken: string
  signal: AbortSignal
  authorize(batch: StudioPythonSourceBatchRequest, signal: AbortSignal): Promise<void>
  read(
    input: StudioPythonSourceInputId,
    path: string,
    signal: AbortSignal,
  ): Promise<Uint8Array<ArrayBuffer>>
  fetchImpl?: typeof fetch
  cleanupFailed?(): void
}) {
  const {
    runtimeUrl,
    runtimeToken,
    owner,
    requestId,
    executionId,
    issuedAt,
    authorize,
    read,
    cleanupFailed,
    signal: callerSignal,
  } = options
  const selection = StudioRuntimeSelectionSchema.parse(options.compilerSelection)
  const batchPromise = verifyStudioPythonSourceBatchRequest(options.batch)
  const configuredFetch = options.fetchImpl ?? fetch
  const batch = await batchPromise
  const open = StudioPythonSourceOpenSchema.parse({
    version: 1,
    owner,
    requestId,
    executionId,
    issuedAt,
    expiresAt: issuedAt + PYTHON_SOURCE_SERVICE_LIMITS.lifetimeMs,
    requestSha256: batch.requestSha256,
    compilerSelection: selection,
    batch,
  })
  const scope = studioPythonSourceScope(open)
  const url = new URL(runtimeUrl)
  if (
    !runtimeToken ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
  )
    throw new StudioPythonRuntimeError(503, 'Serviço privado Python não configurado.')
  const base = `${url.href.replace(/\/$/, '')}/v1/python/source-inputs`
  const operationSignal = AbortSignal.any([
    callerSignal,
    AbortSignal.timeout(180_000),
    AbortSignal.timeout(Math.max(1, scope.expiresAt - Date.now())),
  ])
  const check = async (signal: AbortSignal = operationSignal) => {
    signal.throwIfAborted()
    await awaitWithSignal(() => authorize(structuredClone(batch), signal), signal)
    signal.throwIfAborted()
  }
  let retiring: Promise<void> | undefined
  const retire = () => {
    if (retiring) return retiring
    const pending = (async () => {
      // Cleanup deliberately outlives caller cancellation/permission withdrawal.
      const cleanupSignal = AbortSignal.timeout(10_000)
      try {
        const response = await awaitWithSignal(
          () =>
            configuredFetch(`${base}/remove`, {
              method: 'POST',
              redirect: 'error',
              cache: 'no-store',
              signal: cleanupSignal,
              headers: {
                Authorization: `Bearer ${runtimeToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(scope),
            }),
          cleanupSignal,
          (late) => {
            void late.body?.cancel(cleanupSignal.reason).catch(() => {})
          },
        )
        const raw: unknown = await readJsonBodyWithLimit(response, 4096, cleanupSignal)
        if (
          !response.ok ||
          !raw ||
          typeof raw !== 'object' ||
          !('ok' in raw) ||
          raw.ok !== true ||
          !('retired' in raw) ||
          raw.retired !== true ||
          !('cleanupConfirmed' in raw) ||
          raw.cleanupConfirmed !== true
        )
          throw new Error('Limpeza privada pendente.')
      } catch {
        cleanupFailed?.()
        throw new StudioPythonRuntimeError(
          503,
          'Não consegui confirmar o encerramento da análise privada.',
          'PYTHON_CLEANUP_PENDING',
        )
      }
    })().catch((error: unknown) => {
      if (retiring === pending) retiring = undefined
      throw error
    })
    retiring = pending
    return pending
  }
  async function send(
    path: string,
    body: string | Uint8Array<ArrayBuffer>,
    reference?: StudioPythonSourceReference,
    maximum = 4096,
    signal: AbortSignal = operationSignal,
  ) {
    await check(signal)
    const response = await awaitWithSignal(
      () =>
        configuredFetch(`${base}${path}`, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          signal,
          headers: {
            Authorization: `Bearer ${runtimeToken}`,
            'Content-Type': reference ? 'application/octet-stream' : 'application/json',
            ...(reference ? { 'X-Studio-Python-Source': JSON.stringify(reference) } : {}),
          },
          body,
        }),
      signal,
      (late) => {
        void late.body?.cancel(signal.reason).catch(() => {})
      },
    )
    const raw: unknown = await readJsonBodyWithLimit(response, maximum, signal)
    await check(signal)
    if (!response.ok)
      throw new StudioPythonRuntimeError(
        response.status,
        'A análise privada Python não concluiu esta revisão.',
        raw && typeof raw === 'object' && 'code' in raw && typeof raw.code === 'string'
          ? raw.code
          : undefined,
      )
    return raw
  }
  let accepted = false,
    admitted = false
  try {
    admitted = true // Removal by nonce also fences an admission whose response was lost.
    const opened = await send('', JSON.stringify(open))
    if (
      !opened ||
      typeof opened !== 'object' ||
      !('ok' in opened) ||
      opened.ok !== true ||
      !('input' in opened)
    )
      throw new StudioPythonRuntimeError(502, 'Admissão privada sem identidade.')
    const reference = await verifyStudioPythonSourceReference(opened.input)
    if (canonicalJson(reference.scope) !== canonicalJson(scope))
      throw new StudioPythonRuntimeError(502, 'A análise privada pertence a outro contexto.')
    const sent = new Set<string>()
    for (const input of batch.inputs)
      for (const file of input.snapshot.files.filter(
        (file) => file.kind === 'source' && /\.pyi?$/.test(file.path),
      )) {
        if (sent.has(file.sha256)) continue
        await check()
        const bytes = new Uint8Array(
          await awaitWithSignal(() => read(input.id, file.path, operationSignal), operationSignal),
        )
        const sha = Array.from(
          new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
          (value) => value.toString(16).padStart(2, '0'),
        ).join('')
        if (bytes.byteLength !== file.byteLength || sha !== file.sha256)
          throw new StudioPythonRuntimeError(400, 'Uma fonte mudou antes do envio privado.')
        const uploaded = await send(`/upload/${file.sha256}`, bytes, reference)
        if (
          !uploaded ||
          typeof uploaded !== 'object' ||
          !('file' in uploaded) ||
          !uploaded.file ||
          typeof uploaded.file !== 'object' ||
          !('sha256' in uploaded.file) ||
          uploaded.file.sha256 !== file.sha256 ||
          !('bytes' in uploaded.file) ||
          uploaded.file.bytes !== file.byteLength
        )
          throw new StudioPythonRuntimeError(502, 'O serviço não confirmou os bytes privados.')
        sent.add(file.sha256)
      }
    const result = await send(
      '/analyze',
      JSON.stringify(reference),
      undefined,
      STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.reportBytes + 16_384,
    )
    if (
      !result ||
      typeof result !== 'object' ||
      !('ok' in result) ||
      result.ok !== true ||
      !('report' in result)
    )
      throw new StudioPythonRuntimeError(502, 'O serviço privado não devolveu evidência.')
    const report = await verifyStudioPythonSourceBatchReport(result.report, batch)
    const receipt =
      'receipt' in result ? await verifyStudioPythonSourceReceipt(result.receipt) : undefined
    if (Boolean(receipt) !== report.inputs.every((input) => input.status === 'passed'))
      throw new StudioPythonRuntimeError(502, 'Comprovante não corresponde à compilação.')
    if (
      receipt &&
      (canonicalJson(receipt.reference) !== canonicalJson(reference) ||
        receipt.contextSha256 !== batch.contextSha256 ||
        canonicalJson(receipt.compiler) !== canonicalJson(batch.compiler) ||
        receipt.reportSha256 !== (await sha256Hex(canonicalJson(report))) ||
        receipt.learner.projectId !== batch.inputs[0]!.snapshot.projectId ||
        receipt.learner.revision !== batch.inputs[0]!.snapshot.revision ||
        receipt.learner.executionRuntimeManifestSha256 !==
          batch.inputs[0]!.snapshot.configuration.runtime.manifestSha256 ||
        receipt.learner.pythonVersion !== batch.compiler.pythonVersion)
    )
      throw new StudioPythonRuntimeError(502, 'O comprovante pertence a outra análise privada.')
    await check()
    if (!receipt) await retire()
    const expectedReceiptJson = receipt ? canonicalJson(receipt) : undefined
    const receiptSha256 = receipt?.receiptSha256
    const attest = async () => {
      if (!expectedReceiptJson || !receiptSha256)
        throw new StudioPythonRuntimeError(409, 'A análise não tem comprovante de compilação.')
      const signal = AbortSignal.any([
        callerSignal,
        AbortSignal.timeout(30_000),
        AbortSignal.timeout(Math.max(1, scope.expiresAt - Date.now())),
      ])
      const raw = await send(
        '/receipt',
        JSON.stringify({ reference, receiptSha256 }),
        undefined,
        8192,
        signal,
      )
      if (
        !raw ||
        typeof raw !== 'object' ||
        !('ok' in raw) ||
        raw.ok !== true ||
        !('receipt' in raw)
      )
        throw new StudioPythonRuntimeError(502, 'O serviço não atestou o comprovante privado.')
      const current = await verifyStudioPythonSourceReceipt(raw.receipt)
      if (canonicalJson(current) !== expectedReceiptJson)
        throw new StudioPythonRuntimeError(502, 'O comprovante atestado pertence a outro contexto.')
      await check(signal)
      return current
    }
    accepted = true
    return { report, ...(receipt ? { receipt: structuredClone(receipt) } : {}), attest, retire }
  } finally {
    if (admitted && !accepted) await retire()
  }
}
