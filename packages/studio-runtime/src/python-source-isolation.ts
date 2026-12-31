import { awaitWithSignal } from '@sistemazero/core/http'
import {
  studioPythonLogicalFiles,
  studioPythonRuntimeRoute,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import { PYTHON_SOURCE_ANALYSIS_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import { pythonFrameContentSecurityPolicy } from '@sistemazero/core/studio/python-runtime-policy'
import {
  STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS,
  type StudioPythonSourceInputId,
  studioPythonAnalysisSources,
  verifyStudioPythonSourceBatchReport,
  verifyStudioPythonSourceBatchRequest,
} from '@sistemazero/core/studio/python-source-analysis'
import { PYTHON_SOURCE_SERVICE_LIMITS } from '@sistemazero/core/studio/python-source-service'
import { verifiedPythonFileStream } from './python-file-stream'
import { type PythonInspectionSandbox, pythonCopyBatches } from './python-inspection'

/** Private compile-only preparation. Neither model bytes nor the new SDK are
 * relabelled as a learner execution snapshot. Every exit destroys this owned SDK.
 */
export async function runIsolatedPythonSourceAnalysis(options: {
  request: unknown
  approvedDeployment: unknown
  signal: AbortSignal
  assertCurrent(): void
  createSandbox(): PythonInspectionSandbox
  readRuntime(path: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>
  readSource(
    input: StudioPythonSourceInputId,
    path: string,
    signal: AbortSignal,
  ): Promise<ReadableStream<Uint8Array>>
}) {
  const signal = AbortSignal.any([
    options.signal,
    AbortSignal.timeout(PYTHON_SOURCE_SERVICE_LIMITS.jobMs),
  ])
  const check = () => {
    signal.throwIfAborted()
    options.assertCurrent()
  }
  check()
  const [request, deployment] = await Promise.all([
    verifyStudioPythonSourceBatchRequest(options.request),
    verifyStudioPythonDeployment(options.approvedDeployment),
  ])
  check()
  if (
    request.compiler.manifestSha256 !== deployment.release.manifestSha256 ||
    request.compiler.pythonVersion !== deployment.distribution.pythonVersion ||
    request.compiler.pyodideVersion !== deployment.distribution.pyodideVersion ||
    !deployment.distribution.features.includes(PYTHON_SOURCE_ANALYSIS_FEATURE)
  )
    throw new Error('Compilador privado não corresponde ao deployment aprovado.')
  const sandbox = options.createSandbox()
  const cwd = `/workspace/python-source-analysis/${crypto.randomUUID().replaceAll('-', '')}`
  let destruction: Promise<unknown> | undefined
  const destroy = () => (destruction ??= Promise.resolve().then(() => sandbox.destroy()))
  const abort = () => {
    void destroy().catch(() => {})
  }
  signal.addEventListener('abort', abort, { once: true })
  const step = async <T>(operation: () => Promise<T>) => {
    check()
    const value = await awaitWithSignal(operation, signal)
    check()
    return value
  }
  async function write(
    directory: string,
    file: { path: string; bytes: number; sha256: string },
    read: () => Promise<ReadableStream<Uint8Array>>,
  ) {
    let body: ReadableStream<Uint8Array> | undefined
    let transfer: ReturnType<typeof verifiedPythonFileStream> | undefined
    try {
      body = await awaitWithSignal(read, signal, (late) => {
        void late.cancel(signal.reason).catch(() => {})
      })
      check()
      transfer = verifiedPythonFileStream({ body, bytes: file.bytes, sha256: file.sha256, signal })
      body = undefined
      const slash = file.path.lastIndexOf('/')
      if (slash >= 0)
        await step(() =>
          sandbox.mkdir(`${cwd}/${directory}/${file.path.slice(0, slash)}`, { recursive: true }),
        )
      await step(() =>
        Promise.all([
          sandbox.writeFile(`${cwd}/${directory}/${file.path}`, transfer!.stream),
          transfer!.complete,
        ]),
      )
    } catch (error) {
      transfer?.cancel(error)
      if (body) void body.cancel(error).catch(() => {})
      throw error
    }
  }
  try {
    await step(() => sandbox.mkdir(`${cwd}/runtime`, { recursive: true }))
    const runtimeFiles = studioPythonLogicalFiles(deployment.distribution)
    for (const batch of pythonCopyBatches(runtimeFiles, 'runtime')) {
      check()
      // Drain all owned writes on a failed batch before tearing down the sandbox.
      const transfers = await Promise.allSettled(
        batch.map((file) => write('runtime', file, () => options.readRuntime(file.path, signal))),
      )
      for (const transfer of transfers) if (transfer.status === 'rejected') throw transfer.reason
    }
    for (const input of request.inputs) {
      await step(() => sandbox.mkdir(`${cwd}/sources/${input.id}`, { recursive: true }))
      for (const file of studioPythonAnalysisSources(input.snapshot))
        await write(
          `sources/${input.id}`,
          { path: file.path, bytes: file.byteLength, sha256: file.sha256 },
          () => options.readSource(input.id, file.path, signal),
        )
    }
    const payload = JSON.stringify({
      version: 1,
      sourceBatch: request,
      runtimeManifestSha256: deployment.release.manifestSha256,
      runtimeContentSecurityPolicy: pythonFrameContentSecurityPolicy(
        `https://studio-python-runtime.invalid${studioPythonRuntimeRoute(deployment.release.manifestSha256)}`,
      ),
      runtimeFiles,
      runtimeDeployment: { release: deployment.release, distribution: deployment.distribution },
    })
    if (
      new TextEncoder().encode(payload).byteLength >
      STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.optionsBytes
    )
      throw new Error('Metadados do compilador excedem o limite.')
    await step(() =>
      sandbox.writeFile(`${cwd}/python-source-analysis-options.json`, payload, {
        encoding: 'utf-8',
      }),
    )
    const execution = await step(() =>
      sandbox.exec('node /opt/sz-runtime/python-source-analysis.mjs', { cwd, timeout: 110_000 }),
    )
    if (!execution.success) throw new Error('O compilador privado não concluiu a análise.')
    const output = await step(() =>
      sandbox.readFile(`${cwd}/python-source-analysis-result.json`, { encoding: 'utf-8' }),
    )
    if (
      new TextEncoder().encode(output.content).byteLength >
      STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.reportBytes
    )
      throw new Error('A análise privada excedeu o limite de relatório.')
    const report = await verifyStudioPythonSourceBatchReport(JSON.parse(output.content), request)
    check()
    return report
  } finally {
    try {
      await awaitWithSignal(destroy, AbortSignal.timeout(PYTHON_SOURCE_SERVICE_LIMITS.cleanupMs))
    } finally {
      signal.removeEventListener('abort', abort)
    }
  }
}
