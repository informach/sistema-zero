import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { canonicalJson } from '../../packages/core/src/creations/content-fingerprint'
import { studioPythonExecutionRevision } from '../../packages/core/src/studio/python-execution-content'
import { StudioPythonPlaytestRecipeSchema } from '../../packages/core/src/studio/python-playtest'
import {
  StudioPythonDistributionSchema,
  studioPythonRuntimePrefix,
  studioPythonRuntimeRoute,
  verifyStudioPythonDeployment,
} from '../../packages/core/src/studio/python-runtime-distribution'
import { StudioPythonValidationReportSchema } from '../../packages/core/src/studio/python-validation'
import { createStudioRuntimeRelease } from '../../packages/core/src/studio/runtime-catalog'
import { buildPythonRuntimeDistribution } from '../../packages/studio/scripts/build-python-runtime'
import { pythonFrameContentSecurityPolicy } from '../../packages/studio/src/runtime/python/framePolicy'
import { PGZERO_EXTENSION } from '../../packages/studio/src/runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../../packages/studio/src/runtime/python/pygame/contract'
import {
  RAYLIB_2D_EXTENSION,
  RAYLIB_3D_EXTENSION,
} from '../../packages/studio/src/runtime/python/raylib/contract'
import { preparePythonExecutionSnapshot } from '../../packages/studio/src/runtime/python/snapshot'
import {
  createPythonDistributionRegistry,
  type RuntimeDistributionBucket,
  storePythonRuntimeDistribution,
} from '../../packages/studio-runtime/src/python-distributions'
import type { PythonInputBucket } from '../../packages/studio-runtime/src/python-inputs'
import {
  servePythonPreview,
  storePythonPreview,
} from '../../packages/studio-runtime/src/python-previews'
import { runtimeFixtureProject } from './fixtures'
import { createPythonInspectionProbe } from './inspectionFixtures'
import { createRuntimeNetworkProfile } from './network'
import { TURTLE_EXTENSION } from './turtleFixtures'

let pintaProbeCss: Promise<string> | undefined

// Bun1.3 Windows leaks server sockets into child_process children (oven-sh/bun#36938).
// Fail before building/listening instead of producing unreliable qualification results.
if (process.platform === 'win32' && !Bun.semver.satisfies(Bun.version, '>=1.4.0'))
  throw new Error('O servidor de provas Python no Windows exige Bun 1.4 ou superior; use 1.4.3.')

async function prepareDistribution() {
  const directory = process.env.PYTHON_PROBE_DISTRIBUTION_DIRECTORY
  const expectedHash = process.env.PYTHON_PROBE_DISTRIBUTION_SHA256
  const recipe = process.env.PYTHON_PROBE_STDLIB_RECIPE
  if (directory === undefined && expectedHash === undefined) {
    const standardLibrary = recipe === undefined ? undefined : await Bun.file(recipe).json()
    return buildPythonRuntimeDistribution({
      standardLibrary,
      ...(process.env.PYTHON_PROBE_PINTA_SCENES === '1' ? { pintaScenes: true } : {}),
    })
  }
  if (!directory || !expectedHash || !/^[a-f0-9]{64}$/.test(expectedHash) || recipe !== undefined)
    throw new Error('A distribuição pré-compilada exige diretório e SHA-256, sem outra receita.')
  const manifest = StudioPythonDistributionSchema.parse(
    await Bun.file(resolve(directory, 'distribution.json')).json(),
  )
  const hash = createHash('sha256').update(canonicalJson(manifest)).digest('hex')
  if (hash !== expectedHash) throw new Error('SHA-256 da distribuição pré-compilada diferente.')
  // storePythonRuntimeDistribution verifies every file and gzip representation before serving.
  // These are host-only qualification inputs; projects and HTTP cannot select a directory.
  return { directory: resolve(directory), hash, manifest }
}
const releaseFile = process.env.PYTHON_PROBE_RELEASE_FILE
const expectedRelease = process.env.PYTHON_PROBE_RELEASE_MANIFEST_SHA256
if (releaseFile !== undefined || expectedRelease !== undefined) {
  if (
    !releaseFile ||
    !isAbsolute(releaseFile) ||
    !expectedRelease ||
    !/^[a-f0-9]{64}$/.test(expectedRelease) ||
    !process.env.PYTHON_PROBE_DISTRIBUTION_DIRECTORY ||
    !process.env.PYTHON_PROBE_DISTRIBUTION_SHA256
  )
    throw new Error('A release explícita exige arquivo absoluto, SHA e distribuição pré-compilada.')
}
const distribution = await prepareDistribution()
const hostPort = Number(process.env.PYTHON_PROBE_PORT ?? '5297')
const extraParentsRaw = JSON.parse(process.env.PYTHON_PROBE_PARENT_ORIGINS_JSON ?? '[]') as unknown
if (
  !Array.isArray(extraParentsRaw) ||
  extraParentsRaw.length > 4 ||
  extraParentsRaw.some((value) => {
    if (typeof value !== 'string') return true
    const origin = URL.parse(value)
    if (!origin) return true
    return (
      origin.href !== `${origin.origin}/` ||
      origin.protocol !== 'http:' ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
    )
  })
)
  throw new Error('Origens adicionais da prova Python precisam ser loopback e exatas.')
