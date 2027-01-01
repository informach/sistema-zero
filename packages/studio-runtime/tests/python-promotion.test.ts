import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import {
  PYTHON_BINDING_EVIDENCE_FEATURE,
  PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE,
  PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  PYTHON_MULTIPLAYER_PYGAME_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
  PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
  PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  PYTHON_PINTA_REGIONS_FEATURE,
  PYTHON_PINTA_SCENE_MODULE_PATHS,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  PYTHON_SOURCE_ANALYSIS_FEATURE,
  type StudioPythonRuntimeFeature,
} from '@sistemazero/core/studio/python-runtime-features'
import {
  createStudioRuntimeRelease,
  StudioRuntimeReleaseSchema,
} from '@sistemazero/core/studio/runtime-catalog'
import { StudioRuntimeSubjectSchema } from '@sistemazero/core/studio/runtime-subject'
import { createStudioProjectPolicy } from '../../members/src/domain/studio/project-policy'
import {
  prepareStudioAuthoringOptions,
  studioAuthoringChoices,
} from '../../studio/src/core/authoringOptions'
import { PYGAME_GAME_EXAMPLES } from '../../studio/src/examples/python/pygameGames'
import { pythonReleaseOpensMultiplayer } from '../../studio/src/official-extensions/multiplayer/editorHost/labPython'
import { PYTHON_MULTIPLAYER_CODECS } from '../../studio/src/python/extensions/multiplayer/catalog'
import { PGZERO_MODULE_FILES } from '../../studio/src/runtime/python/pgzero/contract'
import {
  PYGAME_CE_WHEEL,
  PYGAME_MODULE_FILES,
} from '../../studio/src/runtime/python/pygame/contract'
import { RAYLIB_MODULE_FILES } from '../../studio/src/runtime/python/raylib/contract'
import { TURTLE_MODULE_FILES } from '../../studio/src/runtime/python/turtle/contract'
import { runPythonPromotionCommand } from '../scripts/promote-python-runtime'
import {
  type PythonPromotionInput,
  preparePythonPromotion,
  setPinnedPygameWheelForTests,
  verifyPythonPromotionPlan,
} from '../scripts/python-promotion-plan'
import {
  restorePublishedPythonDistribution,
  uploadPythonPromotion,
} from '../scripts/python-promotion-r2'
import { sha256 } from '../src/artifacts'
import { fixturePygameWheel, pythonDistributionFixture } from './python-distribution-fixture'

// The fixtures write a stand-in wheel; the check against the pinned one has its own test.
beforeAll(() => setPinnedPygameWheelForTests(fixturePygameWheel()))
afterAll(() => setPinnedPygameWheelForTests(null))

const directories: string[] = []
afterEach(async () => {
  for (const directory of directories.splice(0)) {
    if (!resolve(directory).startsWith(`${resolve(tmpdir())}${sep}sz-python-promotion-`))
      throw new Error('Unsafe test cleanup')
    await rm(directory, { recursive: true, force: true })
  }
})

async function fixture(
  environment: 'staging' | 'production' = 'staging',
  features: readonly StudioPythonRuntimeFeature[] = ['turtle-compound-shapes'],
) {
  const bucketName: PythonPromotionInput['target']['bucketName'] =
    environment === 'staging'
      ? 'sistemazero-studio-artifacts-staging'
      : 'sistemazero-studio-artifacts'
  const storage = await pythonDistributionFixture({
    compressed: true,
    standalone: true,
    boot: true,
    playtest: true,
    sourceAnalysis: features.includes(PYTHON_SOURCE_ANALYSIS_FEATURE),
  })
  const directory = await mkdtemp(join(tmpdir(), 'sz-python-promotion-'))
  directories.push(directory)
  for (const path of [
    'analysis-worker.mjs',
    'analysis-frame.mjs',
    'turtle-renderer.mjs',
    'turtle-protocol.mjs',
    ...TURTLE_MODULE_FILES.map((name) => `turtle/${name}`),
    'pgzero-renderer.mjs',
    'pgzero-protocol.mjs',
    ...PGZERO_MODULE_FILES.map((name) => `pgzero/${name}`),
    'raylib-renderer.mjs',
    'raylib-protocol.mjs',
    ...RAYLIB_MODULE_FILES.map((name) => `raylib/${name}`),
    'LICENSE-pgzero.txt',
    'LICENSE-freefont.txt',
    'LICENSE-raylib.txt',
    'LICENSE-raylib-python-cffi.txt',
    ...PYGAME_MODULE_FILES.map((path) => `pygame/${path}`),
    PYGAME_CE_WHEEL.file,
    // A distribution with the Pinta regions carries the scene module of each 2D extension.
    ...(features.includes(PYTHON_PINTA_REGIONS_FEATURE)
      ? Object.values(PYTHON_PINTA_SCENE_MODULE_PATHS)
      : []),
  ])
    storage.contents.set(path, new TextEncoder().encode(`fixture:${path}`))
  const distribution = {
    ...storage.deployment.distribution,
    features,
    files: await Promise.all(
      [...storage.contents].map(async ([path, bytes]) => ({
        path,
        bytes: bytes.byteLength,
        sha256: await sha256(bytes),
      })),
    ),
  }
  for (const [path, bytes] of storage.contents) {
    await mkdir(dirname(join(directory, path)), { recursive: true })
    await writeFile(join(directory, path), bytes)
  }
  await writeFile(join(directory, 'distribution.json'), JSON.stringify(distribution))
  const input = {
    version: 1,
    environment,
    target: {
      accountId: '1'.repeat(32),
      bucketName,
      runtimeOrigin: `https://python.${environment}.example`,
      parentOrigins: [
        `https://admin.${environment}.example`,
        `https://adult.${environment}.example`,
        `https://kids.${environment}.example`,
      ],
    },
    distribution: { directory, sha256: await sha256Hex(canonicalJson(distribution)) },
    release: {
      profileId: 'python-browser',
      releaseId: '2026-10-19-1',
      capabilities: ['edit', 'execute', 'export-source', 'python-repl', 'pause'],
    },
    baseline: {
      worker: null,
      members: null,
      hosts: [],
      previewOrigin: null,
      frameOrigins: { admin: [], community: [], 'community-kids': [] },
    },
  }
  return { input, distribution, directory, storage }
}

const analysisFeatures = [
  PYTHON_SOURCE_ANALYSIS_FEATURE,
  PYTHON_BINDING_EVIDENCE_FEATURE,
  PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
] as const

test('private compiler promotion preserves the learner SDK and exposes no authoring choice', async () => {
  const original = await fixture()
  const browser = await preparePythonPromotion(original.input)
  const compiler = await fixture('staging', analysisFeatures)
  const plan = await preparePythonPromotion({
    ...compiler.input,
    purpose: 'source-analysis',
    target: original.input.target,
    release: {
      profileId: 'python-objective-compiler',
      releaseId: '2026-12-12-1',
      capabilities: ['execute'],
    },
    baseline: browser.configuration,
  })
  expect(plan.configuration.worker.deployments[0]).toEqual(
    browser.configuration.worker.deployments[0],
  )
  expect(plan.configuration.members.catalog.releases[0]).toEqual(browser.deployment.release)
  expect(plan.configuration.members.releases[0]).toEqual(browser.configuration.members.releases[0])
  expect(plan.configuration.members.releases[1]).toEqual({
    runtime: {
      profileId: plan.deployment.release.profileId,
      releaseId: plan.deployment.release.releaseId,
      manifestSha256: plan.deployment.release.manifestSha256,
    },
    status: 'active',
    purpose: 'source-analysis',
    proTemplateIds: [],
    blockIds: [],
    categoryIds: [],
  })
  const options = await prepareStudioAuthoringOptions({
    legacyJavaScript: true,
    catalog: plan.configuration.members,
  })
  const baseline = await prepareStudioAuthoringOptions({
    legacyJavaScript: true,
    catalog: browser.configuration.members,
  })
  for (const kind of ['classic', 'pro'] as const)
    expect(studioAuthoringChoices(options, kind)).toEqual(studioAuthoringChoices(baseline, kind))
  expect(plan.deployment.release.manifest.capabilities).toEqual(['execute'])
  const serverPolicy = await createStudioProjectPolicy(plan.configuration.members)
  const compilerRuntime = plan.configuration.members.releases[1]!.runtime
  const forged = StudioRuntimeSubjectSchema.parse({
    formatVersion: 3,
    id: crypto.randomUUID(),
    kind: 'classic',
    mode: 'blocks',
    programmingLanguage: 'python',
    runtime: compilerRuntime,
    installedExtensions: [],
    requirements: '',
    python: {
      entrypoint: 'main.py',
      dependencyLock: {
        lockVersion: 1,
        target: 'browser',
        pythonVersion: '3.14.2',
        runtimeManifestSha256: compilerRuntime.manifestSha256,
        requirementsSha256: await sha256Hex(''),
        packages: [],
      },
    },
  })
  expect(() =>
    serverPolicy.resolve(forged, {
      hostOperations: [{ capability: 'execute', state: 'available' }],
      grantedCapabilities: ['execute'],
      curation: {},
    }),
  ).toThrow('compilador privado')
})

