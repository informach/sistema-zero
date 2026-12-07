import { expect, test } from 'bun:test'
import { studioPythonExecutionRevision } from '@sistemazero/core/studio/python-execution-content'
import {
  prepareStudioPythonSourceBatch,
  verifyStudioPythonSourceBatchReport,
} from '@sistemazero/core/studio/python-source-analysis'
import { StudioPythonStructureFactsSchema } from '@sistemazero/core/studio/python-structure'
import type { PythonAnalysisSession } from '../../python/language/session'
import { analyzePythonSourceBatch } from './sourceAnalysis'
import { PYODIDE_VERSION, PYTHON_VERSION } from './versions'
import { pythonWebBytesSha256 } from './webFiles'

// Controlled transport/lifetime fixtures only. They do not prove native parsing,
// symbol resolution, authority or grading; the exact-SDK smoke proves the producer.
async function fixture() {
  const compiler = {
    manifestSha256: 'c'.repeat(64),
    pythonVersion: PYTHON_VERSION,
    pyodideVersion: PYODIDE_VERSION,
  }
  const texts = { learner: 'ready=False\n', initial: 'ready=False\n', solution: 'ready=True\n' }
  const data = Object.fromEntries(
    Object.entries(texts).map(([key, text]) => [key, new TextEncoder().encode(text)]),
  )
  const inputs = await Promise.all(
    (['learner', 'initial', 'solution'] as const).map(async (id) => {
      const runtime = id === 'solution' ? 'b'.repeat(64) : 'a'.repeat(64)
      const content = {
        version: 1 as const,
        configuration: {
          runtime: {
            profileId: 'python-browser',
            releaseId: 'historic-sdk',
            manifestSha256: runtime,
          },
          extensions: [],
          python: {
            entrypoint: 'main.py',
            dependencyLock: {
              lockVersion: 1 as const,
              target: 'browser' as const,
              pythonVersion: PYTHON_VERSION,
              runtimeManifestSha256: runtime,
              requirementsSha256: 'd'.repeat(64),
              packages: [],
            },
          },
        },
        directories: [],
        files: [
          {
            path: 'main.py',
            kind: 'source' as const,
            sha256: await pythonWebBytesSha256(data[id]!),
            byteLength: data[id]!.byteLength,
          },
          {
            path: 'private-image.png',
            kind: 'asset' as const,
            sha256: 'f'.repeat(64),
            byteLength: 25_000_000,
          },
        ],
      }
      return {
        id,
        snapshot: {
          ...content,
          projectId: `source-${id}`,
          revision: await studioPythonExecutionRevision(content),
        },
      }
    }),
  )
  const request = await prepareStudioPythonSourceBatch({
    version: 1,
    contextSha256: 'e'.repeat(64),
    compiler,
    inputs,
  })
  const structure = StudioPythonStructureFactsSchema.parse({
    version: 2,
    nodesVisited: 1,
    usesLoop: false,
    usesConditional: false,
    assignedNames: [],
    definedFunctions: [],
    callTargets: [],
    bindings: {
      version: 2,
      status: 'complete',
      issues: [],
      imports: [],
      scopes: [{ id: 's0', parent: null, kind: 'module', name: 'top', line: 0 }],
      symbols: [],
      calls: [],
    },
  })
  let opened = 0,
    disposed = 0,
    compiled = 0
  const readPaths: string[] = []
  let compile: PythonAnalysisSession['compileBytes'] = async (identity) => ({
    identity: { ...identity },
    diagnostics: [],
    structure: structuredClone(structure),
  })
  const session: PythonAnalysisSession = {
    get closed() {
      return disposed > 0
    },
    interpreter: { pythonVersion: PYTHON_VERSION, pyodideVersion: PYODIDE_VERSION },
    async compileBytes(...args) {
      compiled++
      return compile(...args)
    },
    async parse() {
      throw new Error('Batch must compile bytes, never render/parse text or execute code')
    },
    async render() {
      throw new Error('No author execution/rendering port')
    },
    dispose() {
      disposed++
    },
  }
  return {
    request,
    compiler,
    session,
    counts: () => ({ opened, disposed, compiled }),
    readPaths,
    setCompile(value: typeof compile) {
      compile = value
    },
    options: {
      request,
      compiler,
      signal: new AbortController().signal,
      async createSession() {
        opened++
        return session
      },
      async read(id: 'learner' | 'initial' | 'solution', path: string) {
        readPaths.push(`${id}/${path}`)
        expect(path).toBe('main.py')
        return data[id]!.slice()
      },
    },
  }
}

