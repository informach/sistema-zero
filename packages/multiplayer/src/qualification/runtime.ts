import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { verifyKernelArtifact } from '@sistemazero/multiplayer-sim/abi'
import { z } from 'zod'
import { kernelSourceHash } from '../../../multiplayer-sim/scripts/build'
import { type QualificationCheck, qualifyNetwork } from './network'

export interface QualificationReport {
  platform: NodeJS.Platform
  architecture: string
  bun: string
  rust: string
  wasmHash: string
  sdk: string
  transport: string
  success: boolean
  checks: QualificationCheck[]
  dependencies: QualifiedDependency[]
}

interface QualifiedDependency {
  name: string
  version: string
  license: string
  nodeEngine: string | null
  peers: Record<string, string>
}

const packageMetadata = z.object({
  version: z.string(),
  license: z.string(),
  engines: z.record(z.string(), z.string()).optional(),
  peerDependencies: z.record(z.string(), z.string()).optional(),
})

function verifyDependency(name: string, version: string, raw: unknown): QualifiedDependency {
  const parsed = packageMetadata.safeParse(raw)
  if (!parsed.success || parsed.data.version !== version || parsed.data.license !== 'MIT') {
    throw new Error(`Versão/licença não qualificada: ${name}`)
  }
  return {
    name,
    version,
    license: parsed.data.license,
    nodeEngine: parsed.data.engines?.node ?? null,
    peers: parsed.data.peerDependencies ?? {},
  }
}

const pinned = {
  '@colyseus/core': '0.18.30',
  '@colyseus/schema': '5.0.52',
  '@colyseus/bun-websockets': '0.18.5',
  '@colyseus/redis-presence': '0.18.6',
  '@colyseus/redis-driver': '0.18.7',
}

export async function qualifyRuntime(): Promise<QualificationReport> {
  const report: QualificationReport = {
    platform: process.platform,
    architecture: process.arch,
    bun: Bun.version,
    rust: '1.100.1',
    wasmHash: '',
    sdk: '0.18.10',
    transport: '0.18.5',
    success: false,
    checks: [],
    dependencies: [],
  }
  try {
    if (Bun.version !== '1.3.11') throw new Error('Qualificação exige Bun 1.3.11.')
    const require = createRequire(import.meta.url)
    for (const [name, version] of Object.entries(pinned)) {
      const metadata: unknown = require(`${name}/package.json`)
      report.dependencies.push(verifyDependency(name, version, metadata))
    }
    const clientRequire = createRequire(
      require.resolve('@sistemazero/multiplayer-client/transport'),
    )
    const sdk: unknown = clientRequire('@colyseus/sdk/package.json')
    report.dependencies.push(verifyDependency('@colyseus/sdk', report.sdk, sdk))
    report.checks.push({
      name: 'pinned-dependencies',
      passed: true,
      details: 'Versões exatas e licenças MIT verificadas nas instalações.',
    })
    report.checks.push(...(await qualifyNetwork()))
    const root = resolve(import.meta.dir, '../../../..')
    const kernel = await readFile(resolve(root, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
    const build: unknown = JSON.parse(
      await readFile(resolve(root, '.cache/multiplayer-sim/build-report.json'), 'utf8'),
    )
    if (
      !build ||
      typeof build !== 'object' ||
      !('rust' in build) ||
      typeof build.rust !== 'string' ||
      !build.rust.startsWith('rustc 1.100.1 ') ||
      !('reproducible' in build) ||
      build.reproducible !== true ||
      !('sourceHash' in build) ||
      build.sourceHash !== (await kernelSourceHash())
    ) {
      throw new Error('Reconstrua e verifique o kernel a partir das fontes atuais.')
    }
    report.wasmHash = createHash('sha256').update(kernel).digest('hex')
    if (!('sha256' in build) || build.sha256 !== report.wasmHash)
      throw new Error('Hash do kernel divergente do build reproduzível.')
    await verifyKernelArtifact(kernel)
    report.rust = build.rust
    report.checks.push({
      name: 'kernel-reproducible',
      passed: true,
      details: 'Duas construções limpas da fonte atual com o mesmo hash.',
    })
    report.checks.push({
      name: 'kernel-abi-memory',
      passed: true,
      details: 'ABI 1, sem imports e memória fixa de 32 MiB.',
    })
    report.success = report.checks.every((check) => check.passed)
  } catch (error) {
    report.checks.push({
      name: 'qualification-failure',
      passed: false,
      details:
        error instanceof Error
          ? error.message.replace(/(?:https?|wss?|redis):\/\/\S+/g, '[endereço]')
          : 'Erro desconhecido na qualificação.',
    })
  }
  return report
}