test('private compiler refuses authoring rights and incomplete analysis features', async () => {
  const f = await fixture('staging', analysisFeatures)
  const input = {
    ...f.input,
    purpose: 'source-analysis',
    release: { ...f.input.release, profileId: 'python-objective-compiler' },
  }
  await expect(preparePythonPromotion(input)).rejects.toThrow()
  const missing = await fixture()
  await expect(
    preparePythonPromotion({
      ...input,
      distribution: missing.input.distribution,
      release: { ...input.release, capabilities: ['execute'] },
    }),
  ).rejects.toThrow()
})

test('private compiler cannot replace an existing public authoring profile', async () => {
  const original = await fixture()
  const browser = await preparePythonPromotion(original.input)
  const compiler = await fixture('staging', analysisFeatures)
  await expect(
    preparePythonPromotion({
      ...compiler.input,
      purpose: 'source-analysis',
      target: original.input.target,
      release: { ...original.input.release, releaseId: '2026-12-12-1', capabilities: ['execute'] },
      baseline: browser.configuration,
    }),
  ).rejects.toThrow()
})

test('offline plan is deterministic, binds distinct hashes and registers real Python categories', async () => {
  const f = await fixture()
  const first = await preparePythonPromotion(f.input)
  const second = await preparePythonPromotion(f.input)
  expect(second).toEqual(first)
  expect(first.deployment.release.manifestSha256).not.toBe(f.input.distribution.sha256)
  expect(first.configuration.members.catalog.releases[0]?.manifestSha256).toBe(
    first.deployment.release.manifestSha256,
  )
  expect(first.configuration.members.releases[0]?.blockIds).toContain('sz_py_print')
  expect(first.deployment.release.manifest.extensions).toContainEqual({
    id: 'python-pygame',
    versions: ['1.0.0'],
  })
  expect(first.configuration.members.releases[0]?.blockIds).toContain('sz_py_pygame_init')
  expect(first.configuration.members.releases[0]?.blockIds).toContain('sz_py_pygame_image_load')
  const approved = new Set(first.configuration.members.releases[0]?.blockIds)
  for (const example of PYGAME_GAME_EXAMPLES.filter((entry) => entry.kind === 'classic'))
    expect(example.requiredBlockIds?.every((id) => approved.has(id))).toBe(true)
  expect(first.configuration.members.releases[0]?.categoryIds).toContain('Entrada e saída')
  expect(first.configuration.members.releases[0]?.categoryIds).not.toContain('python-basics')
  expect(first.configuration.members.releases[0]?.proTemplateIds).toEqual(['python-blank'])
  expect(first.configuration.frameOrigins.admin).toEqual([f.input.target.runtimeOrigin])
  expect(first.defaults).toEqual({ programmingLanguage: 'javascript', installedExtensions: [] })
  expect(first.workerCatalog.sha256).toBe(
    await sha256Hex(canonicalJson(first.configuration.worker)),
  )
  expect(first.workerCatalog.key).toBe(`runtime-configs/${first.workerCatalog.sha256}.json`)
  expect(first.workerBindings).toEqual({
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: first.workerCatalog.sha256,
    STUDIO_PYTHON_PREVIEW_ORIGIN: f.input.target.runtimeOrigin,
  })
  expect(
    Object.values(first.workerBindings).every((value) => Buffer.byteLength(value) <= 5000),
  ).toBe(true)
  expect(await verifyPythonPromotionPlan(first, first.planSha256)).toEqual(first)
})

test('a product promotion exposes Pygame-ce, the two Raylib extensions and their own blocks', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  expect(plan.deployment.release.manifest.extensions.map(({ id }) => id)).toEqual([
    'python-turtle',
    'python-pgzero',
    'python-pygame',
    'python-raylib-2d',
    'python-raylib-3d',
  ])
  const blocks = plan.configuration.members.releases[0]!.blockIds
  expect(blocks.some((id) => id.startsWith('sz_py_rl2d_'))).toBe(true)
  expect(blocks.some((id) => id.startsWith('sz_py_rl3d_'))).toBe(true)
  expect(plan.input.release).not.toHaveProperty('multiplayer')
  expect(blocks.some((id) => multiplayerBlockIds.has(id))).toBe(false)
})

const multiplayerBlockIds = new Set(PYTHON_MULTIPLAYER_CODECS.map(({ id }) => id))

