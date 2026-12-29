import { z } from 'zod'

/**
 * MP-53: o manifesto de um lançamento do SDK do Multiplayer (`SdkReleaseManifest`).
 *
 * Um lançamento junta os dois artefatos que saem do MESMO lock (`compatibility.lock.json`, o kernel
 * versionado e os requisitos pinados do wasmtime):
 * - `navegador`: o SDK do navegador (o cliente da sala, a ponte e a previsão) e o kernel `.wasm`;
 * - `pacote-local`: a biblioteca do "Baixar fonte" do Python (sala da rede de casa) e o kernel.
 *
 * Os kernels entram pelo hash: `current` é o que este lançamento roda; `retained` são os kernels de
 * lançamentos anteriores que o app continua servindo, para que uma página aberta antes da
 * atualização (N-1) continue carregando o kernel dela. Não há binário instalado nem assinatura de
 * código (revisão de 07/12/2026): a integridade é o SHA-256 conferido por quem carrega.
 *
 * As versões mínimas de Python e de sistema vêm da execução do CI que qualificou o pacote local
 * (MP-49): `python.minimum` precisa estar entre as versões `qualified`.
 */
export const SDK_RELEASE_FORMAT_VERSION = 1
export const SDK_RELEASE_TARGETS = ['navegador', 'pacote-local'] as const
export type SdkReleaseTarget = (typeof SDK_RELEASE_TARGETS)[number]
/** Quantos kernels de lançamentos anteriores um lançamento pode reter. */
export const SDK_RELEASE_MAX_RETAINED_KERNELS = 4

const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const semver = z.string().regex(/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/)
const protocol = z.number().int().min(1).max(1000)
/** Caminho do artefato DENTRO do lançamento: relativo, sem esquema, domínio, `..` ou barra invertida. */
const releasePath = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/)
  .refine((value) => !value.split('/').some((part) => part === '.' || part === '..'))

const artifact = z.strictObject({
  target: z.enum(SDK_RELEASE_TARGETS),
  url: releasePath,
  sha256,
  bytes: z
    .number()
    .int()
    .min(1)
    .max(64 * 1024 * 1024),
})

const system = z.strictObject({
  /** O rótulo do runner do GitHub em que o CI da MP-49 rodou o pacote local. */
  runner: z.string().regex(/^[a-z0-9.-]{3,40}$/),
  os: z.enum(['linux', 'windows', 'macos']),
  arch: z.enum(['x64', 'arm64']),
  /** A imagem do runner naquela execução (o que de fato foi testado). */
  image: z.string().min(3).max(80),
  /** O que ficou fora da qualificação neste sistema, se algo ficou. */
  limits: z.string().max(300).nullable(),
})

export const SdkReleaseManifestSchema = z
  .strictObject({
    formatVersion: z.literal(SDK_RELEASE_FORMAT_VERSION),
    version: semver,
    /** Protocolo da sala online (`ROOM_PROTOCOL_VERSION` do cliente). */
    protocolVersion: protocol,
    /** Protocolo do pacote local na rede de casa (`protocolo.VERSAO`). */
    localProtocolVersion: protocol,
    /** Os protocolos que este lançamento ainda aceita (o atual e o do lançamento anterior). */
    acceptedProtocolVersions: z.strictObject({
      room: z.array(protocol).min(1).max(4),
      local: z.array(protocol).min(1).max(4),
    }),
    /** O lançamento anterior (N-1), ou `null` no primeiro lançamento. */
    previous: z
      .strictObject({
        version: semver,
        protocolVersion: protocol,
        localProtocolVersion: protocol,
        kernelHash: sha256,
        manifestSha256: sha256,
      })
      .nullable(),
    kernelHashes: z.strictObject({
      current: sha256,
      retained: z.array(sha256).max(SDK_RELEASE_MAX_RETAINED_KERNELS),
    }),
    /** O lock de onde os dois artefatos saíram. */
    lock: z.strictObject({
      compatibilityLockSha256: sha256,
      wasmHash: sha256,
      sdk: z.string().regex(/^\d+\.\d+\.\d+$/),
      transport: z.string().regex(/^\d+\.\d+\.\d+$/),
      wasmtime: z.string().regex(/^\d+\.\d+\.\d+$/),
      requirementsSha256: sha256,
      cargoLockSha256: sha256,
    }),
    requirements: z.strictObject({
      python: z.strictObject({
        minimum: z.string().regex(/^3\.\d{1,2}\.\d{1,2}$/),
        qualified: z
          .array(z.string().regex(/^3\.\d{1,2}\.\d{1,2}$/))
          .min(1)
          .max(8),
      }),
      systems: z.array(system).min(1).max(8),
      /** A execução do CI que qualificou o pacote local nesses sistemas. */
      evidence: z.strictObject({
        run: z.string().regex(/^\d{6,20}$/),
        commit: z.string().regex(/^[a-f0-9]{40}$/),
      }),
    }),
    artifacts: z.array(artifact).length(SDK_RELEASE_TARGETS.length),
  })
  .superRefine((value, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message })
    const { current, retained } = value.kernelHashes
    if (retained.includes(current))
      issue(['kernelHashes', 'retained'], 'o kernel atual não é retido')
    if (new Set(retained).size !== retained.length)
      issue(['kernelHashes', 'retained'], 'kernel retido repetido')
    if (value.lock.wasmHash !== current) issue(['lock', 'wasmHash'], 'o kernel atual é o do lock')
    for (const [key, own] of [
      ['room', value.protocolVersion],
      ['local', value.localProtocolVersion],
    ] as const) {
      const accepted = value.acceptedProtocolVersions[key]
      if (!accepted.includes(own))
        issue(['acceptedProtocolVersions', key], 'o protocolo atual é aceito')
      if (new Set(accepted).size !== accepted.length)
        issue(['acceptedProtocolVersions', key], 'protocolo repetido')
    }
    const { minimum, qualified } = value.requirements.python
    if (!qualified.includes(minimum))
      issue(['requirements', 'python', 'minimum'], 'a versão mínima precisa ter sido qualificada')
    const targets = value.artifacts.map((item) => item.target)
    for (const target of SDK_RELEASE_TARGETS)
      if (targets.filter((item) => item === target).length !== 1)
        issue(['artifacts'], `um artefato ${target}`)
    if (new Set(value.artifacts.map((item) => item.url)).size !== value.artifacts.length)
      issue(['artifacts'], 'caminhos repetidos')
    if (value.previous && compareSemver(value.previous.version, value.version) >= 0)
      issue(['previous', 'version'], 'o anterior é mais antigo')
  })

