import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { SectionPythonProjectCheck } from '@sistemazero/core/learning'
import { verifyStudioPythonExecutionMetadata } from '@sistemazero/core/studio/python-execution-content'
import {
  createStudioPythonSdkReceipt,
  StudioPythonSdkScopeSchema,
  studioPythonSdkJobId,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReference,
} from '@sistemazero/core/studio/python-sdk-service'
import { prepareStudioPythonSourceBatch } from '@sistemazero/core/studio/python-source-analysis'
import {
  createStudioPythonSourceReceipt,
  studioPythonSourceJobId,
} from '@sistemazero/core/studio/python-source-service'
import { createStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { PythonObjectiveNamespaceService } from '../../members/src/application/studio/python-objective-namespace.service'
import { capturePythonObjectiveReferences } from '../../members/src/application/studio/python-objective-references'
import { PythonProjectCheckerService } from '../../members/src/application/studio/python-project-checker.service'
import { createStudioRuntimeHosts } from '../../members/src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../members/src/domain/studio/runtime-policy'
import { authoringFixture } from '../../members/tests/fakes/studio-authoring-policy'
import {
  buildPythonRuntimeDistribution,
  PYTHON_RELEASE_BUILD_OPTIONS,
} from '../../studio/scripts/build-python-runtime'
import { preparePythonExecutionSnapshot } from '../../studio/src/runtime/python/snapshot'
import { runIsolatedPythonMissions } from '../src/python-mission'
import { runIsolatedPythonSdkCuration } from '../src/python-sdk-isolation'
import { runIsolatedPythonSourceAnalysis } from '../src/python-source-isolation'
import { pythonSdkDockerSandbox } from './fixtures/python-sdk-docker'

// Genuine compile-only SDK output and production curation adapters. Receipt/auth
// authorities and HTTP are controlled QA ports: this is not a hosted-auth or SQL
// benchmark and not a public end-to-end latency/SLO measurement.
assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Heavy benchmark runs on GitHub only')
const root = path.resolve(import.meta.dirname, '../../..')
const missionMode = process.argv.includes('--verify-mission')
const conceptMode = process.argv.includes('--concepts')
const wrongMission = process.argv.includes('--wrong')
const revokeMission = process.argv.includes('--revoke')
const syntaxMission = process.argv.includes('--syntax')
assert(missionMode || (!wrongMission && !revokeMission && !syntaxMission))
assert(!conceptMode || missionMode, 'Concept qualification requires the canonical mission grader')
assert([wrongMission, revokeMission, syntaxMission].filter(Boolean).length <= 1)
const output = path.join(
  root,
  missionMode
    ? `.cache/private-objective-mission/${conceptMode ? 'concepts-' : ''}${syntaxMission ? 'syntax' : revokeMission ? 'revoked' : wrongMission ? 'wrong' : 'correct'}`
    : '.cache/private-namespace-benchmark',
)
const originalArtifact = process.env.SDK_CURATION_ORIGINAL_ARTIFACT
assert(
  !missionMode || !originalArtifact,
  'Mission composition qualifies the current candidate image',
)
let image = originalArtifact
  ? (await readFile(path.join(originalArtifact, 'image-id.txt'), 'utf8')).trim()
  : 'sistemazero-studio-runtime:verify'
if (originalArtifact) assert.match(image, /^sha256:[a-f0-9]{64}$/)
if (missionMode) {
  const pin = Bun.spawn(['docker', 'image', 'inspect', image, '--format', '{{.Id}}'], {
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
  })
  const [code, value, error] = await Promise.all([
    pin.exited,
    new Response(pin.stdout).text(),
    new Response(pin.stderr).text(),
  ])
  assert.equal(code, 0, error)
  image = value.trim()
  assert.match(image, /^sha256:[a-f0-9]{64}$/)
}
await mkdir(output, { recursive: true })
const build = await buildPythonRuntimeDistribution({
  ...PYTHON_RELEASE_BUILD_OPTIONS,
  vendorDirectory: path.join(
    process.env.STUDIO_PYTHON_TEST_CACHE ?? path.join(root, '.cache/studio-python-runtime'),
    'vendor',
  ),
  outputDirectory: path.join(
    process.env.STUDIO_PYTHON_TEST_CACHE ?? path.join(root, '.cache/studio-python-runtime'),
    'distributions',
  ),
})
if (originalArtifact)
  assert.equal(
    build.hash,
    (await readFile(path.join(originalArtifact, 'python-distribution-sha.txt'), 'utf8')).trim(),
  )
const release = await createStudioRuntimeRelease({
  manifestVersion: 1,
  profileId: 'namespace-benchmark',
  releaseId: 'verify-1',
  programmingLanguage: 'python',
  kinds: missionMode ? ['pro'] : ['classic', 'pro'],
  modes: missionMode ? ['code'] : ['blocks', 'bridge', 'code'],
  capabilities: missionMode ? ['edit', 'execute'] : ['execute'],
  extensions: conceptMode ? [{ id: 'python-turtle', versions: ['1.0.0'] }] : [],
  sourceTargets: ['browser', 'desktop'],
  requiredBrowserFeatures: ['wasm', 'worker', 'jspi', 'trusted-types'],
  artifacts: build.manifest.files.map(({ path, sha256 }) => ({ path, sha256 })),
  python: {
    version: build.manifest.pythonVersion,
    packages: [],
    providedModules: build.manifest.providedModules,
    features: build.manifest.features,
  },
})
const selection = {
  profileId: release.profileId,
  releaseId: release.releaseId,
  manifestSha256: release.manifestSha256,
}
const authoring = await authoringFixture('python', 'pro')
const project = authoring.project
assert(project.programmingLanguage === 'python' && project.kind === 'pro')
project.id = 'namespace_benchmark_project'
project.runtime = selection
project.installedExtensions = conceptMode
  ? [{ id: 'python-turtle', version: '1.0.0', installedAt: project.updatedAt }]
  : []
project.python.entrypoint = 'main.py'
project.python.dependencyLock.runtimeManifestSha256 = selection.manifestSha256
project.tree = {
  'main.py': {
    kind: 'file',
    content:
      'from math import sqrt as chosen\nraise RuntimeError("ORIGINAL_PROGRAM_MUST_NOT_EXECUTE")\n',
  },
  'requirements.txt': { kind: 'file', content: '' },
}
const model = structuredClone(project)
if (missionMode) {
  model.tree = {
    'main.py': {
      kind: 'file',
      content: 'import helper as ferramenta\nraise RuntimeError("MODEL_MUST_NOT_EXECUTE")\n',
    },
    'helper.py': { kind: 'file', content: 'def somar(a,b): return a+b\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  project.python.entrypoint = 'play.py'
  project.tree = {
    'play.py': {
      kind: 'file',
      content: `import calculo as caixa\n${wrongMission ? 'def outra(a,b): return a-b\ncaixa.juntar = outra\n' : ''}print("STUDENT_EXECUTED_ONCE")\n`,
    },
    'calculo.py': {
      kind: 'file',
      content: syntaxMission ? 'def juntar(x,y): return )\n' : 'def juntar(x,y): return x+y\n',
    },
    'requirements.txt': { kind: 'file', content: '' },
  }
}
if (conceptMode) {
  // The reference entrypoint is deliberately unexecutable. Compiler/SDK
  // discovery must never run it or construct its project-owned Turtle.
  model.tree['helper.py'] = {
    kind: 'file',
    content: [
      'import turtle as arte',
      't = arte.Turtle()',
      'def braco(passos):',
      '    t.forward(passos)',
      '    t.circle(5)',
      '    t.back(2)',
      '    if passos >= 0:',
      '        t.dot(5)',
      '    else:',
      '        t.dot(3)',
      '    return passos + 1',
      'for etapa in range(1):',
      '    braco(5)',
      '',
    ].join('\n'),
  }
  project.tree['play.py'] = {
    kind: 'file',
    // This marker witnesses entrypoint start, before animated Turtle imports.
    content: 'print("STUDENT_EXECUTED_ONCE")\nimport calculo as caixa\n',
  }
  project.tree['calculo.py'] = {
    kind: 'file',
    content: syntaxMission
      ? 'def desenhar(x): return )\n'
      : [
          'import turtle as ferramentas',
          'pena = ferramentas.Turtle()',
          'def desenhar(distancia):',
          `    pena.${wrongMission ? 'backward' : 'fd'}(distancia)`,
          '    pena.circle(5)',
          '    pena.backward(2)',
          '    if distancia >= 0:',
          '        pena.dot(5)',
          '    else:',
          '        pena.dot(3)',
          '    return distancia + 1',
          'for vez in range(1):',
          '    desenhar(5)',
          '',
        ].join('\n'),
  }
}
const snapshot = await preparePythonExecutionSnapshot(project)
const modelSnapshot = missionMode ? await preparePythonExecutionSnapshot(model) : snapshot
const metadata = {
  ...snapshot,
  files: snapshot.files.map(({ bytes, ...file }) => ({ ...file, byteLength: bytes.byteLength })),
}
const batch = await prepareStudioPythonSourceBatch({
  version: 1,
  contextSha256: await sha256Hex('private-namespace-benchmark-v1'),
  compiler: {
    manifestSha256: release.manifestSha256,
    pythonVersion: build.manifest.pythonVersion,
    pyodideVersion: build.manifest.pyodideVersion,
  },
  inputs: ['learner', 'initial', 'solution'].map((id) => ({
    id,
    snapshot: structuredClone(
      id === 'learner'
        ? metadata
        : {
            ...modelSnapshot,
            files: modelSnapshot.files.map(({ bytes, ...file }) => ({
              ...file,
              byteLength: bytes.byteLength,
            })),
          },
    ),
  })),
})
const readRuntime = async (file: string) => Bun.file(path.join(build.directory, file)).stream()
const sourceSandbox = await pythonSdkDockerSandbox(
  path.join(output, 'compile'),
  image,
  'source-analysis',
)
const compileStarted = performance.now()
const report = await runIsolatedPythonSourceAnalysis({
  request: batch,
  approvedDeployment: { release, distribution: build.manifest },
  signal: new AbortController().signal,
  assertCurrent() {},
  createSandbox: () => sourceSandbox.sandbox,
  readRuntime,
  async readSource(id, file) {
    const item = (id === 'learner' ? snapshot : modelSnapshot).files.find(
      (item) => item.path === file,
    )
    assert(item)
    return new Blob([item.bytes]).stream()
  },
})
assert(sourceSandbox.confirmed())
const compileMs = performance.now() - compileStarted
const owner = await sha256Hex(canonicalJson(['benchmark-account', 'benchmark-user']))
let allowed = true,
  sourceRetirements = 0
const references = capturePythonObjectiveReferences({
  userId: 'benchmark-user',
  accountId: 'benchmark-account',
  identity: {
    version: 1,
    kind: 'lesson-section',
    id: 'benchmark/section',
    revision: 'e'.repeat(64),
  },
  initial: missionMode ? model : project,
  solution: missionMode ? model : project,
  async assertCurrent() {
    assert(allowed, 'Reference context was revoked')
  },
})
const sourceService = {
  async analyze(input: { signal: AbortSignal }) {
    let retired = false
    const check = async () => {
      input.signal.throwIfAborted()
      assert(!retired)
      await references.assertCurrent(input.signal)
    }
    await check()
    const issuedAt = Date.now()
    const scope = {
      owner,
      requestId: crypto.randomUUID(),
      executionId: crypto.randomUUID(),
      issuedAt,
      expiresAt: issuedAt + 900_000,
      requestSha256: batch.requestSha256,
      compilerSelection: selection,
    }
    const receipt = await createStudioPythonSourceReceipt({
      version: 1,
      kind: 'python-source-compilation',
      reference: {
        version: 1,
        kind: 'python-source-analysis',
        jobId: await studioPythonSourceJobId(scope),
        generation: crypto.randomUUID(),
        scope,
      },
      contextSha256: batch.contextSha256,
      compiler: batch.compiler,
      reportSha256: await sha256Hex(canonicalJson(report)),
      learner: {
        projectId: metadata.projectId,
        revision: metadata.revision,
        executionRuntimeManifestSha256: selection.manifestSha256,
        pythonVersion: build.manifest.pythonVersion,
      },
    })
    return {
      batch: structuredClone(batch),
      report: structuredClone(report),
      compilerFeatures: [...build.manifest.features],
      receipt,
      assertCurrent: check,
      async attest() {
        await check()
        return structuredClone(receipt)
      },
      async retire() {
        if (!retired) sourceRetirements++
        retired = true
      },
    }
  },
}
type SdkOpen = Awaited<ReturnType<typeof verifyStudioPythonSdkOpen>>
type SdkReference = Awaited<ReturnType<typeof verifyStudioPythonSdkReference>>
type SdkReceipt = Awaited<ReturnType<typeof createStudioPythonSdkReceipt>>
const jobs = new Map<
  string,
  { open: SdkOpen; reference: SdkReference; receipt?: SdkReceipt; retired?: boolean }
>()
const captures: {
  iteration: number
  imports: string[]
  totalMs: number
  execMs: number
  writeMs: number
  readMs: number
  cleanupMs: number
  stoppedAndDestroyed: boolean
}[] = []
let iteration = -1
const fetchImpl = async (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
) => {
  const request = new Request(input, init)
  const route = new URL(request.url).pathname
  if (route.startsWith('/v1/runtime-deployments/')) {
    assert.equal(request.headers.get('Authorization'), null)
    return Response.json({ release, distribution: build.manifest })
  }
  assert.equal(request.headers.get('Authorization'), 'Bearer controlled-benchmark-token')
  const body: unknown = await request.json()
  if (route === '/v1/python/sdk-curations') {
    const open = await verifyStudioPythonSdkOpen(body)
    const reference = await verifyStudioPythonSdkReference({
      version: 1,
      kind: 'python-sdk-curation',
      jobId: await studioPythonSdkJobId(open.scope),
      generation: crypto.randomUUID(),
      scope: open.scope,
    })
    jobs.set(reference.jobId, { open, reference })
    return Response.json({ ok: true, input: reference })
  }
  if (route.endsWith('/remove')) {
    // Adapter destruction is checked before any success receipt is minted.
    const scope = StudioPythonSdkScopeSchema.parse(body)
    const job = jobs.get(await studioPythonSdkJobId(scope))
    assert(job && canonicalJson(job.open.scope) === canonicalJson(scope))
    job.retired = true
    return Response.json({ ok: true, retired: true, cleanupConfirmed: true })
  }
  if (route.endsWith('/receipt')) {
    assert(body && typeof body === 'object' && 'reference' in body)
    const reference = await verifyStudioPythonSdkReference(body.reference)
    const job = jobs.get(reference.jobId)
    assert(job?.receipt && !job.retired)
    return Response.json({ ok: true, receipt: job.receipt })
  }
  assert.equal(route, '/v1/python/sdk-curations/curate')
  const reference = await verifyStudioPythonSdkReference(body)
  const job = jobs.get(reference.jobId)
  assert(job && !job.retired)
  // Curadorias simultâneas podem começar antes que a primeira termine.
  // Cada contêiner precisa de um diretório próprio, inclusive em uma repetição.
  const parent = path.join(output, 'captures')
  await mkdir(parent, { recursive: true })
  const captureDirectory = await mkdtemp(path.join(parent, `${iteration}-`))
  await writeFile(
    path.join(captureDirectory, 'sdk-capture.json'),
    JSON.stringify({
      imports: job.open.request.imports,
      revision: job.open.request.target.revision,
      runtimeManifestSha256: job.open.request.target.configuration.runtime.manifestSha256,
    }),
  )
  const owned = await pythonSdkDockerSandbox(captureDirectory, image)
  const phases = { execMs: 0, writeMs: 0, readMs: 0, cleanupMs: 0 }
  const started = performance.now()
  const sandbox = {
    ...owned.sandbox,
    async exec(...args: Parameters<typeof owned.sandbox.exec>) {
      const before = performance.now()
      try {
        return await owned.sandbox.exec(...args)
      } finally {
        phases.execMs += performance.now() - before
      }
    },
    async writeFile(...args: Parameters<typeof owned.sandbox.writeFile>) {
      const before = performance.now()
      try {
        return await owned.sandbox.writeFile(...args)
      } finally {
        phases.writeMs += performance.now() - before
      }
    },
    async readFile(...args: Parameters<typeof owned.sandbox.readFile>) {
      const before = performance.now()
      try {
        return await owned.sandbox.readFile(...args)
      } finally {
        phases.readMs += performance.now() - before
      }
    },
    async destroy() {
      const before = performance.now()
      try {
        return await owned.sandbox.destroy()
      } finally {
        phases.cleanupMs += performance.now() - before
      }
    },
  }
  const sdk = await runIsolatedPythonSdkCuration({
    request: job.open.request,
    approvedDeployment: { release, distribution: build.manifest },
    bootstrapProjectId: 'namespace_benchmark_bootstrap',
    signal: request.signal,
    assertCurrent() {},
    createSandbox: () => sandbox,
    readRuntime,
  })
  assert(owned.confirmed())
  captures.push({
    iteration,
    imports: [...job.open.request.imports],
    totalMs: performance.now() - started,
    ...phases,
    stoppedAndDestroyed: owned.confirmed(),
  })
  job.receipt = await createStudioPythonSdkReceipt({
    version: 1,
    kind: 'python-sdk-namespace',
    reference,
    configuration: '1'.repeat(64),
    contextSha256: job.open.request.contextSha256,
    curatorSha256: job.open.request.curatorSha256,
    target: {
      projectId: job.open.request.target.projectId,
      revision: job.open.request.target.revision,
      runtimeManifestSha256: selection.manifestSha256,
    },
    sdkSha256: await sha256Hex(canonicalJson(sdk)),
  })
  return Response.json({ ok: true, sdk, receipt: job.receipt })
}
const service = new PythonObjectiveNamespaceService({
  sourceAnalysis: sourceService,
  runtimeUrl: 'https://controlled-benchmark.invalid',
  runtimeToken: 'controlled-benchmark-token',
  fetchImpl,
})
if (missionMode) {
  const configuration = {
    ...authoring.configuration,
    catalog: {
      profiles: [
        ...authoring.configuration.catalog.profiles,
        {
          id: release.profileId,
          languages: ['python' as const],
          kinds: ['pro' as const],
          modes: ['code' as const],
          levels: ['avancado' as const],
          releases: [{ id: release.releaseId, manifestSha256: release.manifestSha256 }],
        },
      ],
      releases: [...authoring.configuration.catalog.releases, release],
    },
    releases: [
      ...authoring.configuration.releases,
      {
        runtime: selection,
        status: 'active' as const,
        proTemplateIds: ['python-blank'],
        blockIds: [],
        categoryIds: [],
      },
    ],
  }
  const policy = await createStudioRuntimePolicy(
    configuration,
    createStudioRuntimeHosts(configuration.catalog, [
      { runtime: selection, origin: 'https://controlled-benchmark.invalid' },
    ]),
  )
  const checks: SectionPythonProjectCheck[] = [
    {
      id: 'function',
      label: 'Calcular',
      programmingLanguage: 'python',
      profileId: release.profileId,
      rule: {
        type: 'functionReturns',
        module: 'helper.py',
        name: conceptMode ? 'braco' : 'somar',
        cases: conceptMode
          ? [
              { args: [1], expected: 2 },
              { args: [-2], expected: -1 },
            ]
          : [
              { args: [1, 2], expected: 3 },
              { args: [2, -2], expected: 0 },
            ],
      },
    },
    {
      id: 'output',
      label: 'Executar',
      programmingLanguage: 'python',
      profileId: release.profileId,
      rule: {
        type: 'behavior',
        steps: [],
        expect: {
          target: { kind: 'console' },
          compare: 'contains',
          value: 'STUDENT_EXECUTED_ONCE',
        },
      },
    },
  ]
  if (conceptMode) {
    // Five method goals + loop + function cover the seven currently authored
    // Turtle criteria; variable and conditional cover the remaining concept forms.
    const rules = [
      { type: 'callsFunction' as const, name: 't.forward' },
      { type: 'callsFunction' as const, name: 't.circle' },
      { type: 'callsFunction' as const, name: 't.back' },
      { type: 'callsFunction' as const, name: 't.dot' },
      { type: 'callsFunction' as const, name: 't.dot' },
      { type: 'usesLoop' as const },
      { type: 'definesFunction' as const, name: 'braco' },
      { type: 'declaresVariable' as const, name: 't' },
      { type: 'usesConditional' as const },
    ]
    for (const [index, rule] of rules.entries())
      checks.push({
        id: `concept-${index}`,
        label: `Conceito ${index}`,
        programmingLanguage: 'python',
        profileId: release.profileId,
        rule: { ...rule, file: 'helper.py' },
      })
  }
  let executionRetired = false,
    runtimeStopped = false
  const checker = new PythonProjectCheckerService({
    runtimeUrl: 'https://controlled-benchmark.invalid',
    runtimeToken: 'controlled-benchmark-token',
    policy,
    namespace: service,
    execute: async (options) => {
      const submitted = await verifyStudioPythonExecutionMetadata(options.snapshot)
      assert.equal(submitted.revision, metadata.revision)
      assert(!JSON.stringify(options.mission).includes('expected'))
      assert(!JSON.stringify(options.mission).includes('somar'))
      if (conceptMode) {
        assert(!JSON.stringify(options.mission).includes('braco'))
        assert.equal(
          options.structure,
          false,
          'Native concepts must not request duplicate structural extraction',
        )
      }
      await options.authorize(submitted, options.signal)
      const owned = await pythonSdkDockerSandbox(path.join(output, 'execute'), image, 'mission')
      const executed = await runIsolatedPythonMissions({
        snapshot: submitted,
        approvedDeployment: { release, distribution: build.manifest },
        structure: options.structure,
        mission: options.mission,
        signal: options.signal,
        assertCurrent() {
          options.signal.throwIfAborted()
          assert(allowed)
        },
        createSandbox: () => owned.sandbox,
        readRuntime,
        async readProject(file, signal) {
          return new Blob([await options.read(file, signal)]).stream()
        },
        beforeExecution: () => options.authorize(submitted, options.signal),
      })
      await writeFile(path.join(output, 'execution-report.json'), JSON.stringify(executed, null, 2))
      executionRetired = owned.confirmed()
      runtimeStopped = executed.executions?.every((entry) => entry.report.stopped) === true
      assert(executionRetired && runtimeStopped)
      assert(
        executed.executions?.every(
          (entry) => !entry.report.stdout.includes('MODEL_MUST_NOT_EXECUTE'),
        ),
      )
      if (conceptMode)
        assert(
          executed.executions?.every(
            (entry) => entry.report.stdout.split('STUDENT_EXECUTED_ONCE').length - 1 === 1,
          ),
          'Each isolated program must witness its own entrypoint exactly once',
        )
      if (revokeMission) allowed = false
      return executed
    },
  })
  let result: Awaited<ReturnType<typeof checker.grade>> | undefined
  let rejected = false
  try {
    result = await checker.grade({
      userId: 'benchmark-user',
      accountId: 'benchmark-account',
      project,
      checks,
      references,
      async authorize(signal) {
        signal.throwIfAborted()
        assert(allowed, 'Authority was revoked')
        return {}
      },
    })
    await writeFile(path.join(output, 'grade-result.json'), JSON.stringify(result, null, 2))
    assert(!revokeMission && !syntaxMission, 'An invalid context returned a verdict')
    assert.equal(result.passed, !wrongMission, JSON.stringify(result.results))
    assert.equal(
      result.results.find((item) => item.checkId === 'function')?.passed,
      conceptMode || !wrongMission,
    )
    assert.equal(result.results.find((item) => item.checkId === 'output')?.passed, true)
    if (conceptMode) {
      const concepts = result.results.filter((item) => item.kind === 'structure')
      assert.equal(concepts.length, 9)
      assert.deepEqual(
        concepts.map(({ passed }) => passed),
        [!wrongMission, true, true, true, true, true, true, true, true],
      )
    }
  } catch (error) {
    if (!revokeMission && !syntaxMission) throw error
    if (syntaxMission) assert(error instanceof Error && error.message.includes('não compila'))
    rejected = true
  }
  assert.equal(rejected, revokeMission || syntaxMission)
  assert.equal(executionRetired, !syntaxMission)
  assert.equal(runtimeStopped, !syntaxMission)
  if (syntaxMission) assert.equal(captures.length, 0)
  assert.equal(sourceRetirements, 1)
  assert([...jobs.values()].every((job) => job.retired))
  assert(captures.every((capture) => capture.stoppedAndDestroyed))
  const receipt = {
    version: 1,
    sourceSha: process.env.SOURCE_SHA ?? process.env.GITHUB_SHA,
    image,
    sdkSha256: build.hash,
    authority:
      'controlled QA source receipts/authorization and SDK HTTP; real CPython, SDK curation, Members namespace/grader and isolated mission runner',
    wrongMission,
    concepts: conceptMode,
    revoked: revokeMission,
    syntax: syntaxMission,
    rejected,
    result,
    targetRevision: metadata.revision,
    protectedRevision: batch.inputs.find((item) => item.id === 'solution')?.snapshot.revision,
    executionRetired,
    runtimeStopped,
    sourceRetirements,
    sdkCaptures: captures.length,
    sdkRetired: [...jobs.values()].every((job) => job.retired),
  }
  await writeFile(path.join(output, 'receipt.json'), JSON.stringify(receipt, null, 2))
  console.log(JSON.stringify(receipt))
  process.exit(0)
}
let golden: string | undefined
const samples: {
  totalMs: number
  captures: number
  execMs: number
  writeMs: number
  cleanupMs: number
  parentRssBytes: number
}[] = []
for (iteration = -3; iteration < 10; iteration++) {
  const before = captures.length
  const started = performance.now()
  const lease = await service.analyze({
    userId: 'benchmark-user',
    accountId: 'benchmark-account',
    project,
    checks: [],
    references,
    signal: new AbortController().signal,
    async authorize() {
      return {}
    },
  })
  try {
    const results = []
    for (const id of ['learner', 'initial', 'solution'] as const)
      results.push(await lease.resolve(id, [{ module: '__main__', path: ['chosen'] }]))
    await lease.attest(results)
    const stable = results.map(({ inputId, modules, lookups }) => ({ inputId, modules, lookups }))
    for (const result of results) {
      const lookup = result.lookups[0]
      assert(lookup?.status === 'candidate')
      assert.deepEqual(lookup.value, { kind: 'external', module: 'math', name: 'sqrt' })
    }
    const digest = await sha256Hex(canonicalJson(stable))
    if (golden === undefined) golden = digest
    assert.equal(digest, golden, 'namespace results must be stable for every real SDK capture')
  } finally {
    await lease.retire()
  }
  const current = captures.slice(before)
  if (iteration >= 0)
    samples.push({
      totalMs: performance.now() - started,
      captures: current.length,
      execMs: current.reduce((sum, item) => sum + item.execMs, 0),
      writeMs: current.reduce((sum, item) => sum + item.writeMs, 0),
      cleanupMs: current.reduce((sum, item) => sum + item.cleanupMs, 0),
      parentRssBytes: process.memoryUsage().rss,
    })
  console.log(
    JSON.stringify({
      namespaceBenchmarkIteration: iteration,
      captures: current.length,
      totalMs: performance.now() - started,
    }),
  )
  jobs.clear()
}
const baselineFile = process.env.NAMESPACE_BASELINE_JSON
if (baselineFile) {
  const baseline = JSON.parse(await readFile(baselineFile, 'utf8'))
  assert.equal(golden, baseline.goldenSha256)
  assert.equal(metadata.revision, baseline.targetRevision)
  assert.equal(build.hash, baseline.sdkSha256)
}
const percentile = (percent: number) => {
  const sorted = samples.map((item) => item.totalMs).sort((a, b) => a - b)
  const value = sorted[Math.ceil(sorted.length * percent) - 1]
  assert(value !== undefined)
  return value
}
const summary = {
  version: 1,
  sourceSha: process.env.GITHUB_SHA,
  authority:
    'controlled QA authorization/receipt ports; real compile-only SDK and production SDK adapters',
  scope:
    'three identical full snapshots, sequential resolution, no public HTTP/SQL/real-user latency claim',
  warmups: 3,
  runs: samples.length,
  goldenSha256: golden,
  targetRevision: metadata.revision,
  sdkSha256: build.hash,
  compileOnceMs: compileMs,
  throughputRunsPerSecond:
    samples.length / (samples.reduce((sum, item) => sum + item.totalMs, 0) / 1000),
  parentRssObservedMaxBytes: Math.max(...samples.map((item) => item.parentRssBytes)),
  sandboxMemoryLimitBytes: 1024 ** 3,
  p50Ms: percentile(0.5),
  p95Ms: percentile(0.95),
  p99Ms: percentile(0.99),
  samples,
  captures,
}
await writeFile(path.join(output, 'summary.json'), JSON.stringify(summary, null, 2))
console.log(
  JSON.stringify({
    namespaceBenchmark: true,
    p50Ms: summary.p50Ms,
    p95Ms: summary.p95Ms,
    goldenSha256: golden,
    capturesPerRun: samples.map((item) => item.captures),
  }),
)