test('a release that asks for Multiplayer declares it and approves exactly its blocks', async () => {
  const features = ['turtle-compound-shapes', PYTHON_MULTIPLAYER_TURTLE_FEATURE] as const
  const f = await fixture('staging', features)
  const without = await preparePythonPromotion(f.input)
  const input = { ...f.input, release: { ...f.input.release, multiplayer: true } }
  const plan = await preparePythonPromotion(input)
  expect(plan.deployment.release.manifest.extensions).toEqual([
    ...without.deployment.release.manifest.extensions,
    { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
  ])
  // O mesmo SDK: só o manifesto (e por isso a identidade) muda.
  expect(plan.deployment.distribution).toEqual(without.deployment.distribution)
  expect(plan.deployment.release.manifestSha256).not.toBe(without.deployment.release.manifestSha256)
  const before = without.configuration.members.releases[0]!
  const after = plan.configuration.members.releases[0]!
  expect(after.blockIds.filter((id) => !before.blockIds.includes(id))).toEqual(
    [...multiplayerBlockIds].sort(),
  )
  expect(before.blockIds.filter((id) => !after.blockIds.includes(id))).toEqual([])
  expect(after.runtime.manifestSha256).toBe(plan.deployment.release.manifestSha256)
  expect(
    pythonReleaseOpensMultiplayer(
      plan.configuration.members.catalog,
      after.runtime,
      'python-turtle',
    ),
  ).toBe(true)
  expect(
    pythonReleaseOpensMultiplayer(
      without.configuration.members.catalog,
      before.runtime,
      'python-turtle',
    ),
  ).toBe(false)
  // O recurso do Turtle não abre o Pygame Zero: a distribuição não traz a execução protegida dele.
  expect(
    pythonReleaseOpensMultiplayer(
      plan.configuration.members.catalog,
      after.runtime,
      'python-pgzero',
    ),
  ).toBe(false)
  expect(await verifyPythonPromotionPlan(plan, plan.planSha256)).toEqual(plan)
})

test('Pygame Zero opens in the match only when the reviewed entry asks and the bytes carry it', async () => {
  const features = [
    'turtle-compound-shapes',
    PYTHON_MULTIPLAYER_TURTLE_FEATURE,
    PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  ] as const
  const f = await fixture('staging', features)
  const plan = await preparePythonPromotion({
    ...f.input,
    release: { ...f.input.release, multiplayer: true, multiplayerPgzero: true },
  })
  const runtime = plan.configuration.members.releases[0]!.runtime
  for (const engine of ['python-turtle', 'python-pgzero'] as const)
    expect(pythonReleaseOpensMultiplayer(plan.configuration.members.catalog, runtime, engine)).toBe(
      true,
    )
  // O pedido do motor não entra na identidade da release: o manifesto é o mesmo do Multiplayer.
  expect(plan.deployment.release.releaseId).toBe(f.input.release.releaseId)
  expect(plan.input.release).toMatchObject({
    releaseId: f.input.release.releaseId,
    multiplayer: true,
    multiplayerPgzero: true,
  })
  expect(await verifyPythonPromotionPlan(plan, plan.planSha256)).toEqual(plan)
  // Bytes com o Pygame Zero, entrada que não pediu: recusado.
  await expect(
    preparePythonPromotion({ ...f.input, release: { ...f.input.release, multiplayer: true } }),
  ).rejects.toThrow('a entrada revisada não pede (multiplayerPgzero)')
  // Entrada que pede, bytes sem a execução protegida dele: recusado.
  const turtleOnly = await fixture('staging', [
    'turtle-compound-shapes',
    PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  ])
  await expect(
    preparePythonPromotion({
      ...turtleOnly.input,
      release: { ...turtleOnly.input.release, multiplayer: true, multiplayerPgzero: true },
    }),
  ).rejects.toThrow(
    `A distribuição não contém o recurso Python do Multiplayer do Pygame Zero (${PYTHON_MULTIPLAYER_PGZERO_FEATURE}).`,
  )
  // O Pygame Zero nunca abre sem o Multiplayer; sem o Multiplayer o recurso não abre nada.
  await expect(
    preparePythonPromotion({
      ...f.input,
      release: { ...f.input.release, multiplayerPgzero: true },
    }),
  ).rejects.toThrow()
  const quiet = await preparePythonPromotion(f.input)
  expect(
    pythonReleaseOpensMultiplayer(
      quiet.configuration.members.catalog,
      quiet.configuration.members.releases[0]!.runtime,
      'python-pgzero',
    ),
  ).toBe(false)
})

test('pygame-ce opens in the match only over bytes that carry its protected Sprite', async () => {
  const f = await fixture('staging', [
    'turtle-compound-shapes',
    PYTHON_MULTIPLAYER_TURTLE_FEATURE,
    PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  ])
  // O pedido do pygame-ce é recusado sem a marca (nenhum byte pode trazê-la ainda).
  await expect(
    preparePythonPromotion({
      ...f.input,
      release: {
        ...f.input.release,
        multiplayer: true,
        multiplayerPgzero: true,
        multiplayerPygame: true,
      },
    }),
  ).rejects.toThrow(
    'A distribuição não contém o recurso Python do Multiplayer do pygame-ce (python-multiplayer-pygame-v1).',
  )
  // E nunca sem o Multiplayer.
  await expect(
    preparePythonPromotion({
      ...f.input,
      release: { ...f.input.release, multiplayerPygame: true },
    }),
  ).rejects.toThrow()
  // A release do Multiplayer com o Pygame Zero continua igual, e não abre o pygame-ce.
  const plan = await preparePythonPromotion({
    ...f.input,
    release: { ...f.input.release, multiplayer: true, multiplayerPgzero: true },
  })
  expect(
    pythonReleaseOpensMultiplayer(
      plan.configuration.members.catalog,
      plan.configuration.members.releases[0]!.runtime,
      'python-pygame',
    ),
  ).toBe(false)
})

test('Raylib 2D and Raylib 3D open in the match only over bytes that carry their own mark', async () => {
  const base = [
    'turtle-compound-shapes',
    PYTHON_MULTIPLAYER_TURTLE_FEATURE,
    PYTHON_MULTIPLAYER_PGZERO_FEATURE,
    PYTHON_MULTIPLAYER_PYGAME_FEATURE,
  ] as const
  const asked = { multiplayer: true, multiplayerPgzero: true, multiplayerPygame: true } as const
  const f = await fixture('staging', [...base])
  // Pedir o Raylib sobre bytes sem a execução protegida dele é recusado, uma extensão por vez.
  await expect(
    preparePythonPromotion({
      ...f.input,
      release: { ...f.input.release, ...asked, multiplayerRaylib2d: true },
    }),
  ).rejects.toThrow(
    'A distribuição não contém o recurso Python do Multiplayer do Raylib 2D (python-multiplayer-raylib2d-v1).',
  )
  await expect(
    preparePythonPromotion({
      ...f.input,
      release: { ...f.input.release, ...asked, multiplayerRaylib3d: true },
    }),
  ).rejects.toThrow(
    'A distribuição não contém o recurso Python do Multiplayer do Raylib 3D (python-multiplayer-raylib3d-v1).',
  )
  // Nunca sem o Multiplayer.
  await expect(
    preparePythonPromotion({
      ...f.input,
      release: { ...f.input.release, multiplayerRaylib2d: true },
    }),
  ).rejects.toThrow()
  // Bytes com o Raylib 2D sob uma entrada que não pede: o motor abriria sem a revisão.
  const raylib2d = await fixture('staging', [...base, PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE])
  await expect(
    preparePythonPromotion({ ...raylib2d.input, release: { ...raylib2d.input.release, ...asked } }),
  ).rejects.toThrow(
    'A distribuição abriria o Raylib 2D na partida, mas a entrada revisada não pede (multiplayerRaylib2d).',
  )
  // A marca de uma extensão não vale pela outra.
  await expect(
    preparePythonPromotion({
      ...raylib2d.input,
      release: {
        ...raylib2d.input.release,
        ...asked,
        multiplayerRaylib2d: true,
        multiplayerRaylib3d: true,
      },
    }),
  ).rejects.toThrow('(python-multiplayer-raylib3d-v1)')
  // Com as duas marcas nos bytes e os dois pedidos, a promoção segue.
  const both = await fixture('staging', [
    ...base,
    PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE,
    PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE,
  ])
  await expect(
    preparePythonPromotion({
      ...both.input,
      release: {
        ...both.input.release,
        ...asked,
        multiplayerRaylib2d: true,
        multiplayerRaylib3d: true,
      },
    }),
  ).resolves.toBeDefined()
})

test('Multiplayer is refused on bytes without the Python bridge and in the private compiler', async () => {
  const f = await fixture()
  await expect(
    preparePythonPromotion({ ...f.input, release: { ...f.input.release, multiplayer: true } }),
  ).rejects.toThrow(
    `A distribuição não contém o recurso Python do Multiplayer (${PYTHON_MULTIPLAYER_TURTLE_FEATURE}).`,
  )
  const compiler = await fixture('staging', [
    ...analysisFeatures,
    PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  ])
  await expect(
    preparePythonPromotion({
      ...compiler.input,
      purpose: 'source-analysis',
      release: {
        profileId: 'python-objective-compiler',
        releaseId: '2026-12-22-1',
        capabilities: ['execute'],
        multiplayer: true,
      },
    }),
  ).rejects.toThrow('O compilador privado não declara o Multiplayer.')
})

test.each([
  'pgzero/pgzero/__init__.py',
  'raylib/_szraylib/_camera3d.py',
  'raylib-renderer.mjs',
  'pgzero/freesansbold.ttf',
  'LICENSE-raylib.txt',
])('a product promotion refuses a manifest without %s even when the remaining hashes match', async (missing) => {
  const f = await fixture()
  const distribution = {
    ...f.distribution,
    files: f.distribution.files.filter(({ path }) => path !== missing),
  }
  await writeFile(join(f.directory, 'distribution.json'), JSON.stringify(distribution))
  await expect(
    preparePythonPromotion({
      ...f.input,
      distribution: {
        directory: f.directory,
        sha256: await sha256Hex(canonicalJson(distribution)),
      },
    }),
  ).rejects.toThrow(`Artefato de produto obrigatório ausente: ${missing}.`)
})

for (const missing of ['pygame/_szpygame/__init__.py', 'pygame/pinta.py', PYGAME_CE_WHEEL.file])
  test(`promotion rejects a distribution that omits the Pygame-ce file ${missing}`, async () => {
    const f = await fixture()
    const distribution = {
      ...f.distribution,
      files: f.distribution.files.filter(({ path }) => path !== missing),
    }
    await writeFile(join(f.directory, 'distribution.json'), JSON.stringify(distribution))
    f.input.distribution.sha256 = await sha256Hex(canonicalJson(distribution))
    await expect(preparePythonPromotion(f.input)).rejects.toThrow(
      `Artefato Pygame-ce obrigatório ausente: ${missing}`,
    )
  })

test('promotion rejects a Pygame-ce wheel other than the one the Studio pinned', async () => {
  const f = await fixture()
  // Same name, bytes the distribution manifest vouches for, but not PYGAME_CE_WHEEL's sha.
  setPinnedPygameWheelForTests(null)
  try {
    await expect(preparePythonPromotion(f.input)).rejects.toThrow(
      `A wheel Pygame-ce do artefato não é a fixada no Estúdio (${PYGAME_CE_WHEEL.file}, sha256 ${PYGAME_CE_WHEEL.sha256})`,
    )
  } finally {
    setPinnedPygameWheelForTests(fixturePygameWheel())
  }
})

test('promotion selects APIs from an explicit current-format implementation feature array', async () => {
  for (const features of [[], ['turtle-compound-shapes']] as const) {
    const f = await fixture('staging', features)
    const plan = await preparePythonPromotion(f.input)
    const blockIds = plan.configuration.members.releases[0]!.blockIds
    for (const id of ['sz_py_turtle_new_shape', 'sz_py_turtle_shape_addcomponent'])
      expect(blockIds.includes(id)).toBe(
        features.some((feature) => feature === 'turtle-compound-shapes'),
      )
    expect(plan.deployment.distribution.features).toEqual([...features])
    expect(plan.deployment.release.manifest.python?.features).toEqual([...features])
    expect(await verifyPythonPromotionPlan(plan, plan.planSha256)).toEqual(plan)
  }
})

test('the Pinta regions feature approves exactly the 27 scene blocks and keeps every approved block', async () => {
  // The implementation features of the active staging release (2026-11-22-areas-1).
  const active: StudioPythonRuntimeFeature[] = [
    'turtle-compound-shapes',
    'project-missions-v1',
    'pinta-map-world-v1',
    'pinta-scene-physics-v1',
    'molda-scene-assets-v1',
    'python-background-focus-v1',
    'molda-scene-regions-v1',
  ]
  const policy = async (features: readonly StudioPythonRuntimeFeature[]) =>
    (await preparePythonPromotion((await fixture('staging', features)).input)).configuration.members
      .releases[0]!
  const before = await policy(active)
  const after = await policy([...active, PYTHON_PINTA_REGIONS_FEATURE])
  const scenes = ['sz_py_pygame_', 'sz_py_pgzero_', 'sz_py_rl2d_']
    .flatMap((prefix) =>
      [
        'load',
        'draw',
        'start',
        'objects',
        'property',
        'open_door',
        'blocked',
        'landing',
        'dispose',
      ].map((key) => `${prefix}pinta_scene_${key}`),
    )
    .sort()
  expect(after.blockIds.filter((id) => !before.blockIds.includes(id))).toEqual(scenes)
  expect(before.blockIds.filter((id) => !after.blockIds.includes(id))).toEqual([])
  expect(before.blockIds.some((id) => id.includes('pinta_scene_'))).toBe(false)
  expect(after.categoryIds.filter((id) => !before.categoryIds.includes(id))).toEqual([
    'Cenários do Pinta',
  ])
  // The sixteen earlier Pinta blocks of Pygame-ce stay approved, with or without the regions.
  const pygamePinta = [
    'animation',
    'body_blocked',
    'body_landing',
    'draw',
    'font',
    'fps',
    'frame',
    'image',
    'layer',
    'layer_tiles',
    'map',
    'objects',
    'platforms',
    'solids',
    'sprite',
    'tiles',
  ].map((key) => `sz_py_pygame_pinta_${key}`)
  for (const approved of [before.blockIds, after.blockIds])
    expect(
      approved
        .filter((id) => id.startsWith('sz_py_pygame_pinta_') && !id.includes('pinta_scene_'))
        .sort(),
    ).toEqual(pygamePinta)
})

test('repeating the current deployment preserves its exact approved policy and plan identity', async () => {
  const f = await fixture()
  const previous = await preparePythonPromotion(f.input)
  const policy = previous.configuration.members.releases[0]!
  // One block per Turtle concept since the 2026-10 palette review (aliases and spellings share it),
  // plus "repetir a cada" (the Turtle game loop, project areas of 2026-11-22).
  expect(
    policy.blockIds.filter(
      (id) => id.startsWith('sz_py_turtle_') && id !== 'sz_py_turtle_pinta_shape',
    ),
  ).toHaveLength(85)
  expect(policy.blockIds.filter((id) => id === 'sz_py_turtle_pinta_shape')).toHaveLength(1)
  const baseline = structuredClone(previous.configuration)
  const next = await preparePythonPromotion({ ...f.input, baseline })
  expect(next.configuration.members.releases).toEqual(baseline.members.releases)
  expect(next.configuration.worker.deployments).toEqual(baseline.worker.deployments)
  expect(next.deployment).toEqual(previous.deployment)
  expect(await verifyPythonPromotionPlan(next, next.planSha256)).toEqual(next)
})

test.each([
  'worker',
  'members',
] as const)('a new release reconciles an interrupted retirement in %s without rewriting its baseline', async (authority) => {
  const f = await fixture()
  const previous = await preparePythonPromotion(f.input)
  const baseline = structuredClone(previous.configuration)
  if (authority === 'worker') baseline.worker.deployments[0]!.status = 'retired'
  else baseline.members.releases[0]!.status = 'retired'
  const observed = canonicalJson(baseline)
  const next = await preparePythonPromotion({
    ...f.input,
    baseline,
    release: { ...f.input.release, releaseId: 'recovered-1' },
  })
  expect(next.configuration.worker.deployments.map(({ status }) => status)).toEqual([
    'retired',
    'active',
  ])
  expect(next.configuration.members.releases.map(({ status }) => status)).toEqual([
    'retired',
    'active',
  ])
  expect(canonicalJson(baseline)).toBe(observed)
  expect(canonicalJson(next.input.baseline)).toBe(observed)
  expect(next.configuration.members.catalog.releases[0]).toEqual(previous.deployment.release)
  expect(await verifyPythonPromotionPlan(next, next.planSha256)).toEqual(next)

  // Repeating the old identity cannot be used as a reactivation mechanism.
  await expect(preparePythonPromotion({ ...f.input, baseline })).rejects.toThrow(
    'Os estados anteriores da release divergem.',
  )
  await expect(
    preparePythonPromotion({
      ...f.input,
      baseline,
      release: { ...f.input.release, profileId: 'unrelated', releaseId: 'new-1' },
    }),
  ).rejects.toThrow('Os estados anteriores da release divergem.')
})

test.each([
  'worker',
  'members',
] as const)('interrupted retirement recovery never reconciles a revoked release in %s', async (authority) => {
  const f = await fixture()
  const previous = await preparePythonPromotion(f.input)
  const baseline = structuredClone(previous.configuration)
  if (authority === 'worker') baseline.worker.deployments[0]!.status = 'revoked'
  else baseline.members.releases[0]!.status = 'revoked'
  await expect(
    preparePythonPromotion({
      ...f.input,
      baseline,
      release: { ...f.input.release, releaseId: 'new-1' },
    }),
  ).rejects.toThrow('Os estados anteriores da release divergem.')
})

test('recovery still rejects a divergent final state when the requested release is retired', async () => {
  const f = await fixture()
  const first = await preparePythonPromotion(f.input)
  const secondInput = {
    ...f.input,
    baseline: first.configuration,
    release: { ...f.input.release, releaseId: 'second-1' },
  }
  const second = await preparePythonPromotion(secondInput)
  const baseline = structuredClone(second.configuration)
  baseline.worker.deployments[0]!.status = 'active'
  baseline.worker.deployments[1]!.status = 'retired'
  baseline.members.releases[1]!.status = 'retired'
  await expect(preparePythonPromotion({ ...secondInput, baseline })).rejects.toThrow(
    'Os estados anteriores da release divergem.',
  )
})

test.each([
  'staging',
  'production',
] as const)('a new active release retires only superseded releases of its Python profile in %s', async (environment) => {
  const f = await fixture(environment)
  const first = await preparePythonPromotion(f.input)
  const other = await preparePythonPromotion({
    ...f.input,
    baseline: first.configuration,
    release: { ...f.input.release, profileId: 'another-python', releaseId: 'another-1' },
  })
  const untouched = canonicalJson(other.configuration)
  const next = await preparePythonPromotion({
    ...f.input,
    baseline: other.configuration,
    release: { ...f.input.release, releaseId: 'next-1' },
  })
  expect(next.configuration.members.releases.map(({ status }) => status)).toEqual([
    'retired',
    'active',
    'active',
  ])
  expect(next.configuration.worker.deployments.map(({ status }) => status)).toEqual([
    'retired',
    'active',
    'active',
  ])
  expect(next.configuration.members.catalog.releases).toContainEqual(first.deployment.release)
  expect(next.configuration.hosts).toHaveLength(3)
  expect(canonicalJson(other.configuration)).toBe(untouched)
  const options = await prepareStudioAuthoringOptions({
    legacyJavaScript: true,
    catalog: next.configuration.members,
  })
  for (const kind of ['classic', 'pro'] as const) {
    const choices = studioAuthoringChoices(options, kind)
    expect(choices[0]?.key).toBe('javascript')
    const targetProfile = choices.filter(
      (choice) => choice.policy?.runtime.profileId === f.input.release.profileId,
    )
    expect(targetProfile.map(({ key }) => key)).toEqual([next.deployment.release.manifestSha256])
  }
  const old = await preparePythonPromotion({ ...f.input, baseline: next.configuration })
  expect(old.configuration).toEqual(next.configuration)
  expect(await verifyPythonPromotionPlan(next, next.planSha256)).toEqual(next)
})

test('the pinned staging baseline promotes to the reviewed Multiplayer release, keeping history', async () => {
  const root = resolve(import.meta.dir, '../../..')
  const baseline = JSON.parse(
    await readFile(join(root, 'scripts/release/objectives-python-baselines/staging.json'), 'utf8'),
  )
  const entry = JSON.parse(
    await readFile(join(root, 'scripts/release/objectives-python-releases.json'), 'utf8'),
  ).staging
  const previous = baseline.worker.deployments.find(
    (item: { status: string; deployment: { release: { profileId: string } } }) =>
      item.status === 'active' && item.deployment.release.profileId === 'python-browser',
  )
  // A nova distribuição acrescenta as duas pontes do Raylib às já publicadas.
  // O pedido vem da entrada revisada, independentemente das marcas dos bytes.
  const features = new Set<StudioPythonRuntimeFeature>(previous.deployment.distribution.features)
  features.add(PYTHON_MULTIPLAYER_RAYLIB2D_FEATURE)
  features.add(PYTHON_MULTIPLAYER_RAYLIB3D_FEATURE)
  const f = await fixture('staging', [...features])
  const { beforePolicySha256, schoolOrigin, ...requested } = entry
  expect(schoolOrigin).toBe('https://escola-staging.up.railway.app')
  const descriptor = JSON.parse(
    await readFile(join(root, 'scripts/release/objectives-python-staging.json'), 'utf8'),
  )
  expect(beforePolicySha256).toBe(descriptor.beforePolicySha256)
  // Como o preparador: a origem da Escola entra uma vez só (a baseline já pode trazê-la).
  const parentOrigins = [...new Set([...baseline.worker.parentOrigins, schoolOrigin])]
  const plan = await preparePythonPromotion({
    ...f.input,
    target: {
      ...f.input.target,
      runtimeOrigin: baseline.previewOrigin,
      parentOrigins,
    },
    release: {
      profileId: 'python-browser',
      ...requested,
      capabilities: previous.deployment.release.manifest.capabilities,
    },
    baseline,
  })
  const { worker, members, hosts } = plan.configuration
  expect(worker.parentOrigins).toEqual(parentOrigins)
  expect(worker.parentOrigins).toContain(schoolOrigin)
  expect(worker.deployments).toHaveLength(baseline.worker.deployments.length + 1)
  expect(worker.deployments.filter(({ status }) => status === 'active')).toEqual([
    { status: 'active', deployment: plan.deployment },
  ])
  // Só a ativa anterior se aposenta; o resto do histórico fica com os mesmos bytes.
  for (const [index, original] of baseline.worker.deployments.entries())
    expect(worker.deployments[index]).toEqual(
      original === previous ? { ...original, status: 'retired' } : original,
    )
  expect(plan.deployment.release.releaseId).toBe(entry.releaseId)
  expect(plan.deployment.release.manifest.extensions).toContainEqual({
    id: 'multiplayer',
    versions: [MULTIPLAYER_AUTHORING_VERSION],
  })
  expect(members.catalog.releases).toHaveLength(baseline.members.catalog.releases.length + 1)
  expect(hosts.slice(0, baseline.hosts.length)).toEqual(baseline.hosts)
  expect(hosts.at(-1)?.origin).toBe(baseline.previewOrigin)
  expect(plan.configuration.frameOrigins).toEqual(baseline.frameOrigins)
})

test('production reuses immutable release bytes with its own origins and catalog', async () => {
  const f = await fixture()
  const staging = await preparePythonPromotion(f.input)
  const production = await preparePythonPromotion({
    ...f.input,
    environment: 'production',
    target: {
      ...f.input.target,
      bucketName: 'sistemazero-studio-artifacts',
      runtimeOrigin: 'https://python.production.example',
      parentOrigins: ['https://admin.production.example'],
    },
  })
  expect(production.deployment).toEqual(staging.deployment)
  expect(production.prefix).toBe(staging.prefix)
  expect(production.markerSha256).toBe(staging.markerSha256)
  expect(production.planSha256).not.toBe(staging.planSha256)
  expect(production.workerCatalog.sha256).not.toBe(staging.workerCatalog.sha256)
  expect(production.configuration.worker.parentOrigins).toEqual([
    'https://admin.production.example',
  ])
  expect(production.configuration.hosts[0]?.origin).toBe('https://python.production.example')
  expect(production.configuration.frameOrigins.admin).toEqual(['https://python.production.example'])
  expect(JSON.stringify(production.configuration)).not.toContain('staging.example')
  expect(production.defaults).toEqual(staging.defaults)
  expect(await verifyPythonPromotionPlan(production, production.planSha256)).toEqual(production)
  expect(await verifyPythonPromotionPlan(staging, staging.planSha256)).toEqual(staging)
})

test.each([
  'staging',
  'production',
] as const)('existing JS and current-format Python statuses and origins survive merge in %s', async (environment) => {
  const f = await fixture(environment)
  const first = await preparePythonPromotion(f.input)
  first.configuration.worker.deployments[0]!.status = 'retired'
  first.configuration.members.releases[0]!.status = 'retired'
  const javascript = await createStudioRuntimeRelease({
    ...first.deployment.release.manifest,
    profileId: 'javascript-browser',
    releaseId: 'legacy-1',
    programmingLanguage: 'javascript',
    python: undefined,
    extensions: [],
  })
  first.configuration.members.catalog.profiles.unshift({
    id: javascript.profileId,
    languages: ['javascript'],
    kinds: ['classic', 'pro'],
    modes: ['blocks', 'bridge', 'code'],
    levels: ['existing'],
    releases: [{ id: javascript.releaseId, manifestSha256: javascript.manifestSha256 }],
  })
  first.configuration.members.catalog.releases.unshift(StudioRuntimeReleaseSchema.parse(javascript))
  first.configuration.members.releases.unshift({
    runtime: {
      profileId: javascript.profileId,
      releaseId: javascript.releaseId,
      manifestSha256: javascript.manifestSha256,
    },
    status: 'active',
    proTemplateIds: ['vanilla-js'],
    blockIds: ['old-js-block'],
    categoryIds: ['old-js-category'],
  })
  const next = await preparePythonPromotion({
    ...f.input,
    baseline: {
      ...first.configuration,
      frameOrigins: {
        ...first.configuration.frameOrigins,
        admin: ['https://previous-runtime.example'],
      },
    },
  })
  expect(next.configuration.members.catalog.releases).toEqual(
    first.configuration.members.catalog.releases,
  )
  expect(next.configuration.members.releases).toEqual(first.configuration.members.releases)
  expect(next.configuration.worker.deployments[0]?.status).toBe('retired')
  expect(next.configuration.frameOrigins.admin).toEqual([
    'https://previous-runtime.example',
    f.input.target.runtimeOrigin,
  ])
})

test.each([
  'staging',
  'production',
] as const)('permanent identity, HTTPS origins and immutable collision are enforced in %s', async (environment) => {
  const f = await fixture(environment)
  for (const invalid of [
    { ...f.input, target: { ...f.input.target, runtimeOrigin: 'http://127.0.0.1:5297' } },
    { ...f.input, target: { ...f.input.target, runtimeOrigin: f.input.target.parentOrigins[0] } },
    {
      ...f.input,
      baseline: { ...f.input.baseline, previewOrigin: 'https://previous-runtime.example' },
    },
    { ...f.input, release: { ...f.input.release, profileId: 'python-probe' } },
    { ...f.input, release: { ...f.input.release, capabilities: ['edit', 'execute', 'terminal'] } },
  ])
    await expect(preparePythonPromotion(invalid)).rejects.toThrow()
  const first = await preparePythonPromotion(f.input)
  await expect(
    preparePythonPromotion({
      ...f.input,
      baseline: first.configuration,
      release: { ...f.input.release, capabilities: ['edit', 'execute', 'export-source'] },
    }),
  ).rejects.toThrow('identidade')
})

test('environment and bucket crossings fail before the upload connector', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  let connections = 0
  const connect = async () => {
    connections++
    throw new Error('must never connect')
  }
  for (const invalid of [
    { ...f.input, environment: 'production' },
    { ...f.input, target: { ...f.input.target, bucketName: 'sistemazero-studio-artifacts' } },
    { ...f.input, environment: 'preview' },
    { ...f.input, target: { ...f.input.target, bucketName: 'another-bucket' } },
  ]) {
    await expect(preparePythonPromotion(invalid)).rejects.toThrow()
    await expect(
      uploadPythonPromotion({ ...plan, input: invalid }, plan.planSha256, connect),
    ).rejects.toThrow()
  }
  expect(connections).toBe(0)
})

