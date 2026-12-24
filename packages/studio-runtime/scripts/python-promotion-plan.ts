import { resolve } from 'node:path'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import { StudioAuthoringCatalogSchema } from '@sistemazero/core/studio/authoring-catalog'
import {
  StudioCatalogIdSchema,
  StudioRuntimeSelectionSchema,
  StudioSha256Schema,
} from '@sistemazero/core/studio/project-environment'
import {
  StudioPythonRuntimeConfigurationSchema,
  studioPythonRuntimePrefix,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import {
  PYTHON_BINDING_EVIDENCE_FEATURE,
  PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE,
  PYTHON_MULTIPLAYER_PGZERO_FEATURE,
  PYTHON_MULTIPLAYER_TURTLE_FEATURE,
  PYTHON_PUBLIC_NAMESPACE_FEATURE,
  PYTHON_SOURCE_ANALYSIS_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import {
  createStudioRuntimeRelease,
  StudioRuntimeReleaseSchema,
} from '@sistemazero/core/studio/runtime-catalog'
import { studioPythonCspOrigins } from '@sistemazero/core/studio/runtime-csp'
import { z } from 'zod'
import { createStudioAuthoringPolicy } from '../../members/src/domain/studio/authoring-policy'
import { createStudioRuntimeHosts } from '../../members/src/domain/studio/runtime-hosts'
import { PYTHON_PROGRAMMING_CODECS } from '../../studio/src/python/blocks/catalog'
import { describePythonCatalog } from '../../studio/src/python/blocks/selection'
import { PYTHON_MULTIPLAYER_CODECS } from '../../studio/src/python/extensions/multiplayer/catalog'
import {
  PYTHON_PGZERO_CODECS,
  PYTHON_PGZERO_PINTA_SCENE_CODECS,
} from '../../studio/src/python/extensions/pgzero/catalog'
import {
  PYTHON_PYGAME_CODECS,
  PYTHON_PYGAME_PINTA_SCENE_CODECS,
} from '../../studio/src/python/extensions/pygame/catalog'
import {
  PYTHON_RAYLIB_2D_CODECS,
  PYTHON_RAYLIB_2D_PINTA_SCENE_CODECS,
} from '../../studio/src/python/extensions/raylib2d/catalog'
import { PYTHON_RAYLIB_3D_CODECS } from '../../studio/src/python/extensions/raylib3d/catalog'
import { PYTHON_TURTLE_CODECS } from '../../studio/src/python/extensions/turtle/catalog'
import { PYTHON_MULTIPLAYER_ENGINE_FEATURES } from '../../studio/src/runtime/python/multiplayer/engineFeatures'
import { PGZERO_EXTENSION } from '../../studio/src/runtime/python/pgzero/contract'
import {
  PYGAME_CE_WHEEL,
  PYGAME_EXTENSION,
  PYGAME_MODULE_FILES,
} from '../../studio/src/runtime/python/pygame/contract'
import {
  RAYLIB_2D_EXTENSION,
  RAYLIB_3D_EXTENSION,
} from '../../studio/src/runtime/python/raylib/contract'
import { TURTLE_EXTENSION } from '../../studio/src/runtime/python/turtle/contract'
import { createConfiguredPythonRuntime } from '../src/python-configuration'
import { describePythonRuntimeConfiguration } from '../src/python-configuration-storage'
import { verifyPythonDistributionFiles } from './python-distribution-files'

export { readPromotionFile } from './python-distribution-files'

// The pygame-ce wheel a distribution must carry: the one the Studio pinned (contract.ts).
let pinnedPygameWheel: { file: string; bytes: number; sha256: string } = PYGAME_CE_WHEEL

/** Test fixtures carry a stand-in wheel under the same name; production checks the pinned one. */
export function setPinnedPygameWheelForTests(wheel: { bytes: number; sha256: string } | null) {
  pinnedPygameWheel = wheel ? { ...wheel, file: PYGAME_CE_WHEEL.file } : PYGAME_CE_WHEEL
}

const origin = z.string().refine((value) => {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.origin === value && !url.username && !url.password
  } catch {
    return false
  }
}, 'Informe uma origem HTTPS exata, sem caminho ou credenciais.')
const origins = z
  .array(origin)
  .max(32)
  .refine((values) => new Set(values).size === values.length)
const permanentId = StudioCatalogIdSchema.refine(
  (value) => !/(?:^|[._-])(?:qa|probe|fixture|verify|test)(?:$|[._-])/.test(value),
  'A promoção exige uma identidade permanente, sem perfil de QA.',
)
const configurationSchema = z.strictObject({
  worker: StudioPythonRuntimeConfigurationSchema.nullable(),
  members: StudioAuthoringCatalogSchema.nullable(),
  hosts: z.array(z.strictObject({ runtime: StudioRuntimeSelectionSchema, origin })).max(1024),
  previewOrigin: origin.nullable(),
  frameOrigins: z.strictObject({ admin: origins, community: origins, 'community-kids': origins }),
})

/** Public deployment data only; secrets and arbitrary environment variables are rejected. */
export const PythonPromotionInputSchema = z
  .strictObject({
    version: z.literal(1),
    /** A private compiler is executable infrastructure, never a learner authoring offer. */
    purpose: z.literal('source-analysis').optional(),
    environment: z.enum(['staging', 'production']),
    target: z.strictObject({
      accountId: z.string().regex(/^[a-f0-9]{32}$/),
      bucketName: z.enum(['sistemazero-studio-artifacts-staging', 'sistemazero-studio-artifacts']),
      runtimeOrigin: origin,
      parentOrigins: origins.refine((values) => values.length > 0),
    }),
    distribution: z.strictObject({ directory: z.string().min(1), sha256: StudioSha256Schema }),
    release: z.strictObject({
      profileId: permanentId,
      releaseId: permanentId,
      capabilities: z
        .array(
          z.enum(['edit', 'execute', 'pause', 'publish', 'export-source', 'python-repl', 'assist']),
        )
        .min(1)
        .max(7)
        .refine((values) => new Set(values).size === values.length),
      /**
       * Declara o complemento Multiplayer (Turtle online) nesta release. Opcional: sem o campo a
       * entrada, o manifesto e o plano ficam exatamente como antes (produção não muda).
       */
      multiplayer: z.literal(true).optional(),
      /**
       * A entrada revisada pede que a release abra também o Pygame Zero com o Multiplayer: os
       * bytes precisam trazer a execução protegida dele. Só com `multiplayer`; sem o campo, uma
       * distribuição que traga o recurso é recusada (o motor abriria sem a revisão pedir).
       */
      multiplayerPgzero: z.literal(true).optional(),
      /**
       * O mesmo pedido para o pygame-ce (MP-41): os bytes precisam trazer a execução protegida do
       * Sprite, pela marca do Core em `PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-pygame']`. Enquanto
       * a marca não existe, nenhuma entrada pode pedir o pygame-ce.
       */
      multiplayerPygame: z.literal(true).optional(),
      /**
       * O mesmo pedido para o Raylib 2D e o Raylib 3D (MP-42/MP-43): os bytes precisam trazer a
       * execução protegida de cada extensão, pelas marcas do Core em
       * `PYTHON_MULTIPLAYER_ENGINE_FEATURES` (uma marca por extensão, nunca uma pela outra).
       */
      multiplayerRaylib2d: z.literal(true).optional(),
      multiplayerRaylib3d: z.literal(true).optional(),
    }),
    baseline: configurationSchema,
  })
  .refine(
    ({ purpose, release }) =>
      purpose === 'source-analysis'
        ? release.capabilities.length === 1 && release.capabilities[0] === 'execute'
        : ['edit', 'execute', 'export-source'].every((value) =>
            release.capabilities.some((item) => item === value),
          ),
    {
      path: ['release', 'capabilities'],
      message: 'Direitos incompatíveis com o propósito da promoção.',
    },
  )
  .refine(({ purpose, release }) => !(purpose === 'source-analysis' && release.multiplayer), {
    path: ['release', 'multiplayer'],
    message: 'O compilador privado não declara o Multiplayer.',
  })
  .refine(({ release }) => !release.multiplayerPgzero || release.multiplayer, {
    path: ['release', 'multiplayerPgzero'],
    message: 'O Pygame Zero só abre na partida de uma release que declara o Multiplayer.',
  })
  .refine(({ release }) => !release.multiplayerPygame || release.multiplayer, {
    path: ['release', 'multiplayerPygame'],
    message: 'O pygame-ce só abre na partida de uma release que declara o Multiplayer.',
  })
  .refine(({ release }) => !release.multiplayerRaylib2d || release.multiplayer, {
    path: ['release', 'multiplayerRaylib2d'],
    message: 'O Raylib 2D só abre na partida de uma release que declara o Multiplayer.',
  })
  .refine(({ release }) => !release.multiplayerRaylib3d || release.multiplayer, {
    path: ['release', 'multiplayerRaylib3d'],
    message: 'O Raylib 3D só abre na partida de uma release que declara o Multiplayer.',
  })
  .refine(
    ({ environment, target }) =>
      target.bucketName ===
      (environment === 'staging'
        ? 'sistemazero-studio-artifacts-staging'
        : 'sistemazero-studio-artifacts'),
    {
      path: ['target', 'bucketName'],
      message: 'O bucket deve corresponder ao ambiente informado.',
    },
  )
export type PythonPromotionInput = z.infer<typeof PythonPromotionInputSchema>

const same = (left: unknown, right: unknown) => canonicalJson(left) === canonicalJson(right)
const union = <T>(previous: readonly T[], added: readonly T[]) => [
  ...new Set([...previous, ...added]),
]

async function validateConfiguration(
  configuration: z.infer<typeof configurationSchema>,
  superseding?: { profileId: string; releaseId: string },
) {
  if (
    Buffer.byteLength(canonicalJson(configuration.members)) > 2_000_000 ||
    Buffer.byteLength(canonicalJson(configuration.hosts)) > 200_000
  )
    throw new Error('A configuração excede os limites de implantação do Members.')
  if (configuration.worker) await createConfiguredPythonRuntime(canonicalJson(configuration.worker))
  if (configuration.members) {
    await createStudioAuthoringPolicy(configuration.members)
    createStudioRuntimeHosts(configuration.members.catalog, configuration.hosts)
  } else if (configuration.hosts.length)
    throw new Error('Hosts exigem um catálogo Members anterior.')
  for (const values of Object.values(configuration.frameOrigins))
    studioPythonCspOrigins(canonicalJson(values), false)
  for (const { deployment, status } of configuration.worker?.deployments ?? []) {
    const member = configuration.members?.catalog.releases.find(
      (release) =>
        release.profileId === deployment.release.profileId &&
        release.releaseId === deployment.release.releaseId,
    )
    if (member && !same(member, deployment.release))
      throw new Error('A identidade anterior diverge entre Worker e Members.')
    const policy = configuration.members?.releases.find(
      ({ runtime }) => runtime.manifestSha256 === deployment.release.manifestSha256,
    )
    // An interrupted rollout can retire a release in only one authority. A new
    // release of that same profile may retire it in both; never revive a revoked
    // release, reconcile another profile, or accept divergent immutable bytes.
    // The resulting configuration is checked again without this allowance.
    const interruptedRetirement =
      superseding?.profileId === deployment.release.profileId &&
      superseding.releaseId !== deployment.release.releaseId &&
      ((status === 'active' && policy?.status === 'retired') ||
        (status === 'retired' && policy?.status === 'active'))
    if (policy && policy.status !== status && !interruptedRetirement)
      throw new Error('Os estados anteriores da release divergem.')
  }
}

/** Entirely offline. Reads a prebuilt artifact; never builds, downloads, uploads or activates. */
export async function preparePythonPromotion(raw: unknown, baseDirectory = process.cwd()) {
  const input = PythonPromotionInputSchema.parse(raw)
  const privateCompiler = input.purpose === 'source-analysis'
  if (
    privateCompiler &&
    input.baseline.members?.catalog.releases.some(
      (release) =>
        release.profileId === input.release.profileId &&
        release.manifest.capabilities.includes('edit'),
    )
  )
    throw new Error('O compilador privado não pode substituir um perfil de autoria.')
  input.distribution.directory = resolve(baseDirectory, input.distribution.directory)
  if (input.target.parentOrigins.includes(input.target.runtimeOrigin))
    throw new Error('O runtime deve ter uma origem distinta dos aplicativos.')
  if (input.baseline.previewOrigin && input.baseline.previewOrigin !== input.target.runtimeOrigin)
    throw new Error('A promoção não troca a origem de previews existente.')
  await validateConfiguration(input.baseline, input.release)
  const distribution = await verifyPythonDistributionFiles(
    input.distribution.directory,
    input.distribution.sha256,
  )
  if (
    privateCompiler &&
    [
      PYTHON_SOURCE_ANALYSIS_FEATURE,
      PYTHON_BINDING_EVIDENCE_FEATURE,
      PYTHON_BOUND_MEMBER_EVIDENCE_FEATURE,
      PYTHON_PUBLIC_NAMESPACE_FEATURE,
    ].some((feature) => !distribution.features.includes(feature))
  )
    throw new Error('A distribuição não contém todos os recursos de análise privada.')
  const {
    multiplayer,
    multiplayerPgzero,
    multiplayerPygame,
    multiplayerRaylib2d,
    multiplayerRaylib3d,
    ...releaseIdentity
  } = input.release
  // O complemento só é declarado sobre bytes que trazem a ponte Python do Multiplayer.
  if (multiplayer && !distribution.features.includes(PYTHON_MULTIPLAYER_TURTLE_FEATURE))
    throw new Error(
      `A distribuição não contém o recurso Python do Multiplayer (${PYTHON_MULTIPLAYER_TURTLE_FEATURE}).`,
    )
  // Conferência por motor: com o Multiplayer declarado, cada motor abre pelo recurso dos bytes
  // (`pythonReleaseOpensMultiplayer`). O Pygame Zero abre só quando a entrada revisada pede e os
  // bytes trazem a execução protegida dele; nunca um sem o outro.
  const pgzeroBytes = distribution.features.includes(PYTHON_MULTIPLAYER_PGZERO_FEATURE)
  if (multiplayerPgzero && !pgzeroBytes)
    throw new Error(
      `A distribuição não contém o recurso Python do Multiplayer do Pygame Zero (${PYTHON_MULTIPLAYER_PGZERO_FEATURE}).`,
    )
  if (multiplayer && pgzeroBytes && !multiplayerPgzero)
    throw new Error(
      'A distribuição abriria o Pygame Zero na partida, mas a entrada revisada não pede (multiplayerPgzero).',
    )
  // pygame-ce: a mesma conferência, pela marca do Core do Sprite (sem ela, nada abre o motor).
  const pygameFeature = PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-pygame']
  const pygameBytes = pygameFeature !== null && distribution.features.includes(pygameFeature)
  if (multiplayerPygame && !pygameBytes)
    throw new Error(
      pygameFeature
        ? `A distribuição não contém o recurso Python do Multiplayer do pygame-ce (${pygameFeature}).`
        : 'O Core ainda não tem a marca da execução protegida do pygame-ce: a release não abre o pygame-ce na partida.',
    )
  if (multiplayer && pygameBytes && !multiplayerPygame)
    throw new Error(
      'A distribuição abriria o pygame-ce na partida, mas a entrada revisada não pede (multiplayerPygame).',
    )
  // Raylib 2D e 3D: a mesma conferência, uma marca do Core por extensão.
  for (const [engineId, asked, name, field] of [
    ['python-raylib-2d', multiplayerRaylib2d, 'Raylib 2D', 'multiplayerRaylib2d'],
    ['python-raylib-3d', multiplayerRaylib3d, 'Raylib 3D', 'multiplayerRaylib3d'],
  ] as const) {
    const feature = PYTHON_MULTIPLAYER_ENGINE_FEATURES[engineId]
    const bytes = feature !== null && distribution.features.includes(feature)
    if (asked && !bytes)
      throw new Error(
        feature
          ? `A distribuição não contém o recurso Python do Multiplayer do ${name} (${feature}).`
          : `O Core ainda não tem a marca da execução protegida do ${name}: a release não abre o ${name} na partida.`,
      )
    if (multiplayer && bytes && !asked)
      throw new Error(
        `A distribuição abriria o ${name} na partida, mas a entrada revisada não pede (${field}).`,
      )
  }
  const distributedPaths = new Set(distribution.files.map(({ path }) => path))
  for (const path of PYGAME_MODULE_FILES)
    if (!distributedPaths.has(`pygame/${path}`))
      throw new Error(`Artefato Pygame-ce obrigatório ausente: pygame/${path}.`)
  const wheel = distribution.files.find(({ path }) => path === pinnedPygameWheel.file)
  if (!wheel) throw new Error(`Artefato Pygame-ce obrigatório ausente: ${pinnedPygameWheel.file}.`)
  // The distribution only proves the bytes match ITS manifest; the browser runs the wheel the
  // Studio pinned (and recorded its JavaScript snippets from), so both must be that one.
  if (wheel.sha256 !== pinnedPygameWheel.sha256 || wheel.bytes !== pinnedPygameWheel.bytes)
    throw new Error(
      `A wheel Pygame-ce do artefato não é a fixada no Estúdio (${pinnedPygameWheel.file}, ` +
        `sha256 ${pinnedPygameWheel.sha256}).`,
    )
  const release = StudioRuntimeReleaseSchema.parse(
    await createStudioRuntimeRelease({
      manifestVersion: 1,
      ...releaseIdentity,
      programmingLanguage: 'python',
      kinds: ['classic', 'pro'],
      modes: ['blocks', 'bridge', 'code'],
      extensions: [
        { id: TURTLE_EXTENSION.id, versions: [TURTLE_EXTENSION.version] },
        { id: PGZERO_EXTENSION.id, versions: [PGZERO_EXTENSION.version] },
        { id: PYGAME_EXTENSION.id, versions: [PYGAME_EXTENSION.version] },
        { id: RAYLIB_2D_EXTENSION.id, versions: [RAYLIB_2D_EXTENSION.version] },
        { id: RAYLIB_3D_EXTENSION.id, versions: [RAYLIB_3D_EXTENSION.version] },
        ...(multiplayer ? [{ id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] }] : []),
      ],
      sourceTargets: ['browser', 'desktop'],
      requiredBrowserFeatures: ['wasm', 'worker', 'jspi', 'trusted-types'],
      artifacts: distribution.files.map(({ path, sha256 }) => ({ path, sha256 })),
      python: {
        version: distribution.pythonVersion,
        packages: [],
        providedModules: distribution.providedModules,
        features: distribution.features,
      },
    }),
  )
  const deployment = { release, distribution }
  const verified = await verifyStudioPythonDeployment(deployment)
  const runtime = {
    profileId: release.profileId,
    releaseId: release.releaseId,
    manifestSha256: release.manifestSha256,
  }
  const members = input.baseline.members
    ? structuredClone(input.baseline.members)
    : {
        version: 1 as const,
        catalog: { profiles: [], releases: [] },
        releases: [],
      }
  const worker = input.baseline.worker
    ? structuredClone(input.baseline.worker)
    : {
        version: 1 as const,
        parentOrigins: [],
        deployments: [],
      }
  const existingRelease = members.catalog.releases.find(
    (candidate) =>
      candidate.profileId === release.profileId && candidate.releaseId === release.releaseId,
  )
  const existingDeployment = worker.deployments.find(
    ({ deployment: candidate }) =>
      candidate.release.profileId === release.profileId &&
      candidate.release.releaseId === release.releaseId,
  )
  if (
    (existingRelease && !same(existingRelease, release)) ||
    (existingDeployment && !same(existingDeployment.deployment, deployment))
  )
    throw new Error('A identidade permanente já aponta para outro conteúdo.')
  const existingPolicy = members.releases.find(
    (entry) => entry.runtime.manifestSha256 === release.manifestSha256,
  )
  const status = existingPolicy?.status ?? existingDeployment?.status ?? 'active'
  // Approval follows these immutable bytes, not every codec in the current editor. The Pinta
  // scene blocks live apart from each 2D catalog (the editor puts them first) and are approved only
  // by a distribution with `pinta-scene-regions-v1`, like every feature-gated block.
  const codecs = [
    ...PYTHON_PROGRAMMING_CODECS,
    ...PYTHON_TURTLE_CODECS,
    ...PYTHON_PGZERO_CODECS,
    ...PYTHON_PGZERO_PINTA_SCENE_CODECS,
    ...PYTHON_PYGAME_CODECS,
    ...PYTHON_PYGAME_PINTA_SCENE_CODECS,
    ...PYTHON_RAYLIB_2D_CODECS,
    ...PYTHON_RAYLIB_2D_PINTA_SCENE_CODECS,
    ...PYTHON_RAYLIB_3D_CODECS,
    // Os blocos do Multiplayer só entram quando a release declara o complemento. Ficam no fim
    // para não mudar as dependências que os blocos anteriores resolvem no catálogo.
    ...(multiplayer ? PYTHON_MULTIPLAYER_CODECS : []),
  ].filter((codec) =>
    (codec.requiredRuntimeFeatures ?? []).every((feature) =>
      distribution.features.includes(feature),
    ),
  )
  const catalog = privateCompiler ? [] : describePythonCatalog(codecs)
  const policy = {
    runtime,
    status,
    ...(privateCompiler ? { purpose: 'source-analysis' as const } : {}),
    proTemplateIds: privateCompiler ? [] : ['python-blank'],
    blockIds: catalog.map(({ id }) => id).sort(),
    categoryIds: [...new Set(catalog.flatMap(({ path }) => path.slice(1)))].sort(),
  }
  if (existingPolicy && !same(existingPolicy, policy))
    throw new Error('A curadoria existente da release é diferente.')
  if (!existingRelease) members.catalog.releases.push(release)
  if (!existingPolicy) members.releases.push(policy)
  const profile = members.catalog.profiles.find(({ id }) => id === release.profileId)
  if (profile) {
    if (!same(profile.languages, ['python']))
      throw new Error('O perfil permanente pertence a outra linguagem.')
    profile.kinds = union(profile.kinds, release.manifest.kinds)
    profile.modes = union(profile.modes, release.manifest.modes)
    if (!profile.releases.some(({ id }) => id === release.releaseId))
      profile.releases.push({ id: release.releaseId, manifestSha256: release.manifestSha256 })
  } else
    members.catalog.profiles.push({
      id: release.profileId,
      languages: ['python'],
      kinds: release.manifest.kinds,
      modes: release.manifest.modes,
      levels: [],
      releases: [{ id: release.releaseId, manifestSha256: release.manifestSha256 }],
    })
  if (!existingDeployment) worker.deployments.push({ status, deployment })
  // One authoring release per profile. Retain immutable history and other profiles;
  // repeating a retired release must never reactivate it or retire the current one.
  if (status === 'active') {
    for (const candidate of members.releases)
      if (
        candidate.status === 'active' &&
        candidate.runtime.profileId === runtime.profileId &&
        candidate.runtime.manifestSha256 !== runtime.manifestSha256
      )
        candidate.status = 'retired'
    for (const candidate of worker.deployments)
      if (
        candidate.status === 'active' &&
        candidate.deployment.release.profileId === runtime.profileId &&
        candidate.deployment.release.manifestSha256 !== runtime.manifestSha256
      )
        candidate.status = 'retired'
  }
  worker.parentOrigins = union(worker.parentOrigins, input.target.parentOrigins)
  const hosts = structuredClone(input.baseline.hosts)
  const host = hosts.find((entry) => entry.runtime.manifestSha256 === release.manifestSha256)
  if (host && host.origin !== input.target.runtimeOrigin)
    throw new Error('O host anterior da release é diferente.')
  if (!host) hosts.push({ runtime, origin: input.target.runtimeOrigin })
  const frameOrigins = {
    admin: union(input.baseline.frameOrigins.admin, [input.target.runtimeOrigin]),
    community: union(input.baseline.frameOrigins.community, [input.target.runtimeOrigin]),
    'community-kids': union(input.baseline.frameOrigins['community-kids'], [
      input.target.runtimeOrigin,
    ]),
  }
  const configuration = {
    worker,
    members,
    hosts,
    previewOrigin: input.target.runtimeOrigin,
    frameOrigins,
  }
  await validateConfiguration(configuration)
  const workerCatalog = await describePythonRuntimeConfiguration(worker)
  const workerBindings = {
    STUDIO_PYTHON_DISTRIBUTIONS_SHA256: workerCatalog.sha256,
    STUDIO_PYTHON_PREVIEW_ORIGIN: configuration.previewOrigin,
  }
  if (Object.values(workerBindings).some((value) => Buffer.byteLength(value) > 5000))
    throw new Error('Uma variável do Worker excede o limite operacional de 5KB.')
  const body = {
    kind: 'studio.python.runtime-promotion' as const,
    version: 1 as const,
    input,
    baselineSha256: await sha256Hex(canonicalJson(input.baseline)),
    configuration,
    workerCatalog,
    workerBindings,
    configurationSha256: await sha256Hex(canonicalJson(configuration)),
    deployment,
    prefix: studioPythonRuntimePrefix(release.manifestSha256),
    markerSha256: verified.markerSha256,
    authoringCatalogSha256: await sha256Hex(canonicalJson(catalog)),
    defaults: { programmingLanguage: 'javascript' as const, installedExtensions: [] },
  }
  return { ...body, planSha256: await sha256Hex(canonicalJson(body)) }
}
export type PythonPromotionPlan = Awaited<ReturnType<typeof preparePythonPromotion>>

/** Recompute every derived field and re-read files before any remote connection is created. */
export async function verifyPythonPromotionPlan(raw: unknown, expectedSha256: string) {
  const envelope = z
    .object({ input: PythonPromotionInputSchema, planSha256: StudioSha256Schema })
    .parse(raw)
  StudioSha256Schema.parse(expectedSha256)
  if (envelope.planSha256 !== expectedSha256) throw new Error('SHA do plano diferente do esperado.')
  const prepared = await preparePythonPromotion(envelope.input)
  if (prepared.planSha256 !== expectedSha256 || !same(raw, prepared))
    throw new Error('O plano foi alterado ou não corresponde ao catálogo e artefatos atuais.')
  return prepared
}
