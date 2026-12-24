import { describe, expect, test } from 'bun:test'
import {
  compareSemver,
  kernelStanding,
  parseSdkReleaseManifest,
  releaseSuccessionProblems,
  SdkReleaseError,
  type SdkReleaseManifest,
  servedKernelHashes,
} from './sdk-release'

const hash = (char: string) => char.repeat(64)

function release(overrides: Partial<SdkReleaseManifest> = {}): SdkReleaseManifest {
  return {
    formatVersion: 1,
    version: '1.0.0',
    protocolVersion: 1,
    localProtocolVersion: 1,
    acceptedProtocolVersions: { room: [1], local: [1] },
    previous: null,
    kernelHashes: { current: hash('a'), retained: [] },
    lock: {
      compatibilityLockSha256: hash('1'),
      wasmHash: hash('a'),
      sdk: '0.18.10',
      transport: '0.18.5',
      wasmtime: '51.0.0',
      requirementsSha256: hash('2'),
      cargoLockSha256: hash('3'),
    },
    requirements: {
      python: { minimum: '3.14.2', qualified: ['3.14.2'] },
      systems: [
        {
          runner: 'ubuntu-24.04',
          os: 'linux',
          arch: 'x64',
          image: 'ubuntu24/20261215.1',
          limits: null,
        },
      ],
      evidence: { run: '51532714873', commit: hash('4').slice(0, 40) },
    },
    artifacts: [
      { target: 'navegador', url: 'navegador/sdk-1.0.0.zip', sha256: hash('5'), bytes: 10 },
      {
        target: 'pacote-local',
        url: 'pacote-local/pacote-1.0.0.zip',
        sha256: hash('6'),
        bytes: 10,
      },
    ],
    ...overrides,
  }
}

/** N a partir de N-1 pela política: o kernel novo entra e o de N-1 fica retido. */
function successor(previous: SdkReleaseManifest, previousSha: string, kernel = hash('b')) {
  return release({
    version: '1.1.0',
    previous: {
      version: previous.version,
      protocolVersion: previous.protocolVersion,
      localProtocolVersion: previous.localProtocolVersion,
      kernelHash: previous.kernelHashes.current,
      manifestSha256: previousSha,
    },
    kernelHashes: { current: kernel, retained: [previous.kernelHashes.current] },
    lock: { ...previous.lock, wasmHash: kernel },
  })
}

describe('manifesto do lançamento do SDK (MP-53)', () => {
  test('aceita o lançamento coerente e recusa campos a mais', () => {
    expect(parseSdkReleaseManifest(release()).version).toBe('1.0.0')
    expect(() => parseSdkReleaseManifest({ ...release(), segredo: 'x' })).toThrow(SdkReleaseError)
  })

  test('recusa o que não pode ser verificado ou não foi qualificado', () => {
    const cases: [string, unknown][] = [
      ['kernel atual diferente do lock', { lock: { ...release().lock, wasmHash: hash('f') } }],
      [
        'kernel atual também retido',
        { kernelHashes: { current: hash('a'), retained: [hash('a')] } },
      ],
      [
        'kernel retido repetido',
        { kernelHashes: { current: hash('a'), retained: [hash('b'), hash('b')] } },
      ],
      ['hash fora do formato', { kernelHashes: { current: 'A'.repeat(64), retained: [] } }],
      ['protocolo atual não aceito', { acceptedProtocolVersions: { room: [2], local: [1] } }],
      [
        'Python mínimo nunca testado',
        {
          requirements: {
            ...release().requirements,
            python: { minimum: '3.12.0', qualified: ['3.14.2'] },
          },
        },
      ],
      [
        'artefato com endereço',
        {
          artifacts: [
            {
              target: 'navegador',
              url: 'https://exemplo.com/sdk.zip',
              sha256: hash('5'),
              bytes: 1,
            },
            release().artifacts[1],
          ],
        },
      ],
      [
        'artefato fora da pasta',
        {
          artifacts: [
            { target: 'navegador', url: 'navegador/../../x.zip', sha256: hash('5'), bytes: 1 },
            release().artifacts[1],
          ],
        },
      ],
      [
        'dois artefatos do mesmo alvo',
        { artifacts: [release().artifacts[0], { ...release().artifacts[0], url: 'outro.zip' }] },
      ],
      [
        'anterior mais novo',
        {
          previous: {
            version: '2.0.0',
            protocolVersion: 1,
            localProtocolVersion: 1,
            kernelHash: hash('c'),
            manifestSha256: hash('d'),
          },
        },
      ],
    ]
    for (const [name, override] of cases)
      expect(
        () => parseSdkReleaseManifest({ ...release(), ...(override as object) }),
        name,
      ).toThrow(SdkReleaseError)
  })

  test('kernel atual, retido ou desconhecido', () => {
    const manifest = release({ kernelHashes: { current: hash('a'), retained: [hash('b')] } })
    expect(kernelStanding(manifest, hash('a'))).toBe('current')
    expect(kernelStanding(manifest, hash('b'))).toBe('retained')
    expect(kernelStanding(manifest, hash('c'))).toBeNull()
    expect(servedKernelHashes(manifest)).toEqual([hash('a'), hash('b')])
  })

  test('N sucede N-1 só retendo o kernel e aceitando os protocolos de N-1', () => {
    const previous = parseSdkReleaseManifest(release())
    const next = parseSdkReleaseManifest(successor(previous, hash('9')))
    expect(releaseSuccessionProblems(previous, hash('9'), next)).toEqual([])

    // Sem reter o kernel de N-1: a página aberta antes da atualização perderia o kernel.
    const dropped = { ...next, kernelHashes: { current: hash('b'), retained: [] } }
    expect(releaseSuccessionProblems(previous, hash('9'), dropped).join()).toContain(
      'não é atual nem retido',
    )
    // Protocolo novo sem aceitar o de N-1.
    const newProtocol = {
      ...next,
      protocolVersion: 2,
      acceptedProtocolVersions: { room: [2], local: [1] },
    }
    expect(releaseSuccessionProblems(previous, hash('9'), newProtocol).join()).toContain(
      'protocolo da sala 1 (N-1) deixou de ser aceito',
    )
    // Protocolo novo aceitando o de N-1: pode.
    expect(
      releaseSuccessionProblems(previous, hash('9'), {
        ...newProtocol,
        acceptedProtocolVersions: { room: [2, 1], local: [1] },
      }),
    ).toEqual([])
    // Manifesto de N-1 reescrito depois de lançado, versão que não cresce, elo para outra versão.
    expect(releaseSuccessionProblems(previous, hash('8'), next).join()).toContain(
      'mudou depois de lançado',
    )
    expect(
      releaseSuccessionProblems(previous, hash('9'), { ...next, version: '1.0.0' }).join(),
    ).toContain('precisa ser maior')
    expect(
      releaseSuccessionProblems(previous, hash('9'), {
        ...next,
        previous: { ...next.previous!, version: '0.9.0' },
      }).join(),
    ).toContain('aponta para 0.9.0')
    expect(
      releaseSuccessionProblems(previous, hash('9'), { ...next, previous: null }).join(),
    ).toContain('não aponta')
  })

  test('ordem das versões', () => {
    expect(compareSemver('1.10.0', '1.9.9')).toBe(1)
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0)
    expect(compareSemver('0.9.0', '1.0.0')).toBe(-1)
  })
})