test.each([
  'staging',
  'production',
] as const)('adding a release preserves revoked releases, parents and state consistency in %s', async (environment) => {
  const f = await fixture(environment)
  const first = await preparePythonPromotion(f.input)
  first.configuration.worker.deployments[0]!.status = 'revoked'
  first.configuration.members.releases[0]!.status = 'revoked'
  first.configuration.worker.parentOrigins.push('https://previous-app.example')
  const input = {
    ...f.input,
    baseline: first.configuration,
    release: { ...f.input.release, releaseId: '2026-10-20-1' },
  }
  const next = await preparePythonPromotion(input)
  expect(next.configuration.worker.deployments.map(({ status }) => status)).toEqual([
    'revoked',
    'active',
  ])
  expect(next.configuration.members.releases.map(({ status }) => status)).toEqual([
    'revoked',
    'active',
  ])
  expect(next.configuration.worker.parentOrigins).toContain('https://previous-app.example')
  expect(next.configuration.members.catalog.profiles[0]?.releases).toHaveLength(2)
  expect(next.configuration.hosts).toHaveLength(2)
  first.configuration.members.releases[0]!.status = 'active'
  await expect(preparePythonPromotion(input)).rejects.toThrow('estados')
})

test.each([
  'staging',
  'production',
] as const)('CLI prepare creates an immutable pinned plan in %s', async (environment) => {
  const f = await fixture(environment)
  const inputPath = join(f.directory, 'promotion-input.json')
  const outputPath = join(f.directory, 'promotion-plan.json')
  await writeFile(
    inputPath,
    JSON.stringify({ ...f.input, distribution: { ...f.input.distribution, directory: '.' } }),
  )
  const args = ['prepare', '--input', inputPath, '--out', outputPath]
  const receipt = await runPythonPromotionCommand(args)
  expect(await runPythonPromotionCommand(args)).toEqual(receipt)
  const plan = JSON.parse(await readFile(outputPath, 'utf8'))
  expect(receipt.planSha256).toBe(plan.planSha256)
  await writeFile(outputPath, '{"previous":"must survive"}')
  await expect(runPythonPromotionCommand(args)).rejects.toThrow('outro plano')
  expect(await readFile(outputPath, 'utf8')).toBe('{"previous":"must survive"}')
  await expect(
    runPythonPromotionCommand(['prepare', '--input', inputPath, '--input', inputPath]),
  ).rejects.toThrow('repetidos')
  await expect(runPythonPromotionCommand(['upload', '--plan', outputPath])).rejects.toThrow(
    'Use prepare',
  )
})

