import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { SectionPythonProjectCheck } from '@sistemazero/core/learning'
import { checkStudioPythonRevision } from '@sistemazero/core/studio/python-runtime-client'
import {
  studioPythonDeploymentRoute,
  studioPythonRuntimeRoute,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import { PythonObjectiveNamespaceService } from '../../members/src/application/studio/python-objective-namespace.service'
import { capturePythonObjectiveReferences } from '../../members/src/application/studio/python-objective-references'
import { PythonObjectiveSourceAnalysisService } from '../../members/src/application/studio/python-objective-source-analysis.service'
import { PythonProjectCheckerService } from '../../members/src/application/studio/python-project-checker.service'
import { createStudioRuntimeHosts } from '../../members/src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../members/src/domain/studio/runtime-policy'
import { loadStudioAuthoringPolicy } from '../../members/src/infrastructure/config/studio-authoring-policy'
import { documentFixture } from '../../studio/src/state/fixtures/projectDocuments'
import { hostedPythonTimings } from './hosted-python-timings'

let phase = 'configuration'

/** Hosted internal transport + canonical services. Identity/reference ports below
 * are synthetic QA authority, not a Members HTTP login or learner database test.
 * Every compile, SDK lease and execution uses the deployed Worker and immutable
 * R2 SDK. No browser, Docker, build or learner data is used on this machine.
 */
async function main() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  const environment = process.env.RUNTIME_TARGET
  assert(environment === 'staging' || environment === 'production')
  const canonicalRuntimeUrl =
    environment === 'staging'
      ? 'https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev'
      : 'https://sistemazero-studio-runtime.helena-bcc.workers.dev'
  const runtimeUrl = process.env.RUNTIME_QUALIFICATION_ORIGIN ?? canonicalRuntimeUrl
  if (runtimeUrl !== canonicalRuntimeUrl) {
    assert.equal(environment, 'staging')
    assert(
      /^https:\/\/sz-runtime-qualification-[0-9]{1,16}-[0-9]{1,4}\.helena-bcc\.workers\.dev$/.test(
        runtimeUrl,
      ),
    )
  }
  const runtimeToken = process.env.SZ_OBJECTIVES_RUNTIME_TOKEN
  assert(runtimeToken)
  const descriptor = JSON.parse(
    await readFile(`scripts/release/objectives-python-${environment}.json`, 'utf8'),
  )
  const authoring = await loadStudioAuthoringPolicy({
    STUDIO_AUTHORING_POLICY_SHA256: descriptor.afterPolicySha256,
  })
  assert(authoring)
  const configuration = authoring.describe()
  const selected = configuration.releases.filter(
    (item) => item.status === 'active' && item.runtime.profileId === 'python-browser',
  )
  assert.equal(selected.length, 1)
  const selection = selected[0]!.runtime
  assert.equal(selection.manifestSha256, descriptor.runtimeManifestSha256)
  phase = 'deployment'
  const response = await fetch(
    new URL(studioPythonDeploymentRoute(selection.manifestSha256), runtimeUrl),
    { signal: AbortSignal.timeout(15000) },
  )
  assert(response.ok)
  const deployment = await verifyStudioPythonDeployment(await response.json())
  assert.equal(deployment.release.manifestSha256, selection.manifestSha256)
  assert.equal(deployment.distributionSha256, descriptor.distributionSha256)
  const baseline = JSON.parse(
    await readFile(`scripts/release/objectives-python-baselines/${environment}.json`, 'utf8'),
  )
  phase = 'history'
  let previousSdksVerified = 0
  for (const original of baseline.worker.deployments) {
    const hash = original.deployment.release.manifestSha256
    const metadataResponse = await fetch(new URL(studioPythonDeploymentRoute(hash), runtimeUrl), {
      signal: AbortSignal.timeout(15000),
    })
    assert(metadataResponse.ok)
    const metadata = await metadataResponse.json()
    assert.equal(canonicalJson(metadata), canonicalJson(original.deployment))
    const frame = original.deployment.distribution.files.find(
      (file: { path: string }) => file.path === 'frame.html',
    )
    assert(frame && frame.bytes <= 64000)
    const entry = await fetch(new URL(`${studioPythonRuntimeRoute(hash)}frame.html`, runtimeUrl), {
      signal: AbortSignal.timeout(15000),
    })
    assert.equal(entry.status, 200)
    assert.equal(entry.headers.get('Cross-Origin-Embedder-Policy'), 'require-corp')
    const bytes = new Uint8Array(await entry.arrayBuffer())
    assert.equal(bytes.length, frame.bytes)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), frame.sha256)
    previousSdksVerified += 1
  }
  phase = 'policy'
  const hosts = configuration.catalog.releases
    .filter((release) => release.manifest.programmingLanguage === 'python')
    .map((release) => ({
      runtime: {
        profileId: release.profileId,
        releaseId: release.releaseId,
        manifestSha256: release.manifestSha256,
      },
      origin: runtimeUrl,
    }))
  const policy = await createStudioRuntimePolicy(
    configuration,
    createStudioRuntimeHosts(configuration.catalog, hosts),
  )
  let cleanupFailures = 0
  const cleanupFailed = () => {
    cleanupFailures += 1
  }
  const timings = hostedPythonTimings()
  const { fetchImpl } = timings
  const sourceAnalysis = new PythonObjectiveSourceAnalysisService({
    fetchImpl,
    runtimeUrl,
    runtimeToken,
    authoring,
    policy,
    cleanupFailed,
  })
  const namespace = new PythonObjectiveNamespaceService({
    fetchImpl,
    runtimeUrl,
    runtimeToken,
    sourceAnalysis,
    cleanupFailed,
  })
  let observedExecutions = 0
  const checker = new PythonProjectCheckerService({
    runtimeUrl,
    runtimeToken,
    policy,
    namespace,
    cleanupFailed,
    async execute(options) {
      const result = await checkStudioPythonRevision({ ...options, fetchImpl })
      assert(result.executions?.length)
      for (const execution of result.executions) {
        assert.equal(execution.report.stopped, true)
        assert(!execution.report.stdout.includes('REFERENCE_MUST_NOT_EXECUTE'))
        observedExecutions += 1
      }
      return result
    },
  })
  const checks: SectionPythonProjectCheck[] = [
    {
      id: 'calculo',
      label: 'Calcular',
      programmingLanguage: 'python',
      profileId: selection.profileId,
      rule: {
        type: 'functionReturns',
        module: 'helper.py',
        name: 'somar',
        cases: [
          { args: [1, 2], expected: 3 },
          { args: [2, -2], expected: 0 },
        ],
      },
    },
  ]
  phase = 'fixture'
  const scope = `qa-hosted-objectives-${randomUUID()}`
  const model = documentFixture('python', 'pro')
  assert(model.programmingLanguage === 'python' && model.kind === 'pro')
  model.id = scope
  model.runtime = selection
  model.assets = []
  delete model.coverAssetName
  model.installedExtensions = []
  model.python.entrypoint = 'main.py'
  model.python.dependencyLock.runtimeManifestSha256 = selection.manifestSha256
  model.tree = {
    'main.py': {
      kind: 'file',
      content: 'import helper as ferramenta\nraise RuntimeError("REFERENCE_MUST_NOT_EXECUTE")\n',
    },
    'helper.py': { kind: 'file', content: 'def somar(a,b): return a+b\n' },
    'requirements.txt': { kind: 'file', content: '' },
  }
  const outcomes = []
  for (const correct of [true, false]) {
    const project: typeof model = structuredClone(model)
    project.python.entrypoint = 'play.py'
    project.tree = {
      'play.py': { kind: 'file', content: 'import calculo as caixa\n' },
      'calculo.py': { kind: 'file', content: `def juntar(x,y): return x${correct ? '+' : '-'}y\n` },
      'requirements.txt': { kind: 'file', content: '' },
    }
    const references = capturePythonObjectiveReferences({
      userId: scope,
      accountId: null,
      identity: { version: 1, kind: 'lesson-section', id: scope, revision: await sha256Hex(scope) },
      initial: model,
      solution: model,
      async assertCurrent(signal) {
        signal.throwIfAborted()
      },
    })
    timings.reset()
    const started = performance.now()
    phase = correct ? 'valid-project' : 'invalid-project'
    const result: Awaited<ReturnType<typeof checker.grade>> = await checker
      .grade({
        userId: scope,
        accountId: null,
        project,
        checks,
        references,
        async authorize(signal) {
          signal.throwIfAborted()
          return {}
        },
      })
      .catch((error: unknown) => {
        console.error('[hosted-timings]', JSON.stringify(timings.report()))
        throw error
      })
    assert.equal(result.passed, correct)
    assert.equal(result.results.find((item) => item.checkId === 'calculo')?.passed, correct)
    outcomes.push({
      correct,
      passed: result.passed,
      totalMs: Math.round(performance.now() - started),
      untilHeaders: timings.report(),
    })
  }
  phase = 'cleanup'
  assert(observedExecutions >= 2)
  assert.equal(cleanupFailures, 0)
  await mkdir('output/hosted-objectives', { recursive: true })
  const receipt = {
    version: 1,
    environment,
    runtimeOrigin: runtimeUrl,
    source: process.env.EXPECTED_SHA,
    runtimeManifestSha256: selection.manifestSha256,
    distributionSha256: descriptor.distributionSha256,
    syntheticAuthority: true,
    membersHttpAuthQualified: false,
    learnerDataRead: false,
    learnerDatabaseWrites: false,
    observedExecutions,
    previousSdksVerified,
    stopped: true,
    cleanupFailures,
    outcomes,
  }
  await writeFile(`output/hosted-objectives/${environment}.json`, JSON.stringify(receipt, null, 2))
  console.log(JSON.stringify(receipt))
}
try {
  await main()
} catch {
  console.error(`[hosted-stage:${phase}]`)
  // Never print provider bodies, bearer headers, snapshots or exception objects.
  console.error(
    'Prova hospedada não concluída. Nenhum dado de aluno foi utilizado; confira o estado remoto antes de repetir.',
  )
  process.exitCode = 1
}