const extraParentOrigins = extraParentsRaw as string[]
// Real build bytes, test-only approval. Product catalog activation remains a separate gate.
async function prepareRelease() {
  // Host-only input; an explicit candidate never falls back to the legacy release.
  // Its approval and catalog activation remain separate from this integrity check.
  if (releaseFile !== undefined && expectedRelease !== undefined) {
    const info = await stat(releaseFile)
    if (!info.isFile() || info.size > 2_000_000)
      throw new Error('O arquivo de release QA excede o contrato de metadados.')
    const bytes = await readFile(releaseFile)
    if (bytes.byteLength > 2_000_000)
      throw new Error('O arquivo de release QA cresceu durante a leitura.')
    const verified = await verifyStudioPythonDeployment({
      release: JSON.parse(bytes.toString('utf8')),
      distribution: distribution.manifest,
    })
    if (verified.release.manifestSha256 !== expectedRelease)
      throw new Error('A release QA não corresponde ao SHA explícito.')
    return verified.release
  }
  return createStudioRuntimeRelease({
    manifestVersion: 1,
    profileId: 'python-probe',
    releaseId: 'probe-1',
    programmingLanguage: 'python',
    kinds: ['classic', 'pro'],
    modes: ['blocks', 'bridge', 'code'],
    // Mirrors the publish+assist candidate (python-browser/2026-10-21-audio-2): the editor,
    // public-play and Zappy proofs exercise publication and assistance, which now require
    // the release to declare them.
    capabilities: ['edit', 'export-source', 'execute', 'python-repl', 'publish', 'assist'],
    extensions: [
      { id: TURTLE_EXTENSION.id, versions: [TURTLE_EXTENSION.version] },
      { id: PGZERO_EXTENSION.id, versions: [PGZERO_EXTENSION.version] },
      { id: PYGAME_EXTENSION.id, versions: [PYGAME_EXTENSION.version] },
      { id: RAYLIB_2D_EXTENSION.id, versions: [RAYLIB_2D_EXTENSION.version] },
      { id: RAYLIB_3D_EXTENSION.id, versions: [RAYLIB_3D_EXTENSION.version] },
    ],
    sourceTargets: ['browser', 'desktop'],
    requiredBrowserFeatures: ['wasm', 'worker', 'jspi', 'trusted-types'],
    artifacts: distribution.manifest.files.map(({ path, sha256 }) => ({ path, sha256 })),
    python: {
      version: distribution.manifest.pythonVersion,
      packages: [],
      providedModules: distribution.manifest.providedModules,
      features: distribution.manifest.features,
    },
  })
}
const release = await prepareRelease()
const deployment = { release, distribution: distribution.manifest }
async function qualifiedProject(name: string) {
  const project = await runtimeFixtureProject(name)
  project.runtime = {
    profileId: release.profileId,
    releaseId: release.releaseId,
    manifestSha256: release.manifestSha256,
  }
  project.python.dependencyLock.runtimeManifestSha256 = release.manifestSha256
  return project
}
async function qualifiedFixture(name: string) {
  const snapshot = await preparePythonExecutionSnapshot(await qualifiedProject(name))
  return {
    ...snapshot,
    files: snapshot.files.map(({ bytes, ...file }) => ({ ...file, bytes: [...bytes] })),
  }
}
const stored = new Map<string, { bytes: Uint8Array<ArrayBuffer>; hash: ArrayBuffer }>()
const bucket: RuntimeDistributionBucket = {
  async put(key, input, options) {
    if (options.onlyIf.etagDoesNotMatch === '*' && stored.has(key)) return null
    const bytes = new Uint8Array(input)
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    if (createHash('sha256').update(bytes).digest('hex') !== options.sha256)
      throw new Error('Storage checksum mismatch')
    stored.set(key, { bytes, hash })
    return { etag: options.sha256 }
  },
  async get(key) {
    const object = stored.get(key)
    return object
      ? {
          body: new Blob([object.bytes]).stream(),
          size: object.bytes.length,
          checksums: { sha256: object.hash },
        }
      : null
  },
}
await storePythonRuntimeDistribution({
  bucket,
  deployment,
  read: async (path) =>
    new Uint8Array(await Bun.file(resolve(distribution.directory, path)).arrayBuffer()),
})
const registry = await createPythonDistributionRegistry({
  approvedDeployments: [deployment],
  parentOrigins: [
    `http://127.0.0.1:${hostPort}`,
    ...(process.env.PYTHON_PROBE_EDITOR === '1' ? ['http://127.0.0.1:5298'] : []),
    ...extraParentOrigins,
  ],
  status: () => 'active',
})
const serveDistribution = registry.serve
// The Pro candidate preview ("Proposta Python"): the studio-runtime launcher, stored in memory and
// served from the runtime origin like STUDIO_PYTHON_PREVIEW_ORIGIN. The report is synthetic service
// evidence (as in python-previews.test.ts); the browser still runs the real distribution.
const previewObjects = new Map<string, { bytes: Uint8Array<ArrayBuffer>; hash: ArrayBuffer }>()
const previewBucket: PythonInputBucket = {
  async get(key) {
    const object = previewObjects.get(key)
    return object
      ? {
          body: new Blob([object.bytes]).stream(),
          size: object.bytes.byteLength,
          checksums: { sha256: object.hash },
        }
      : null
  },
  async put(key, value, options) {
    if (options.onlyIf && previewObjects.has(key)) return null
    const bytes =
      value instanceof Uint8Array
        ? new Uint8Array(value)
        : new Uint8Array(await new Response(value).arrayBuffer())
    if (createHash('sha256').update(bytes).digest('hex') !== options.sha256)
      throw new Error('Preview checksum mismatch')
    previewObjects.set(key, { bytes, hash: await crypto.subtle.digest('SHA-256', bytes) })
    return { etag: options.sha256 }
  },
  async delete(keys) {
    for (const key of keys) previewObjects.delete(key)
  },
}
async function createCandidatePreview(serviceOrigin: string) {
  const project = await qualifiedProject('turtleDrawing')
  const prepared = await preparePythonExecutionSnapshot(project)
  const content = {
    version: 1 as const,
    configuration: prepared.configuration,
    directories: prepared.directories,
    files: prepared.files.map(({ path, kind, sha256, bytes }) => ({
      path,
      kind,
      sha256,
      byteLength: bytes.byteLength,
    })),
  }
  const snapshot = {
    ...content,
    projectId: prepared.projectId,
    revision: await studioPythonExecutionRevision(content),
  }
  const recipe = StudioPythonPlaytestRecipeSchema.parse({ version: 1 })
  const python = {
    revision: snapshot.revision,
    runtimeManifestSha256: release.manifestSha256,
    pythonVersion: distribution.manifest.pythonVersion,
  }
  const report = StudioPythonValidationReportSchema.parse({
    version: 1,
    projectId: snapshot.projectId,
    recipe,
    status: 'passed',
    inspection: {
      version: 1,
      ...python,
      status: 'passed',
      files: snapshot.files
        .filter((file) => file.path.endsWith('.py'))
        .map((file) => ({
          path: file.path,
          sha256: file.sha256,
          status: 'passed',
          diagnostics: [],
        })),
    },
    execution: {
      version: 1,
      projectId: snapshot.projectId,
      ...python,
      instanceId: crypto.randomUUID(),
      runId: crypto.randomUUID(),
      recipe,
      status: 'passed',
      started: true,
      stopped: true,
      stateBeforeStop: 'completed',
      observedDurationMs: 1000,
      stdout: 'drawing-ready\n',
      stderr: '',
      omittedChars: 0,
      errors: [],
      input: { stdinRequests: 0, stdinSubmitted: 0, keysDispatched: 0, clicksDispatched: 0 },
    },
  })
  const reference = await storePythonPreview({
    bucket: previewBucket,
    registry,
    runtimeBucket: bucket,
    serviceOrigin,
    preview: { parentOrigin: `http://127.0.0.1:${hostPort}` },
    snapshot,
    input: {
      version: 1,
      inputId: crypto.randomUUID().replaceAll('-', ''),
      requestId: crypto.randomUUID(),
      generation: crypto.randomUUID(),
      projectId: snapshot.projectId,
      owner: 'd'.repeat(64),
      executionId: 'python-candidate-probe',
      revision: snapshot.revision,
      expiresAt: Date.now() + 3_600_000,
    },
    report,
    validation: { profileVersion: 1, runtimeFingerprint: 'e'.repeat(64) },
    signal: AbortSignal.timeout(60_000),
    assertCurrent() {},
    async readProject(path) {
      const file = prepared.files.find((item) => item.path === path)
      if (!file) throw new Error('Arquivo da prévia ausente.')
      return new Blob([file.bytes]).stream()
    },
  })
  return { project, reference }
}
const frame = await Bun.build({
  entrypoints: [resolve(import.meta.dirname, 'frame.ts')],
  target: 'browser',
  format: 'esm',
})
if (!frame.success || frame.outputs.length !== 1)
  throw new AggregateError(frame.logs, 'Probe build failed')