test('proxy setup failure removes only its temporary configuration and never touches storage', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  let configPath = ''
  await expect(
    uploadPythonPromotion(plan, plan.planSha256, async (path) => {
      configPath = path
      throw new Error('controlled connection failure')
    }),
  ).rejects.toThrow('connection failure')
  expect(configPath).not.toBe('')
  await expect(readFile(configPath)).rejects.toThrow()
  expect(f.storage.objects.size).toBe(0)
})

test.each([
  { name: 'upload error', uploadFails: true, disposeFails: false, primary: new Error('upload') },
  { name: 'undefined rejection', uploadFails: true, disposeFails: false, primary: undefined },
  { name: 'disposal error', uploadFails: false, disposeFails: true, primary: undefined },
  { name: 'both errors', uploadFails: true, disposeFails: true, primary: new Error('upload') },
  {
    name: 'undefined primary and disposal error',
    uploadFails: true,
    disposeFails: true,
    primary: undefined,
  },
])('upload preserves failure identities and cleans its config: $name', async (scenario) => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  const cleanup = new Error('dispose')
  let disposed = 0
  let configPath = ''
  let rejected = false
  let failure: unknown
  try {
    await uploadPythonPromotion(plan, plan.planSha256, async (path) => {
      configPath = path
      return {
        env: {
          PYTHON_RUNTIME: {
            ...f.storage.bucket,
            async put(...args: Parameters<typeof f.storage.bucket.put>) {
              if (scenario.uploadFails) throw scenario.primary
              return f.storage.bucket.put(...args)
            },
          },
        },
        async dispose() {
          disposed++
          if (scenario.disposeFails) throw cleanup
        },
      }
    })
  } catch (error) {
    rejected = true
    failure = error
  }
  expect(rejected).toBe(true)
  expect(disposed).toBe(1)
  expect(configPath).not.toBe('')
  await expect(readFile(configPath)).rejects.toThrow()
  if (scenario.uploadFails && scenario.disposeFails) {
    expect(failure).toBeInstanceOf(AggregateError)
    if (!(failure instanceof AggregateError)) throw new Error('Expected aggregate failure')
    expect(failure.errors).toHaveLength(2)
    expect(failure.errors[0]).toBe(scenario.primary)
    expect(failure.errors[1]).toBe(cleanup)
    expect(failure.cause).toBe(scenario.primary)
  } else {
    expect(failure).toBe(scenario.uploadFails ? scenario.primary : cleanup)
  }
  expect(f.storage.objects.has(`${plan.prefix}complete.json`)).toBe(!scenario.uploadFails)
  expect(f.storage.objects.has(plan.workerCatalog.key)).toBe(!scenario.uploadFails)
})

