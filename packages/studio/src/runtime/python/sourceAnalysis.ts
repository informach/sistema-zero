import { canonicalJson } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  STUDIO_PYTHON_INSPECTION_LIMITS,
  StudioPythonInspectionFileSchema,
} from '@sistemazero/core/studio/python-inspection'
import {
  STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS as limits,
  type StudioPythonSourceBatchReport,
  type StudioPythonSourceCompiler,
  StudioPythonSourceCompilerSchema,
  type StudioPythonSourceInputId,
  studioPythonAnalysisSources,
  verifyStudioPythonSourceBatchReport,
  verifyStudioPythonSourceBatchRequest,
} from '@sistemazero/core/studio/python-source-analysis'
import type { PythonAnalysisSession } from '../../python/language/session'
import { samePythonAnalysisIdentity } from '../../python/language/types'
import { PYODIDE_VERSION, PYTHON_VERSION } from './versions'
import { pythonWebBytesSha256 } from './webFiles'

/** Compile-only, private multi-project analysis. No learner/model module is ever imported.
 * A caller must obtain the actual compiler identity from its approved distribution,
 * not copy it from the request or from a project's historical execution SDK.
 */
export async function analyzePythonSourceBatch(options: {
  request: unknown
  compiler: StudioPythonSourceCompiler
  signal: AbortSignal
  createSession(signal: AbortSignal): Promise<PythonAnalysisSession>
  read(input: StudioPythonSourceInputId, path: string, signal: AbortSignal): Promise<Uint8Array>
}): Promise<StudioPythonSourceBatchReport> {
  const compiler = StudioPythonSourceCompilerSchema.parse(options.compiler)
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.deadlineMs)])
  signal.throwIfAborted()
  const request = await verifyStudioPythonSourceBatchRequest(options.request)
  if (
    canonicalJson(request.compiler) !== canonicalJson(compiler) ||
    compiler.pythonVersion !== PYTHON_VERSION ||
    compiler.pyodideVersion !== PYODIDE_VERSION
  )
    throw new Error('O lote não corresponde ao compilador de fontes disponível.')
  signal.throwIfAborted()
  const session = await awaitWithSignal(
    () => options.createSession(signal),
    signal,
    (late) => late.dispose(),
  )
  try {
    signal.throwIfAborted()
    if (
      session.closed ||
      !session.compileBytes ||
      session.interpreter.pythonVersion !== compiler.pythonVersion ||
      session.interpreter.pyodideVersion !== compiler.pyodideVersion
    )
      throw new Error('O intérprete efetivo não corresponde ao compilador de fontes.')
    const reports: StudioPythonSourceBatchReport['inputs'] = []
    type File = StudioPythonSourceBatchReport['inputs'][number]['files'][number]
    const cache = new Map<string, File>()
    const instanceId = crypto.randomUUID()
    let generation = 0,
      cacheHits = 0,
      reportBytes = 0
    for (const input of request.inputs) {
      const report: StudioPythonSourceBatchReport['inputs'][number] = {
        id: input.id,
        projectId: input.snapshot.projectId,
        revision: input.snapshot.revision,
        executionRuntimeManifestSha256: input.snapshot.configuration.runtime.manifestSha256,
        status: 'passed',
        files: [],
      }
      let inputBytes = new TextEncoder().encode(JSON.stringify(report)).byteLength
      for (const file of studioPythonAnalysisSources(input.snapshot)) {
        signal.throwIfAborted()
        // Copy BEFORE hashing/awaiting again. Even a reused hash must be proved
        // against bytes obtained for this exact protected input and source path.
        const bytes = new Uint8Array(
          await awaitWithSignal(() => options.read(input.id, file.path, signal), signal),
        )
        signal.throwIfAborted()
        if (
          bytes.byteLength !== file.byteLength ||
          (await pythonWebBytesSha256(bytes)) !== file.sha256
        )
          throw new Error('Uma fonte mudou antes da análise privada Python.')
        signal.throwIfAborted()
        const key = JSON.stringify([
          compiler.manifestSha256,
          compiler.pythonVersion,
          compiler.pyodideVersion,
          file.path,
          file.sha256,
        ])
        let evidence = cache.get(key)
        if (evidence) cacheHits++
        else {
          const identity = {
            projectId: input.snapshot.projectId,
            path: file.path,
            revision: file.sha256,
            instanceId,
            generation: generation++,
          }
          const result = await awaitWithSignal(
            () => session.compileBytes(identity, bytes, signal, { structure: true }),
            signal,
          )
          signal.throwIfAborted()
          if (
            !samePythonAnalysisIdentity(identity, result.identity) ||
            (!result.diagnostics.length && !result.structure)
          )
            throw new Error('O compilador não confirmou a fonte e a estrutura Python solicitadas.')
          evidence = StudioPythonInspectionFileSchema.parse({
            path: file.path,
            sha256: file.sha256,
            status: result.diagnostics.length ? 'failed' : 'passed',
            diagnostics: result.diagnostics.map(({ message }) => ({ message })),
            ...(result.structure ? { structure: result.structure } : {}),
          })
          cache.set(key, evidence)
        }
        inputBytes +=
          new TextEncoder().encode(JSON.stringify(evidence)).byteLength +
          (report.files.length ? 1 : 0)
        if (
          inputBytes > STUDIO_PYTHON_INSPECTION_LIMITS.reportBytes ||
          reportBytes + inputBytes > limits.reportBytes
        )
          throw new Error('A evidência privada Python excede o orçamento do lote.')
        report.files.push(structuredClone(evidence))
        if (evidence.status === 'failed') report.status = 'failed'
      }
      reportBytes += inputBytes
      reports.push(report)
    }
    const report = await verifyStudioPythonSourceBatchReport(
      {
        version: 1,
        requestSha256: request.requestSha256,
        compiler,
        inputs: reports,
        compilation: { uniqueSources: cache.size, cacheHits },
      },
      request,
    )
    signal.throwIfAborted()
    return report
  } finally {
    session.dispose()
  }
}