test('one compile-only session reuses identical sources across original SDKs without reading assets', async () => {
  const f = await fixture()
  const original = structuredClone(f.request)
  const report = await analyzePythonSourceBatch(f.options)
  expect(f.counts()).toEqual({ opened: 1, disposed: 1, compiled: 2 })
  expect(report.compilation).toEqual({ uniqueSources: 2, cacheHits: 1 })
  expect(f.readPaths).toEqual(['learner/main.py', 'initial/main.py', 'solution/main.py'])
  expect(f.request).toEqual(original)
  expect(report.compiler.manifestSha256).toBe('c'.repeat(64))
  expect(report.inputs.map((input) => input.executionRuntimeManifestSha256)).toEqual([
    'a'.repeat(64),
    'a'.repeat(64),
    'b'.repeat(64),
  ])
  expect(await verifyStudioPythonSourceBatchReport(report, original)).toEqual(report)
})

test('the batch captures compiler and full revisions before awaiting and rejects different protected contexts', async () => {
  const f = await fixture()
  const original = structuredClone(f.request)
  const pending = analyzePythonSourceBatch(f.options)
  f.request.inputs[0]!.snapshot.projectId = 'changed'
  f.compiler.manifestSha256 = '9'.repeat(64)
  const report = await pending
  expect(report.inputs[0]!.projectId).toBe(original.inputs[0]!.snapshot.projectId)
  const { requestSha256: _requestSha256, ...content } = original
  const changed = await prepareStudioPythonSourceBatch({
    ...content,
    contextSha256: '8'.repeat(64),
  })
  await expect(verifyStudioPythonSourceBatchReport(report, changed)).rejects.toThrow('lote')
})

test('altered bytes, foreign compiler results and missing structure stop the batch and dispose its one session', async () => {
  for (const mode of ['bytes', 'identity', 'structure'] as const) {
    const f = await fixture()
    if (mode === 'bytes') f.options.read = async () => new Uint8Array([0])
    if (mode === 'identity')
      f.setCompile(async (identity) => ({
        identity: { ...identity, generation: 999 },
        diagnostics: [],
      }))
    if (mode === 'structure') f.setCompile(async (identity) => ({ identity, diagnostics: [] }))
    await expect(analyzePythonSourceBatch(f.options)).rejects.toThrow()
    expect(f.counts().disposed).toBe(1)
    expect(f.counts().compiled).toBeLessThanOrEqual(1)
  }
})

test('compiler mismatch is rejected before session creation; actual interpreter mismatch closes the session', async () => {
  const f = await fixture()
  await expect(
    analyzePythonSourceBatch({
      ...f.options,
      compiler: { ...f.compiler, manifestSha256: '8'.repeat(64) },
    }),
  ).rejects.toThrow('compilador')
  expect(f.counts().opened).toBe(0)
  const g = await fixture()
  Object.assign(g.session.interpreter, { pythonVersion: '3.13.0' })
  await expect(analyzePythonSourceBatch(g.options)).rejects.toThrow('intérprete')
  expect(g.counts()).toEqual({ opened: 1, disposed: 1, compiled: 0 })
})

test('cancel during compiler startup retires a late session without compiling any source', async () => {
  const f = await fixture()
  const controller = new AbortController()
  let start!: () => void
  const starting = new Promise<void>((resolve) => {
    start = resolve
  })
  let finish!: (session: PythonAnalysisSession) => void
  const late = new Promise<PythonAnalysisSession>((resolve) => {
    finish = resolve
  })
  const pending = analyzePythonSourceBatch({
    ...f.options,
    signal: controller.signal,
    createSession: () => {
      start()
      return late
    },
  })
  await starting
  controller.abort(new Error('cancelled-source-batch'))
  await expect(pending).rejects.toThrow('cancelled-source-batch')
  finish(f.session)
  await late
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(f.counts().disposed).toBe(1)
  expect(f.counts().compiled).toBe(0)
})

test('private reports reject missing files, swapped roles and masquerading compiler pins', async () => {
  const f = await fixture()
  const report = await analyzePythonSourceBatch(f.options)
  for (const mutate of [
    (value: typeof report) => {
      value.inputs[1]!.files = []
    },
    (value: typeof report) => {
      value.inputs[1]!.id = 'solution'
    },
    (value: typeof report) => {
      value.inputs.reverse()
    },
    (value: typeof report) => {
      value.compiler.manifestSha256 = value.inputs[0]!.executionRuntimeManifestSha256
    },
    (value: typeof report) => {
      value.inputs[0]!.revision = '1'.repeat(64)
    },
    (value: typeof report) => {
      value.compilation.cacheHits++
    },
  ]) {
    const wrong = structuredClone(report)
    mutate(wrong)
    await expect(verifyStudioPythonSourceBatchReport(wrong, f.request)).rejects.toThrow()
  }
})