test.each([
  'connect',
  'upload',
  'dispose',
  'success',
])('directory removal failure preserves every failure after %s', async (mode) => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  const child = Bun.spawn(
    [process.execPath, join(import.meta.dir, 'fixtures/python-promotion-cleanup.ts'), mode],
    { stdin: new TextEncoder().encode(JSON.stringify(plan)), stdout: 'pipe', stderr: 'pipe' },
  )
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exit, stderr }).toEqual({ exit: 0, stderr: '' })
  expect(JSON.parse(stdout)).toEqual({
    mode,
    removalAttempts: 1,
    disposals: mode === 'connect' ? 0 : 1,
    failures: mode === 'upload' ? 3 : mode === 'success' ? 1 : 2,
  })
})

test('manifest mismatch, path escape, gzip mismatch and bytes drift fail offline', async () => {
  const f = await fixture()
  await expect(
    preparePythonPromotion({
      ...f.input,
      distribution: { ...f.input.distribution, sha256: '0'.repeat(64) },
    }),
  ).rejects.toThrow('SHA')
  const escaped = structuredClone(f.distribution)
  escaped.files[0]!.path = '../outside.py'
  await writeFile(join(f.directory, 'distribution.json'), JSON.stringify(escaped))
  await expect(preparePythonPromotion(f.input)).rejects.toThrow()
  await writeFile(join(f.directory, 'distribution.json'), JSON.stringify(f.distribution))
  const plan = await preparePythonPromotion(f.input)
  await writeFile(join(f.directory, 'frame.mjs'), 'changed')
  await expect(verifyPythonPromotionPlan(plan, plan.planSha256)).rejects.toThrow('Integridade')
  const bad = new TextEncoder().encode('not gzip')
  const representation = f.distribution.httpRepresentations![0]!
  const artifact = f.distribution.files.find((file) => file.path === representation.artifactPath)!
  artifact.sha256 = await sha256(bad)
  artifact.path = `_http/gzip/${artifact.sha256}.gz`
  artifact.bytes = bad.byteLength
  representation.artifactPath = artifact.path
  await writeFile(join(f.directory, 'frame.mjs'), f.storage.contents.get('frame.mjs')!)
  await writeFile(join(f.directory, artifact.path), bad)
  await writeFile(join(f.directory, 'distribution.json'), JSON.stringify(f.distribution))
  await expect(
    preparePythonPromotion({
      ...f.input,
      distribution: {
        ...f.input.distribution,
        sha256: await sha256Hex(canonicalJson(f.distribution)),
      },
    }),
  ).rejects.toThrow('gzip')
})

