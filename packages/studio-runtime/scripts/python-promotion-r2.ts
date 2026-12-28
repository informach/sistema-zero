import { lstat, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { canonicalJson, encodeOwnedUtf8 } from '@sistemazero/core/creations'
import { StudioSha256Schema } from '@sistemazero/core/studio/project-environment'
import {
  studioPythonRuntimePrefix,
  verifyStudioPythonDeployment,
} from '@sistemazero/core/studio/python-runtime-distribution'
import {
  readPythonRuntimeConfiguration,
  storePythonRuntimeConfiguration,
} from '../src/python-configuration-storage'
import {
  type RuntimeDistributionBucket,
  storePythonRuntimeDistribution,
} from '../src/python-distributions'
import { verifiedPythonFileStream } from '../src/python-file-stream'
import { verifyPythonDistributionFiles } from './python-distribution-files'
import { readPromotionFile, verifyPythonPromotionPlan } from './python-promotion-plan'

interface PromotionPlatform {
  env: { PYTHON_RUNTIME: RuntimeDistributionBucket }
  dispose(): Promise<void>
}
type ConnectPromotionPlatform = (configPath: string) => Promise<PromotionPlatform>
interface PromotionTarget {
  accountId: string
  bucketName: 'sistemazero-studio-artifacts-staging' | 'sistemazero-studio-artifacts'
}

/** Imported only by upload. There is no Worker endpoint or S3 checksum translation. */
const connectRemoteR2: ConnectPromotionPlatform = async (configPath) => {
  // Wrangler's remote proxy does not complete initialization under Bun. Keep
  // native R2 checksums/conditional writes; the publisher runs as a Node bundle.
  if (process.versions.bun) throw new Error('Remote R2 bindings require the Node publisher')
  const { getPlatformProxy } = await import('wrangler')
  return getPlatformProxy<{ PYTHON_RUNTIME: RuntimeDistributionBucket }>({
    configPath,
    remoteBindings: true,
    persist: false,
    envFiles: [],
  })
}

/**
 * One dedicated binding to one bucket, released and cleaned on every outcome. A dedicated config
 * cannot inherit application secrets, extra bindings or local R2 state.
 */
async function withPromotionBucket<T>(
  environment: 'staging' | 'production',
  target: PromotionTarget,
  connect: ConnectPromotionPlatform,
  work: (bucket: RuntimeDistributionBucket) => Promise<T>,
) {
  const directory = await mkdtemp(join(tmpdir(), 'sz-python-runtime-promotion-'))
  const temporaryRoot = `${resolve(tmpdir())}${sep}sz-python-runtime-promotion-`
  if (!resolve(directory).startsWith(temporaryRoot))
    throw new Error('Diretório temporário inesperado.')
  let platform: PromotionPlatform | undefined
  const run = async () => {
    const configPath = join(directory, 'wrangler.json')
    await writeFile(
      configPath,
      canonicalJson({
        name: `sistemazero-python-runtime-promotion-${environment}`,
        account_id: target.accountId,
        compatibility_date: '2026-07-01',
        r2_buckets: [{ binding: 'PYTHON_RUNTIME', bucket_name: target.bucketName, remote: true }],
      }),
      { flag: 'wx' },
    )
    platform = await connect(configPath)
    return work(platform.env.PYTHON_RUNTIME)
  }
  let outcome: { ok: true; value: T } | { ok: false; error: unknown }
  try {
    outcome = { ok: true, value: await run() }
  } catch (error) {
    outcome = { ok: false, error }
  }
  // Track presence separately: JavaScript may reject with undefined or another non-Error value.
  const failures: unknown[] = outcome.ok ? [] : [outcome.error]
  if (platform) {
    try {
      await platform.dispose()
    } catch (error) {
      failures.push(error)
    }
  }
  try {
    await rm(directory, { recursive: true, force: true })
  } catch (error) {
    failures.push(error)
  }
  if (failures.length === 1) throw failures[0]
  if (failures.length > 1)
    throw new AggregateError(failures, 'Falha na promoção e/ou na limpeza dos recursos.', {
      cause: failures[0],
    })
  if (!outcome.ok) throw outcome.error
  return outcome.value
}

/** The injected connector is the I/O boundary; CLI always uses the native remote binding. */
export async function uploadPythonPromotion(
  raw: unknown,
  expectedSha256: string,
  connect: ConnectPromotionPlatform = connectRemoteR2,
) {
  const plan = await verifyPythonPromotionPlan(raw, expectedSha256)
  const { target } = plan.input
  return withPromotionBucket(plan.input.environment, target, connect, async (bucket) => {
    const files = new Map(plan.deployment.distribution.files.map((file) => [file.path, file]))
    const stored = await storePythonRuntimeDistribution({
      bucket,
      deployment: plan.deployment,
      read: async (path) => {
        const file = files.get(path)
        if (!file) throw new Error('Arquivo fora da distribuição aprovada.')
        return readPromotionFile(plan.input.distribution.directory, path, file.bytes)
      },
    })
    // Approval is the deployed digest, never this object. Publish only after complete.json.
    const workerCatalog = await storePythonRuntimeConfiguration({
      bucket,
      configuration: plan.configuration.worker,
    })
    if (canonicalJson(workerCatalog) !== canonicalJson(plan.workerCatalog))
      throw new Error('O catálogo armazenado diverge do plano aprovado.')
    return {
      version: 1,
      environment: plan.input.environment,
      bucketName: target.bucketName,
      planSha256: plan.planSha256,
      releaseManifestSha256: stored.release.manifestSha256,
      distributionSha256: stored.distributionSha256,
      markerSha256: stored.markerSha256,
      workerCatalog,
      prefix: plan.prefix,
      files: stored.distribution.files.length,
      bytes: stored.distribution.files.reduce((sum, file) => sum + file.bytes, 0),
    }
  })
}

const READ_TIMEOUT_MS = 120_000

/** Reads one immutable object completely, bounded by its declared size and verified by its bytes. */
async function readPublishedObject(
  bucket: RuntimeDistributionBucket,
  key: string,
  expected: { bytes: number; sha256: string },
) {
  const signal = AbortSignal.timeout(READ_TIMEOUT_MS)
  const object = await bucket.get(key)
  if (!object) throw new Error('Arquivo publicado ausente no endereço imutável da release.')
  const checksum = object.checksums?.sha256
  const stored =
    checksum &&
    Array.from(new Uint8Array(checksum), (value) => value.toString(16).padStart(2, '0')).join('')
  if (object.size !== expected.bytes || (stored !== undefined && stored !== expected.sha256)) {
    await object.body.cancel().catch(() => {})
    throw new Error('Há um artefato diferente no endereço imutável da release.')
  }
  // The native checksum is metadata; only hashing the received bytes proves their identity.
  const verified = verifiedPythonFileStream({
    body: object.body,
    bytes: expected.bytes,
    sha256: expected.sha256,
    signal,
  })
  const bytes = new Uint8Array(await new Response(verified.stream).arrayBuffer())
  await verified.complete
  return bytes
}

/**
 * Restores, only by reading, the bytes of a Python SDK that a previous publication already stored
 * in the bucket. The pinned catalog, release, distribution and marker hashes come from the reviewed
 * descriptor; every file is hashed as it arrives and the result passes the same offline gate as an
 * image artifact. The caller still reproduces the whole plan from these bytes before any change.
 */
export async function restorePublishedPythonDistribution(
  options: {
    environment: 'staging' | 'production'
    target: PromotionTarget
    workerCatalogSha256: string
    runtimeManifestSha256: string
    distributionSha256: string
    markerSha256: string
    directory: string
  },
  connect: ConnectPromotionPlatform = connectRemoteR2,
) {
  const expected = {
    workerCatalogSha256: StudioSha256Schema.parse(options.workerCatalogSha256),
    runtimeManifestSha256: StudioSha256Schema.parse(options.runtimeManifestSha256),
    distributionSha256: StudioSha256Schema.parse(options.distributionSha256),
    markerSha256: StudioSha256Schema.parse(options.markerSha256),
  }
  if (
    options.target.bucketName !==
    (options.environment === 'staging'
      ? 'sistemazero-studio-artifacts-staging'
      : 'sistemazero-studio-artifacts')
  )
    throw new Error('O bucket deve corresponder ao ambiente informado.')
  if (!/^[a-f0-9]{32}$/.test(options.target.accountId)) throw new Error('Conta inválida.')
  const root = resolve(options.directory)
  // Never mix restored bytes with an existing tree: the destination must not exist yet.
  const existing = await lstat(root).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return false
      throw error
    },
  )
  if (existing) throw new Error('O destino da restauração já existe.')
  return withPromotionBucket(options.environment, options.target, connect, async (bucket) => {
    const configuration = await readPythonRuntimeConfiguration(
      bucket,
      expected.workerCatalogSha256,
      AbortSignal.timeout(READ_TIMEOUT_MS),
    )
    const selected = configuration.deployments.filter(
      (item) => item.deployment.release.manifestSha256 === expected.runtimeManifestSha256,
    )
    if (selected.length !== 1)
      throw new Error('O catálogo publicado não traz exatamente a release fixada.')
    const deployment = await verifyStudioPythonDeployment(selected[0]!.deployment)
    if (
      deployment.distributionSha256 !== expected.distributionSha256 ||
      deployment.markerSha256 !== expected.markerSha256
    )
      throw new Error('A release publicada não corresponde à distribuição fixada.')
    const prefix = studioPythonRuntimePrefix(deployment.release.manifestSha256)
    // Only a complete, verified original upload made the marker visible.
    const marker = encodeOwnedUtf8(deployment.marker)
    const storedMarker = await readPublishedObject(bucket, `${prefix}complete.json`, {
      bytes: marker.byteLength,
      sha256: deployment.markerSha256,
    })
    if (storedMarker.some((byte, index) => byte !== marker[index]))
      throw new Error('O marcador publicado diverge da release fixada.')
    if (deployment.distribution.files.some((file) => file.path === 'distribution.json'))
      throw new Error('A distribuição não pode conter o próprio manifesto.')
    await mkdir(root, { recursive: true })
    let bytes = 0
    for (const file of deployment.distribution.files) {
      const destination = resolve(root, ...file.path.split('/'))
      const within = relative(root, destination)
      if (isAbsolute(within) || within === '..' || within.startsWith(`..${sep}`))
        throw new Error('O artefato escapa da distribuição.')
      const content = await readPublishedObject(bucket, `${prefix}files/${file.path}`, file)
      await mkdir(dirname(destination), { recursive: true })
      await writeFile(destination, content, { flag: 'wx' })
      bytes += content.byteLength
    }
    await writeFile(join(root, 'distribution.json'), canonicalJson(deployment.distribution), {
      flag: 'wx',
    })
    // The same offline gate as an image artifact, including gzip and required product files.
    await verifyPythonDistributionFiles(root, expected.distributionSha256)
    return {
      version: 1,
      environment: options.environment,
      bucketName: options.target.bucketName,
      workerCatalogSha256: expected.workerCatalogSha256,
      releaseManifestSha256: deployment.release.manifestSha256,
      distributionSha256: deployment.distributionSha256,
      markerSha256: deployment.markerSha256,
      files: deployment.distribution.files.length,
      bytes,
    }
  })
}
