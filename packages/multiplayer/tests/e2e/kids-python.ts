/**
 * O Python da sala na página de quem entra (MP-45), no ensaio das telas da criança
 * (`online-stack.ts` com `MP_ONLINE_STACK_KIDS=1`): o executor do Python e a política de execução do
 * Members, com a release de QA do Python com o Multiplayer que o job já prepara
 * (`studio/e2e-runtime/fixtures/multiplayer-python-authoring/release.ts`, pelas variáveis
 * `PYTHON_PROBE_*`).
 *
 * - O executor: a distribuição pré-compilada, conferida e servida pelo registro REAL do
 *   studio-runtime (`createPythonDistributionRegistry`, `storePythonRuntimeDistribution`), com o app
 *   Kids como página que pode embutir o quadro. Fica de mentira só o que é da Cloudflare (o Worker e
 *   o R2: aqui, um servidor e a memória).
 * - O executor é HTTPS, com um certificado de teste deste ensaio (`MP_ONLINE_STACK_PYTHON_TLS_*`): a
 *   política do app Kids de produção só deixa embutir e buscar origens `https:` declaradas no build
 *   (`STUDIO_PYTHON_FRAME_ORIGINS`), e a origem do quadro fica separada da do app, como em produção.
 *   O navegador confia só nesse certificado (`--ignore-certificate-errors-spki-list`).
 * - A política do Members (`createStudioRuntimePolicy`): o catálogo aprovado tem só a release de QA
 *   e o host dela é o executor acima. É a mesma política que o `AuthorizeMultiplayerRoomRuntimeService`
 *   usa em produção.
 */

import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  StudioPythonDistributionSchema,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import { createStudioRuntimeHosts } from '../../../members/src/domain/studio/runtime-hosts'
import {
  createStudioRuntimePolicy,
  type StudioRuntimePolicy,
} from '../../../members/src/domain/studio/runtime-policy'
import {
  createPythonDistributionRegistry,
  type RuntimeDistributionBucket,
  storePythonRuntimeDistribution,
} from '../../../studio-runtime/src/python-distributions'

export interface KidsPythonRuntime {
  /** A origem HTTPS do executor (a do quadro Python). */
  readonly origin: string
  /** A política de execução do Members com a release de QA e este executor. */
  readonly policy: StudioRuntimePolicy
  stop(): Promise<void>
}

/**
 * As entradas do executor, todas do host (nunca de projeto ou de HTTP). Sem a release de QA ou sem
 * o certificado, o ensaio não tem Python (`null`).
 */
export function kidsPythonInputs() {
  const directory = process.env.PYTHON_PROBE_DISTRIBUTION_DIRECTORY
  const distributionHash = process.env.PYTHON_PROBE_DISTRIBUTION_SHA256
  const releaseFile = process.env.PYTHON_PROBE_RELEASE_FILE
  const releaseHash = process.env.PYTHON_PROBE_RELEASE_MANIFEST_SHA256
  const cert = process.env.MP_ONLINE_STACK_PYTHON_TLS_CERT
  const key = process.env.MP_ONLINE_STACK_PYTHON_TLS_KEY
  if (!directory || !distributionHash || !releaseFile || !releaseHash || !cert || !key) return null
  if (
    !/^[a-f0-9]{64}$/.test(distributionHash) ||
    !/^[a-f0-9]{64}$/.test(releaseHash) ||
    !isAbsolute(releaseFile)
  )
    throw new Error('As entradas do Python do ensaio estão fora da forma.')
  return {
    directory: resolve(directory),
    distributionHash,
    releaseFile,
    releaseHash,
    cert,
    key,
    port: Number(process.env.MP_ONLINE_STACK_PYTHON_PORT ?? 5299),
  }
}

/** O executor do Python do ensaio e a política do Members que aponta para ele. */
export async function startKidsPythonRuntime(
  inputs: NonNullable<ReturnType<typeof kidsPythonInputs>>,
  parentOrigins: readonly string[],
): Promise<KidsPythonRuntime> {
  const manifest = StudioPythonDistributionSchema.parse(
    await Bun.file(resolve(inputs.directory, 'distribution.json')).json(),
  )
  if (
    createHash('sha256').update(canonicalJson(manifest)).digest('hex') !== inputs.distributionHash
  )
    throw new Error('SHA-256 da distribuição do ensaio diferente.')
  const info = await stat(inputs.releaseFile)
  if (!info.isFile() || info.size > 2_000_000) throw new Error('Release de QA fora do limite.')
  const { release } = await verifyStudioPythonDeployment({
    release: JSON.parse(await readFile(inputs.releaseFile, 'utf8')),
    distribution: manifest,
  })
  if (release.manifestSha256 !== inputs.releaseHash)
    throw new Error('A release de QA não corresponde ao SHA explícito.')
  const deployment = { release, distribution: manifest }

  // O R2 do executor, na memória: guarda só o que a conferência da distribuição deixou entrar.
  const stored = new Map<string, { bytes: Uint8Array<ArrayBuffer>; hash: ArrayBuffer }>()
  const bucket: RuntimeDistributionBucket = {
    async put(key, input, options) {
      if (options.onlyIf.etagDoesNotMatch === '*' && stored.has(key)) return null
      const bytes = new Uint8Array(input)
      const hash = await crypto.subtle.digest('SHA-256', bytes)
      if (createHash('sha256').update(bytes).digest('hex') !== options.sha256)
        throw new Error('Checksum do armazenamento diferente.')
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
      new Uint8Array(await Bun.file(resolve(inputs.directory, path)).arrayBuffer()),
  })
  const registry = await createPythonDistributionRegistry({
    approvedDeployments: [deployment],
    parentOrigins,
    status: () => 'active',
  })
  const server = Bun.serve({
    port: inputs.port,
    hostname: '127.0.0.1',
    tls: { cert: Bun.file(inputs.cert), key: Bun.file(inputs.key) },
    fetch(request) {
      const { pathname } = new URL(request.url)
      if (pathname.startsWith('/v1/runtimes/') || pathname.startsWith('/v1/runtime-deployments/'))
        return registry.serve(request, bucket)
      return new Response('rota', { status: 404 })
    },
  })
  const origin = `https://127.0.0.1:${inputs.port}`

  // O catálogo aprovado do ensaio: só a release de QA, ativa, sem modelos Pro nem paleta.
  const configuration = {
    version: 1,
    catalog: {
      profiles: [
        {
          id: release.profileId,
          languages: ['python'],
          kinds: [...release.manifest.kinds],
          modes: [...release.manifest.modes],
          levels: [],
          releases: [{ id: release.releaseId, manifestSha256: release.manifestSha256 }],
        },
      ],
      releases: [release],
    },
    releases: [
      {
        runtime: {
          profileId: release.profileId,
          releaseId: release.releaseId,
          manifestSha256: release.manifestSha256,
        },
        status: 'active',
        proTemplateIds: [],
        blockIds: [],
        categoryIds: [],
      },
    ],
  }
  const policy = await createStudioRuntimePolicy(
    configuration,
    createStudioRuntimeHosts(configuration.catalog as never, [
      {
        runtime: configuration.releases[0]?.runtime,
        origin,
      },
    ]),
  )
  return {
    origin,
    policy,
    async stop() {
      server.stop(true)
    },
  }
}
