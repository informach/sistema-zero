import { canonicalJson, sha256Hex } from '../../src/creations/content-fingerprint'
import { studioPythonExecutionRevision } from '../../src/studio/python-execution-content'
import { PYTHON_PROJECT_MISSION_FEATURE } from '../../src/studio/python-runtime-features'
import { prepareStudioPythonSdkCuration } from '../../src/studio/python-sdk-curation'
import { STUDIO_PYTHON_SDK_CURATION_SOURCE } from '../../src/studio/python-sdk-curation-source'
import {
  createStudioPythonSdkReceipt,
  createStudioPythonSdkRequest,
  PYTHON_SDK_SERVICE_LIMITS as limits,
  type StudioPythonSdkRequest,
  studioPythonSdkJobId,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReference,
} from '../../src/studio/python-sdk-service'
import { pythonSourceFixture } from './python-source'

/** Controlled transport/ownership only. It does not prove real SDK semantics. */
export async function pythonSdkFixture(
  selection = { profileId: 'sdk-proof', releaseId: 'sdk-1', manifestSha256: 'a'.repeat(64) },
  large = false,
) {
  const base = await pythonSourceFixture(undefined, large ? { extraAssets: 200 } : {})
  const original = base.batch.inputs[0]
  if (!original) throw new Error('Learner metadata required')
  const configuration = {
    ...original.snapshot.configuration,
    runtime: selection,
    python: {
      ...original.snapshot.configuration.python,
      dependencyLock: {
        ...original.snapshot.configuration.python.dependencyLock,
        runtimeManifestSha256: selection.manifestSha256,
      },
    },
  }
  const content = {
    version: 1,
    configuration,
    directories: original.snapshot.directories,
    files: original.snapshot.files,
  }
  const target = {
    ...content,
    projectId: original.snapshot.projectId,
    revision: await studioPythonExecutionRevision(content),
  }
  const request = await createStudioPythonSdkRequest({
    version: 1,
    contextSha256: base.batch.contextSha256,
    curatorSha256: await sha256Hex(STUDIO_PYTHON_SDK_CURATION_SOURCE),
    target,
    imports: ['math'],
  })
  const issuedAt = Date.now()
  const scope = {
    owner: base.scope.owner,
    requestId: crypto.randomUUID(),
    executionId: base.scope.executionId,
    issuedAt,
    expiresAt: issuedAt + limits.lifetimeMs,
    requestSha256: request.requestSha256,
    runtimeSelection: selection,
  }
  const reference = await verifyStudioPythonSdkReference({
    version: 1,
    kind: 'python-sdk-curation',
    jobId: await studioPythonSdkJobId(scope),
    generation: crypto.randomUUID(),
    scope,
  })
  const raw = await pythonSdkTestObservation(request, 'controlled_sdk_bootstrap')
  const plan = await prepareStudioPythonSdkCuration({
    target,
    imports: request.imports,
    runtimeFeatures: [PYTHON_PROJECT_MISSION_FEATURE],
    bootstrapProjectId: 'controlled_sdk_bootstrap',
  })
  const sdk = await plan.verify(raw)
  const receipt = await createStudioPythonSdkReceipt({
    version: 1,
    kind: 'python-sdk-namespace',
    reference,
    configuration: '1'.repeat(64),
    contextSha256: request.contextSha256,
    curatorSha256: request.curatorSha256,
    target: {
      projectId: target.projectId,
      revision: target.revision,
      runtimeManifestSha256: selection.manifestSha256,
    },
    sdkSha256: await sha256Hex(canonicalJson(sdk)),
  })
  return {
    request,
    scope,
    reference,
    open: await verifyStudioPythonSdkOpen({ version: 1, scope, request }),
    sdk,
    receipt,
    raw,
  }
}
export async function pythonSdkTestObservation(
  request: StudioPythonSdkRequest,
  bootstrapProjectId: string,
) {
  const plan = await prepareStudioPythonSdkCuration({
    target: request.target,
    imports: request.imports,
    runtimeFeatures: [PYTHON_PROJECT_MISSION_FEATURE],
    bootstrapProjectId,
  })
  const text = JSON.stringify({
    version: 1,
    modules: [
      {
        name: 'math',
        kind: 'module',
        preloaded: true,
        members: [{ name: 'sqrt', module: null }],
        starExports: 'public',
      },
      { name: 'builtins', kind: 'module', preloaded: true, members: [], starExports: 'public' },
    ],
    cacheAliases: [],
    mainGlobals: [],
    mainUnknown: [],
    builtins: [],
    bootstrapImports: [],
  })
  const sha = await sha256Hex(text)
  const chunks: string[] = []
  for (let first = 0; first < text.length; first += 768) chunks.push(text.slice(first, first + 768))
  const manifest = {
    version: 1,
    token: sha,
    sha256: sha,
    bytes: new TextEncoder().encode(text).byteLength,
    pages: chunks.length,
    importsSha256: await sha256Hex(canonicalJson(request.imports)),
  }
  const header = {
    type: 'functionReturns',
    id: plan.headerProbe.id,
    cases: [{ ok: true, value: manifest }],
  }
  const pages = plan.pageProbes(header).map((probe, group) => ({
    type: 'functionReturns',
    id: probe.id,
    cases: probe.args.map((_, index) => ({ ok: true, value: chunks[group * 8 + index] })),
  }))
  return {
    header,
    pages,
    execution: {
      version: 1,
      projectId: plan.snapshot.projectId,
      revision: plan.snapshot.revision,
      runtimeManifestSha256: request.target.configuration.runtime.manifestSha256,
      pythonVersion: request.target.configuration.python.dependencyLock.pythonVersion,
      instanceId: crypto.randomUUID(),
      runId: crypto.randomUUID(),
      recipe: plan.recipe,
      status: 'passed',
      started: true,
      stopped: true,
      stateBeforeStop: 'completed',
      observedDurationMs: 250,
      stdout: '',
      stderr: '',
      omittedChars: 0,
      errors: [],
      input: { stdinRequests: 0, stdinSubmitted: 0, keysDispatched: 0, clicksDispatched: 0 },
    },
  }
}