const frameSource = await frame.outputs[0]!.text()
const hostBuild = await Bun.build({
  entrypoints: [resolve(import.meta.dirname, 'host.ts')],
  target: 'browser',
  format: 'esm',
})
if (!hostBuild.success || hostBuild.outputs.length !== 1)
  throw new AggregateError(hostBuild.logs, 'Host probe build failed')
const hostSource = await hostBuild.outputs[0]!.text()
const rawHostBuild = await Bun.build({
  entrypoints: [resolve(import.meta.dirname, 'rawHost.ts')],
  target: 'browser',
  format: 'esm',
})
if (!rawHostBuild.success || rawHostBuild.outputs.length !== 1)
  throw new AggregateError(rawHostBuild.logs, 'Raw host probe build failed')
const rawHostSource = await rawHostBuild.outputs[0]!.text()
const providerHostBuild = await Bun.build({
  entrypoints: [resolve(import.meta.dirname, 'providerHost.ts')],
  target: 'browser',
  format: 'esm',
})
if (!providerHostBuild.success || providerHostBuild.outputs.length !== 1)
  throw new AggregateError(providerHostBuild.logs, 'Provider host probe build failed')
const providerHostSource = await providerHostBuild.outputs[0]!.text()
const analysisBuild = await Bun.build({
  entrypoints: [resolve(import.meta.dirname, 'analysisHost.ts')],
  target: 'browser',
  format: 'esm',
})
if (!analysisBuild.success || analysisBuild.outputs.length !== 1)
  throw new AggregateError(analysisBuild.logs, 'Analysis host build failed')