test('directory symlinks/junctions are rejected even when their bytes are valid', async () => {
  const f = await fixture()
  const alias = `${f.directory}-alias`
  directories.push(alias)
  await symlink(f.directory, alias, process.platform === 'win32' ? 'junction' : 'dir')
  await expect(
    preparePythonPromotion({
      ...f.input,
      distribution: { ...f.input.distribution, directory: alias },
    }),
  ).rejects.toThrow('simbólico')
})

test('valid gzip with matching artifact hashes must still reproduce every logical byte and its length', async () => {
  for (const variant of ['different-byte', 'shorter', 'larger']) {
    const f = await fixture()
    const representation = f.distribution.httpRepresentations![0]!
    const logical = f.storage.contents.get(representation.path)!
    const changed =
      variant === 'shorter'
        ? logical.slice(0, -1)
        : new Uint8Array(logical.byteLength + (variant === 'larger' ? 1 : 0))
    if (variant !== 'shorter') changed.set(logical)
    if (variant === 'different-byte') changed[0] ^= 1
    const compressed = new Uint8Array(gzipSync(changed))
    const artifact = f.distribution.files.find((file) => file.path === representation.artifactPath)!
    artifact.sha256 = await sha256(compressed)
    artifact.path = `_http/gzip/${artifact.sha256}.gz`
    artifact.bytes = compressed.byteLength
    representation.artifactPath = artifact.path
    await writeFile(join(f.directory, artifact.path), compressed)
    await writeFile(join(f.directory, 'distribution.json'), JSON.stringify(f.distribution))
    await expect(
      preparePythonPromotion({
        ...f.input,
        distribution: {
          ...f.input.distribution,
          sha256: await sha256Hex(canonicalJson(f.distribution)),
        },
      }),
    ).rejects.toThrow('Representação gzip inválida')
  }
})

test.each([
  'staging',
  'production',
] as const)('upload uses conditional storage, marker then catalog, idempotence and disposal in %s', async (environment) => {
  const f = await fixture(environment)
  const plan = await preparePythonPromotion(f.input)
  let disposed = 0
  const connect = async (configPath: string) => {
    const config = JSON.parse(await readFile(configPath, 'utf8'))
    expect(config.name).toBe(`sistemazero-python-runtime-promotion-${environment}`)
    expect(config.account_id).toBe(f.input.target.accountId)
    expect(config.r2_buckets).toEqual([
      { binding: 'PYTHON_RUNTIME', bucket_name: f.input.target.bucketName, remote: true },
    ])
    expect(config.vars).toBeUndefined()
    return {
      env: { PYTHON_RUNTIME: f.storage.bucket },
      dispose: async () => {
        disposed++
      },
    }
  }
  const receipt = await uploadPythonPromotion(plan, plan.planSha256, connect)
  const prefix = `runtimes/${plan.deployment.release.manifestSha256}/`
  expect([...f.storage.objects.keys()].slice(-2)).toEqual([
    `${prefix}complete.json`,
    plan.workerCatalog.key,
  ])
  expect(f.storage.objects.size).toBe(f.distribution.files.length + 2)
  expect(receipt.workerCatalog).toEqual(plan.workerCatalog)
  expect(receipt.environment).toBe(environment)
  expect(receipt.bucketName).toBe(f.input.target.bucketName)
  expect(receipt.distributionSha256).toBe(f.input.distribution.sha256)
  expect(JSON.stringify(receipt)).not.toContain(f.input.target.accountId)
  const count = f.storage.counts().puts
  expect(await uploadPythonPromotion(plan, plan.planSha256, connect)).toEqual(receipt)
  expect(f.storage.counts().puts).toBe(count)
  const first = f.storage.objects.get(`${prefix}files/frame.html`)!
  first.hash = new ArrayBuffer(32)
  await expect(uploadPythonPromotion(plan, plan.planSha256, connect)).rejects.toThrow('diferente')
  expect(disposed).toBe(3)
})