export type SdkReleaseManifest = z.infer<typeof SdkReleaseManifestSchema>

export class SdkReleaseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SdkReleaseError'
  }
}

export function parseSdkReleaseManifest(raw: unknown): SdkReleaseManifest {
  const parsed = SdkReleaseManifestSchema.safeParse(raw)
  if (!parsed.success)
    throw new SdkReleaseError(
      `Manifesto do lançamento do Multiplayer inválido: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || '$'} (${issue.message})`)
        .join('; ')}`,
    )
  return parsed.data
}

export function compareSemver(left: string, right: string): number {
  const a = left.split('.').map(Number)
  const b = right.split('.').map(Number)
  for (let index = 0; index < 3; index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0)
    if (difference !== 0) return Math.sign(difference)
  }
  return 0
}

/** Onde um kernel está neste lançamento: o atual, um retido ou nenhum dos dois. */
export function kernelStanding(
  manifest: Pick<SdkReleaseManifest, 'kernelHashes'>,
  hash: string,
): 'current' | 'retained' | null {
  if (hash === manifest.kernelHashes.current) return 'current'
  return manifest.kernelHashes.retained.includes(hash) ? 'retained' : null
}

/** Os kernels que o app serve neste lançamento: o atual primeiro, depois os retidos. */
export function servedKernelHashes(manifest: Pick<SdkReleaseManifest, 'kernelHashes'>): string[] {
  return [manifest.kernelHashes.current, ...manifest.kernelHashes.retained]
}

/**
 * A política N/N-1. Devolve o que impede `next` de suceder `previous` (vazio quando pode):
 * - versão maior e `next.previous` apontando exatamente para `previous` (versão, protocolos,
 *   kernel e o SHA-256 do manifesto anterior);
 * - os protocolos de N-1 continuam aceitos em N (uma página ou um pacote de N-1 ainda conversa);
 * - o kernel atual de N-1 é o atual ou um retido de N (a página aberta antes da atualização ainda
 *   carrega o kernel dela).
 */
export function releaseSuccessionProblems(
  previous: SdkReleaseManifest,
  previousManifestSha256: string,
  next: SdkReleaseManifest,
): string[] {
  const problems: string[] = []
  if (compareSemver(next.version, previous.version) <= 0)
    problems.push(`a versão ${next.version} precisa ser maior que ${previous.version}`)
  const link = next.previous
  if (!link) problems.push(`${next.version} não aponta para o lançamento anterior`)
  else {
    if (link.version !== previous.version)
      problems.push(`${next.version} aponta para ${link.version}, não para ${previous.version}`)
    if (link.protocolVersion !== previous.protocolVersion)
      problems.push('o protocolo da sala do lançamento anterior não confere')
    if (link.localProtocolVersion !== previous.localProtocolVersion)
      problems.push('o protocolo do pacote local do lançamento anterior não confere')
    if (link.kernelHash !== previous.kernelHashes.current)
      problems.push('o kernel do lançamento anterior não confere')
    if (link.manifestSha256 !== previousManifestSha256)
      problems.push('o manifesto do lançamento anterior mudou depois de lançado')
  }
  if (!next.acceptedProtocolVersions.room.includes(previous.protocolVersion))
    problems.push(`o protocolo da sala ${previous.protocolVersion} (N-1) deixou de ser aceito`)
  if (!next.acceptedProtocolVersions.local.includes(previous.localProtocolVersion))
    problems.push(
      `o protocolo do pacote local ${previous.localProtocolVersion} (N-1) deixou de ser aceito`,
    )
  if (kernelStanding(next, previous.kernelHashes.current) === null)
    problems.push(
      `o kernel ${previous.kernelHashes.current.slice(0, 12)} (N-1) não é atual nem retido`,
    )
  return problems
}