const analysisHostSource = await analysisBuild.outputs[0]!.text()
const lessonBuild = await Bun.build({
  entrypoints: [
    resolve(import.meta.dirname, '../../packages/studio/e2e-runtime/fixtures/lessonHost.tsx'),
  ],
  target: 'browser',
  format: 'esm',
})
if (!lessonBuild.success || lessonBuild.outputs.length !== 1)
  throw new AggregateError(lessonBuild.logs, 'Lesson host build failed')
const lessonHostSource = await lessonBuild.outputs[0]!.text()
const candidateBuild = await Bun.build({
  entrypoints: [
    resolve(import.meta.dirname, '../../packages/studio/e2e-runtime/fixtures/candidateHost.tsx'),
  ],
  target: 'browser',
  format: 'esm',
})
if (!candidateBuild.success || candidateBuild.outputs.length !== 1)
  throw new AggregateError(candidateBuild.logs, 'Candidate host build failed')
const candidateHostSource = await candidateBuild.outputs[0]!.text()
const artifactPaths = new Set(distribution.manifest.files.map((file) => file.path))
const bootRequests = new Map(
  ['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map((name) => [name, 0]),
)
const network =
  process.env.PYTHON_PROBE_NETWORK === 'reference' ? createRuntimeNetworkProfile() : undefined
// Qualification evidence records only cookie presence, never cookie values or project bytes.
const runtimePrivacy: { path: string; hasCookie: boolean }[] = []
let runtimePrivacyOverflow = false
const runtime = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    const url = new URL(request.url)
    if (runtimePrivacy.length < 4096)
      runtimePrivacy.push({ path: url.pathname, hasCookie: request.headers.has('cookie') })
    else runtimePrivacyOverflow = true
    if (url.pathname.startsWith('/v1/python-previews/'))
      return servePythonPreview(request, {
        bucket: previewBucket,
        runtimeBucket: bucket,
        registry,
        serviceOrigin: runtime.url.origin,
        assertCurrent() {},
        async authorize() {
          return true
        },
      })
    if (
      url.pathname.startsWith('/v1/runtimes/') ||
      url.pathname.startsWith('/v1/runtime-deployments/')
    ) {
      const name = url.pathname.slice(studioPythonRuntimeRoute(release.manifestSha256).length)
      if (
        request.method === 'GET' &&
        url.pathname.startsWith(studioPythonRuntimeRoute(release.manifestSha256)) &&
        bootRequests.has(name)
      )
        bootRequests.set(name, (bootRequests.get(name) ?? 0) + 1)
      const response = await serveDistribution(request, bucket)
      return network ? network.shape(response) : response
    }
    const base = `${url.origin}/runtime/`
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    }
    if (url.pathname === '/frame')
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>Python worker integration probe</title><script type="module" src="/runtime/probe.mjs"></script>',
        {
          headers: {
            ...headers,
            'Content-Type': 'text/html',
            'Content-Security-Policy': [
              "default-src 'none'",
              'sandbox allow-scripts',
              "base-uri 'none'",
              "object-src 'none'",
              "form-action 'none'",
              `script-src 'wasm-unsafe-eval' ${base}`,
              `connect-src data: blob: ${base} ${url.origin}/fixture/`,
              `worker-src blob: ${base}`,
              "require-trusted-types-for 'script'",
              'trusted-types sz-python-bootstrap',
            ].join('; '),
          },
        },
      )
    if (url.pathname.startsWith('/fixture/')) {
      try {
        return Response.json(await qualifiedFixture(url.pathname.slice('/fixture/'.length)), {
          headers,
        })
      } catch {
        return new Response('Unknown fixture', { status: 404, headers })
      }
    }
    if (url.pathname === '/runtime/probe.mjs')
      return new Response(frameSource, {
        headers: { ...headers, 'Content-Type': 'text/javascript' },
      })
    const path = url.pathname.slice('/runtime/'.length)
    if (!url.pathname.startsWith('/runtime/') || !artifactPaths.has(path))
      return new Response('Not found', { status: 404 })
    const type = path.endsWith('.mjs')
      ? 'text/javascript'
      : path.endsWith('.wasm')
        ? 'application/wasm'
        : path.endsWith('.json')
          ? 'application/json'
          : path.endsWith('.html')
            ? 'text/html'
            : 'application/octet-stream'
    const artifact = stored.get(`${studioPythonRuntimePrefix(release.manifestSha256)}files/${path}`)
    if (!artifact) return new Response('Not found', { status: 404 })
    return new Response(new Uint8Array(artifact.bytes), {
      headers: {
        ...headers,
        'Content-Type': type,
        ...(path === 'frame.html'
          ? { 'Content-Security-Policy': pythonFrameContentSecurityPolicy(base) }
          : {}),
      },
    })
  },
})
const languageProbe =
  process.env.PYTHON_PROBE_EDITOR === '1'
    ? (await import('./languageService')).createEditorLanguageProbe()
    : undefined