test('tampered plans and drift never connect; upload failure cannot create a completion marker', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  let connections = 0
  let disposed = 0
  const connect = async () => {
    connections++
    return {
      env: {
        PYTHON_RUNTIME: {
          ...f.storage.bucket,
          put: async () => {
            throw new Error('controlled storage failure')
          },
        },
      },
      dispose: async () => {
        disposed++
      },
    }
  }
  await expect(
    uploadPythonPromotion({ ...plan, prefix: 'other/' }, plan.planSha256, connect),
  ).rejects.toThrow('plano')
  await expect(uploadPythonPromotion(plan, '0'.repeat(64), connect)).rejects.toThrow('plano')
  expect(connections).toBe(0)
  await expect(
    uploadPythonPromotion(
      { ...plan, workerCatalog: { ...plan.workerCatalog, key: 'other.json' } },
      plan.planSha256,
      connect,
    ),
  ).rejects.toThrow('plano')
  expect(connections).toBe(0)
  await expect(uploadPythonPromotion(plan, plan.planSha256, connect)).rejects.toThrow(
    'storage failure',
  )
  expect(disposed).toBe(1)
  expect(f.storage.objects.size).toBe(0)
  await writeFile(join(f.directory, 'worker.mjs'), 'changed')
  await expect(uploadPythonPromotion(plan, plan.planSha256, connect)).rejects.toThrow('Integridade')
  expect(connections).toBe(1)
})

test('a catalog upload failure preserves complete runtime objects and retry publishes only the catalog', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  let failCatalog = true,
    disposed = 0
  const connect = async () => ({
    env: {
      PYTHON_RUNTIME: {
        ...f.storage.bucket,
        async put(...args: Parameters<typeof f.storage.bucket.put>) {
          if (failCatalog && args[0] === plan.workerCatalog.key)
            throw new Error('catalog unavailable')
          return f.storage.bucket.put(...args)
        },
      },
    },
    async dispose() {
      disposed++
    },
  })
  await expect(uploadPythonPromotion(plan, plan.planSha256, connect)).rejects.toThrow(
    'catalog unavailable',
  )
  expect(f.storage.objects.has(`${plan.prefix}complete.json`)).toBe(true)
  expect(f.storage.objects.has(plan.workerCatalog.key)).toBe(false)
  const puts = f.storage.counts().puts
  failCatalog = false
  await uploadPythonPromotion(plan, plan.planSha256, connect)
  expect(f.storage.counts().puts).toBe(puts + 1)
  expect(f.storage.objects.has(plan.workerCatalog.key)).toBe(true)
  expect(disposed).toBe(2)
})

test('an expired artifact is restored only by reading the published bytes, reproducing the same plan', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  let connections = 0
  const connect = async (configPath: string) => {
    connections++
    const config = JSON.parse(await readFile(configPath, 'utf8'))
    expect(config.r2_buckets).toEqual([
      { binding: 'PYTHON_RUNTIME', bucket_name: f.input.target.bucketName, remote: true },
    ])
    return { env: { PYTHON_RUNTIME: f.storage.bucket }, dispose: async () => {} }
  }
  await uploadPythonPromotion(plan, plan.planSha256, connect)
  const puts = f.storage.counts().puts
  const pinned = {
    environment: 'staging' as const,
    target: {
      accountId: f.input.target.accountId,
      bucketName: 'sistemazero-studio-artifacts-staging' as const,
    },
    workerCatalogSha256: plan.workerCatalog.sha256,
    runtimeManifestSha256: plan.deployment.release.manifestSha256,
    distributionSha256: f.input.distribution.sha256,
    markerSha256: plan.markerSha256,
    directory: f.directory,
  }
  // The artifact is gone: the same path is rebuilt from the bucket alone.
  await rm(f.directory, { recursive: true, force: true })
  const receipt = await restorePublishedPythonDistribution(pinned, connect)
  expect(f.storage.counts().puts).toBe(puts)
  expect(receipt).toMatchObject({
    environment: 'staging',
    bucketName: 'sistemazero-studio-artifacts-staging',
    releaseManifestSha256: plan.deployment.release.manifestSha256,
    distributionSha256: f.input.distribution.sha256,
    markerSha256: plan.markerSha256,
    files: f.distribution.files.length,
  })
  // The publisher's own reproduction accepts the restored bytes with the identical plan hash,
  // and publishing them again writes nothing new.
  expect((await verifyPythonPromotionPlan(plan, plan.planSha256)).planSha256).toBe(plan.planSha256)
  await uploadPythonPromotion(plan, plan.planSha256, connect)
  expect(f.storage.counts().puts).toBe(puts)
  expect(connections).toBe(3)
})

test('restoring the published SDK refuses any byte, marker, catalog or destination divergence', async () => {
  const f = await fixture()
  const plan = await preparePythonPromotion(f.input)
  let connections = 0
  const connect = async () => {
    connections++
    return { env: { PYTHON_RUNTIME: f.storage.bucket }, dispose: async () => {} }
  }
  await uploadPythonPromotion(plan, plan.planSha256, connect)
  const puts = f.storage.counts().puts
  const fresh = async () => {
    const root = await mkdtemp(join(tmpdir(), 'sz-python-promotion-'))
    directories.push(root)
    return join(root, 'python', f.input.distribution.sha256)
  }
  const pinned = {
    environment: 'staging' as const,
    target: {
      accountId: f.input.target.accountId,
      bucketName: 'sistemazero-studio-artifacts-staging' as const,
    },
    workerCatalogSha256: plan.workerCatalog.sha256,
    runtimeManifestSha256: plan.deployment.release.manifestSha256,
    distributionSha256: f.input.distribution.sha256,
    markerSha256: plan.markerSha256,
  }
  // Destination and bucket checks happen before any connection.
  await expect(
    restorePublishedPythonDistribution({ ...pinned, directory: f.directory }, connect),
  ).rejects.toThrow('já existe')
  await expect(
    restorePublishedPythonDistribution(
      {
        ...pinned,
        target: { ...pinned.target, bucketName: 'sistemazero-studio-artifacts' },
        directory: await fresh(),
      },
      connect,
    ),
  ).rejects.toThrow('bucket')
  expect(connections).toBe(1)
  for (const [field, message] of [
    ['workerCatalogSha256', 'Catálogo Python indisponível'],
    ['runtimeManifestSha256', 'release fixada'],
    ['distributionSha256', 'distribuição fixada'],
    ['markerSha256', 'distribuição fixada'],
  ] as const)
    await expect(
      restorePublishedPythonDistribution(
        { ...pinned, [field]: 'e'.repeat(64), directory: await fresh() },
        connect,
      ),
    ).rejects.toThrow(message)
  // A changed byte under the same metadata checksum is caught by hashing what arrives.
  const frame = f.storage.objects.get(`${plan.prefix}files/frame.html`)!
  frame.bytes[0] = frame.bytes[0]! ^ 1
  await expect(
    restorePublishedPythonDistribution({ ...pinned, directory: await fresh() }, connect),
  ).rejects.toThrow()
  frame.bytes[0] = frame.bytes[0]! ^ 1
  // Without the completion marker the original upload never finished: nothing is restored.
  const marker = f.storage.objects.get(`${plan.prefix}complete.json`)!
  f.storage.objects.delete(`${plan.prefix}complete.json`)
  await expect(
    restorePublishedPythonDistribution({ ...pinned, directory: await fresh() }, connect),
  ).rejects.toThrow('ausente')
  f.storage.objects.set(`${plan.prefix}complete.json`, marker)
  // A missing file fails too; restoring only reads.
  const worker = f.storage.objects.get(`${plan.prefix}files/worker.mjs`)!
  f.storage.objects.delete(`${plan.prefix}files/worker.mjs`)
  await expect(
    restorePublishedPythonDistribution({ ...pinned, directory: await fresh() }, connect),
  ).rejects.toThrow('ausente')
  f.storage.objects.set(`${plan.prefix}files/worker.mjs`, worker)
  expect(
    (await restorePublishedPythonDistribution({ ...pinned, directory: await fresh() }, connect))
      .distributionSha256,
  ).toBe(f.input.distribution.sha256)
  expect(f.storage.counts().puts).toBe(puts)
})
