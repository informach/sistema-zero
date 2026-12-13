import './configureProtectedSchemas'
import {
  STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS,
  verifyStudioPythonSourceBatchRequest,
} from '@sistemazero/core/studio/python-source-analysis'
import { preparePythonAnalysisSession } from '../../python/language/session'
import { analyzePythonSourceBatch } from './sourceAnalysis'
import { PYODIDE_VERSION, PYTHON_VERSION } from './versions'
import { readPythonWebBytes, readPythonWebBytesExact } from './webFiles'

async function analyze() {
  const lifetime = new AbortController()
  window.addEventListener('pagehide', () => lifetime.abort(), { once: true })
  const signal = AbortSignal.any([
    lifetime.signal,
    AbortSignal.timeout(STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.deadlineMs),
  ])
  const directory = new URL('./', location.href)
  const response = await fetch(new URL('sources.json', directory), {
    signal,
    redirect: 'error',
    credentials: 'omit',
    cache: 'no-store',
  })
  const payload = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(
      await readPythonWebBytes(response, STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.requestBytes, signal),
    ),
  )
  const request = await verifyStudioPythonSourceBatchRequest(payload)
  const runtimeDirectory = new URL('./', import.meta.url)
  const actualPin = runtimeDirectory.pathname.match(/\/([a-f0-9]{64})\/$/)?.[1]
  if (!actualPin || actualPin !== request.compiler.manifestSha256)
    throw new Error('O analisador não pertence ao compilador privado solicitado.')
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.title = 'Análise privada de fontes Python'
  document.body.append(frame)
  let report: Awaited<ReturnType<typeof analyzePythonSourceBatch>>
  try {
    report = await analyzePythonSourceBatch({
      request,
      signal,
      compiler: {
        manifestSha256: actualPin,
        pythonVersion: PYTHON_VERSION,
        pyodideVersion: PYODIDE_VERSION,
      },
      createSession: (signal) =>
        preparePythonAnalysisSession({
          frame,
          signal,
          url: new URL('analysis.html', runtimeDirectory).href,
          allowedOrigins: [runtimeDirectory.origin],
          runtimeManifestSha256: actualPin,
        }),
      read: async (id, path, operationSignal) => {
        const source = request.inputs
          .find((input) => input.id === id)
          ?.snapshot.files.find((file) => file.path === path)
        if (!source) throw new Error('A fonte não pertence ao lote privado.')
        const url = new URL(
          `sources/${id}/${path.split('/').map(encodeURIComponent).join('/')}`,
          directory,
        )
        if (
          url.origin !== directory.origin ||
          !url.href.startsWith(new URL('sources/', directory).href)
        )
          throw new Error('O endereço não pertence às fontes privadas do lote.')
        const response = await fetch(url, {
          signal: operationSignal,
          redirect: 'error',
          credentials: 'omit',
          cache: 'no-store',
        })
        return readPythonWebBytesExact(response, source.byteLength, operationSignal)
      },
    })
    signal.throwIfAborted()
  } finally {
    frame.remove()
  }
  Object.defineProperty(globalThis, '__studioPythonSourceAnalysis', {
    value: { ok: true, report },
    configurable: false,
    writable: false,
  })
}
void analyze().catch((error: unknown) => {
  Object.defineProperty(globalThis, '__studioPythonSourceAnalysis', {
    value: {
      ok: false,
      message:
        error instanceof Error
          ? error.message.slice(0, 2000)
          : 'Não foi possível analisar as fontes Python.',
    },
    configurable: false,
    writable: false,
  })
})