const lessonProbe = await (await import('./lessonService')).createLessonRuntimeProbe(
  release,
  runtime.url.origin,
)
const publicProbe =
  process.env.PYTHON_PROBE_EDITOR === '1'
    ? await (await import('./publicService')).createPublicRuntimeProbe(
        release,
        runtime.url.origin,
        `http://127.0.0.1:${hostPort}`,
      )
    : undefined
const inspectionProbe = await createPythonInspectionProbe(release, runtime.url.origin)
/**
 * Os cabeçalhos medidos nas páginas do produto, por `?pagina=`: `estudio` é o editor clássico
 * (COOP same-origin, sem COEP) e `pro` é o /estudio/pro e o /arquipelago (COOP same-origin e COEP
 * credentialless, `community-kids/next.config.ts` e `familia/next.config.ts`). Sem o parâmetro,
 * a página fica como sempre foi.
 */
const PRODUCT_PAGE_HEADERS: Record<string, Record<string, string>> = {
  estudio: { 'Cross-Origin-Opener-Policy': 'same-origin' },
  pro: {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'credentialless',
  },
}
function probePage(request: Request, title: string, script: string) {
  const page = new URL(request.url).searchParams.get('pagina')
  const headers = page === null ? {} : PRODUCT_PAGE_HEADERS[page]
  if (!headers) return new Response('Página desconhecida', { status: 400 })
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>${title}</title><body><script type="module" src="${script}"></script>`,
    { headers: { 'Content-Type': 'text/html', ...headers } },
  )
}
const host = Bun.serve({
  hostname: '127.0.0.1',
  port: hostPort,
  async fetch(request) {
    if (new URL(request.url).pathname.startsWith('/inspection-probe/'))
      return inspectionProbe(request)
    const path = new URL(request.url).pathname
    if (
      publicProbe &&
      (path.startsWith('/public-probe/') ||
        path === '/v1/publications' ||
        path === '/api/studio/public-runtime' ||
        path === '/api/studio/publish-standalone' ||
        path === '/api/studio/publication' ||
        path.startsWith('/api/studio/play/'))
    ) {
      const response = await publicProbe.fetch(request)
      if (response) return response
    }
    if (
      path.startsWith('/free-probe/') ||
      path === '/api/studio/free-options' ||
      path === '/api/studio/free-runtime'
    ) {
      const response = await lessonProbe.free.fetch(request)
      if (response) return response
    }
    if (
      path.startsWith('/live-probe/') ||
      path.startsWith('/api/live/') ||
      path.startsWith('/api/admin/live/')
    ) {
      const response = await lessonProbe.live.fetch(request)
      if (response) return response
    }
    if (path.startsWith('/authoring-probe/') || path === '/api/members/studio/authoring-runtime') {
      const response = await lessonProbe.authoring.fetch(request)
      if (response) return response
    }
    if (path.startsWith('/lesson-probe/') || path.startsWith('/api/members/lessons/')) {
      const response = await lessonProbe.fetch(request)
      if (response) return response
    }
    if (path === '/lesson-host.mjs')
      return new Response(lessonHostSource, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/lesson-probe')
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>Lesson runtime probe</title><body><script type="module" src="/lesson-host.mjs"></script>',
        { headers: { 'Content-Type': 'text/html' } },
      )
    if (languageProbe && path.startsWith('/api/studio/python-language'))
      return languageProbe.fetch(request)
    if (path === '/network') return Response.json(network?.snapshot() ?? null)
    if (path === '/runtime-privacy') {
      if (request.method === 'POST') {
        runtimePrivacy.length = 0
        runtimePrivacyOverflow = false
      }
      return Response.json({ requests: runtimePrivacy, overflow: runtimePrivacyOverflow })
    }
    if (path === '/boot-resources') return Response.json(Object.fromEntries(bootRequests))
    if (path === '/distribution')
      return Response.json({
        hash: distribution.hash,
        manifest: distribution.manifest,
        release,
        providerHostSha256: createHash('sha256').update(providerHostSource).digest('hex'),
        storagePrefix: studioPythonRuntimePrefix(release.manifestSha256),
      })
    if (path === '/configuration')
      return Response.json({
        frameURL: `${runtime.url.origin}/runtime/frame.html`,
        rawFrameURL: `${runtime.url.origin}/frame`,
        providerFrameURL: `${runtime.url.origin}${studioPythonRuntimeRoute(release.manifestSha256)}frame.html`,
        runtime: {
          profileId: release.profileId,
          releaseId: release.releaseId,
          manifestSha256: release.manifestSha256,
          features: distribution.manifest.features,
        },
      })
    if (path === '/host.mjs')
      return new Response(hostSource, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/raw-host.mjs')
      return new Response(rawHostSource, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/provider-host.mjs')
      return new Response(providerHostSource, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/pinta-play-button.css') {
      pintaProbeCss ??= import('../../packages/pinta/scripts/pinta-probe-css').then((module) =>
        module.buildPintaProbeCss(),
      )
      return new Response(await pintaProbeCss, { headers: { 'Content-Type': 'text/css' } })
    }
    if (path === '/analysis-host.mjs')
      return new Response(analysisHostSource, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/analysis')
      return probePage(request, 'Python analysis probe', '/analysis-host.mjs')
    if (path === '/candidate-host.mjs')
      return new Response(candidateHostSource, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/candidate')
      return probePage(request, 'Python candidate preview probe', '/candidate-host.mjs')
    if (path === '/candidate-preview' && request.method === 'POST')
      return Response.json(await createCandidatePreview(runtime.url.origin))
    if (path.startsWith('/project/')) {
      try {
        return Response.json(await qualifiedProject(path.slice('/project/'.length)))
      } catch {
        return new Response('Unknown fixture', { status: 404 })
      }
    }
    if (path === '/provider')
      return probePage(request, 'Python provider probe', '/provider-host.mjs')
    if (path.startsWith('/fixture/')) {
      try {
        return Response.json(await qualifiedFixture(path.slice('/fixture/'.length)))
      } catch {
        return new Response('Unknown fixture', { status: 404 })
      }
    }
    if (path === '/supervisor')
      return new Response(
        '<!doctype html><meta charset="utf-8"><title>Python supervisor probe</title><body><script type="module" src="/host.mjs"></script>',
        { headers: { 'Content-Type': 'text/html' } },
      )
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>Python integration probe</title><script type="module" src="/raw-host.mjs"></script>',
      { headers: { 'Content-Type': 'text/html' } },
    )
  },
})
console.log(JSON.stringify({ url: host.url.origin, distribution: distribution.hash }))
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    languageProbe?.dispose()
    host.stop(true)
    runtime.stop(true)
    process.exit(0)
  })
