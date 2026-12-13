import { canonicalJson, sha256Hex } from '../../src/creations/content-fingerprint'
import { studioPythonExecutionRevision } from '../../src/studio/python-execution-content'
import {
  prepareStudioPythonSourceBatch,
  type StudioPythonSourceBatchRequest,
} from '../../src/studio/python-source-analysis'
import {
  PYTHON_SOURCE_SERVICE_LIMITS,
  StudioPythonSourceOpenSchema,
  studioPythonSourceJobId,
  studioPythonSourceScope,
} from '../../src/studio/python-source-service'

/** Synthetic transport/ownership fixture only; never a native parser or grading proof. */
export async function pythonSourceFixture(
  compilerSelection = {
    profileId: 'private-compiler',
    releaseId: 'compiler-1',
    manifestSha256: 'c'.repeat(64),
  },
  options: { extraAssets?: number; sourceBytes?: number } = {},
) {
  const text = 'ready = False\n'
  const data = new TextEncoder().encode(
    text + '#'.repeat(Math.max(0, (options.sourceBytes ?? text.length) - text.length)),
  )
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
  const content = {
    version: 1 as const,
    configuration: {
      runtime: {
        profileId: 'python-browser',
        releaseId: 'historical-1',
        manifestSha256: 'a'.repeat(64),
      },
      extensions: [],
      python: {
        entrypoint: 'main.py',
        dependencyLock: {
          lockVersion: 1 as const,
          target: 'browser' as const,
          pythonVersion: '3.14.2',
          runtimeManifestSha256: 'a'.repeat(64),
          requirementsSha256: 'b'.repeat(64),
          packages: [],
        },
      },
    },
    directories: [],
    files: [
      { path: 'main.py', kind: 'source' as const, sha256: digest, byteLength: data.byteLength },
      {
        path: 'private-image.png',
        kind: 'asset' as const,
        sha256: 'd'.repeat(64),
        byteLength: 20_000_000,
      },
    ],
  }
  content.files.push(
    ...Array.from({ length: options.extraAssets ?? 0 }, (_, index) => ({
      path: `${'p'.repeat(200)}${index}.bin`,
      kind: 'asset' as const,
      sha256: 'd'.repeat(64),
      byteLength: 0,
    })),
  )
  const revision = await studioPythonExecutionRevision(content)
  const batch = await prepareStudioPythonSourceBatch({
    version: 1,
    contextSha256: 'e'.repeat(64),
    compiler: {
      manifestSha256: compilerSelection.manifestSha256,
      pythonVersion: '3.14.2',
      pyodideVersion: '314.0.7',
    },
    inputs: (['learner', 'initial', 'solution'] as const).map((id) => ({
      id,
      snapshot: { ...content, projectId: `private-${id}`, revision },
    })),
  })
  const issuedAt = Date.now()
  const open = StudioPythonSourceOpenSchema.parse({
    version: 1,
    owner: 'f'.repeat(64),
    requestId: crypto.randomUUID(),
    executionId: 'python-private-1234567890abcdef',
    issuedAt,
    expiresAt: issuedAt + PYTHON_SOURCE_SERVICE_LIMITS.lifetimeMs,
    requestSha256: batch.requestSha256,
    compilerSelection,
    batch,
  })
  const scope = studioPythonSourceScope(open)
  const reference = {
    version: 1 as const,
    kind: 'python-source-analysis' as const,
    jobId: await studioPythonSourceJobId(scope),
    generation: crypto.randomUUID(),
    scope,
  }
  const report = pythonSourceTestReport(batch)
  const learner = batch.inputs[0]!.snapshot
  const proof = {
    version: 1,
    kind: 'python-source-compilation',
    reference,
    contextSha256: batch.contextSha256,
    compiler: batch.compiler,
    reportSha256: await sha256Hex(canonicalJson(report)),
    learner: {
      projectId: learner.projectId,
      revision: learner.revision,
      executionRuntimeManifestSha256: learner.configuration.runtime.manifestSha256,
      pythonVersion: '3.14.2',
    },
  }
  return { data, open, scope, reference, batch, report, proof }
}
export function pythonSourceTestReport(batch: StudioPythonSourceBatchRequest) {
  const structure = {
    version: 2 as const,
    nodesVisited: 1,
    usesLoop: false,
    usesConditional: false,
    assignedNames: [],
    definedFunctions: [],
    callTargets: [],
    bindings: {
      version: 2 as const,
      accesses: { version: 1 as const, items: [] },
      status: 'complete' as const,
      issues: [],
      imports: [],
      scopes: [{ id: 's0', parent: null, kind: 'module' as const, name: 'top', line: 0 }],
      symbols: [],
      calls: [],
    },
  }
  return {
    version: 1 as const,
    requestSha256: batch.requestSha256,
    compiler: batch.compiler,
    inputs: batch.inputs.map((input) => ({
      id: input.id,
      projectId: input.snapshot.projectId,
      revision: input.snapshot.revision,
      executionRuntimeManifestSha256: input.snapshot.configuration.runtime.manifestSha256,
      status: 'passed' as const,
      files: input.snapshot.files
        .filter((file) => file.kind === 'source' && /\.pyi?$/.test(file.path))
        .map((file) => ({
          path: file.path,
          sha256: file.sha256,
          status: 'passed' as const,
          diagnostics: [],
          structure: structuredClone(structure),
        })),
    })),
    compilation: { uniqueSources: 1, cacheHits: batch.inputs.length - 1 },
  }
}
