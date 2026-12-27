import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import {
  type CapacityCertificate,
  type CapacityScope,
  CERTIFIED_CAPACITY,
  certificateScopeDrift,
  resolveActiveCapacity,
} from '../../src/application/operations/capacity-policy'
import { KERNEL_PROCESSES_PER_NODE } from '../../src/infrastructure/simulation/process-pool'

/**
 * MP-60: o certificado de carga (MP-58) vale só para o kernel, os limites do serviço e a
 * infraestrutura que foram medidos. Mudou qualquer um, o certificado antigo deixa de valer e o CI
 * reprova até a carga ser certificada de novo.
 */
const railwayDefinition = JSON.parse(
  readFileSync(
    new URL('../../../../.railway/staging-services/multiplayer.json', import.meta.url),
    'utf8',
  ),
) as {
  replicas?: number
  deploy: { limitOverride?: { containers?: { cpu?: number | null; memoryBytes?: number | null } } }
}

/** O que esta revisão do repositório implanta: o kernel versionado, o pool e o Railway declarado. */
const currentScope: CapacityScope = {
  kernelSha256: COMMITTED_KERNEL_HASH,
  kernelProcessesPerNode: KERNEL_PROCESSES_PER_NODE,
  replicas: railwayDefinition.replicas ?? 1,
  containerLimits: {
    cpu: railwayDefinition.deploy.limitOverride?.containers?.cpu ?? null,
    memoryBytes: railwayDefinition.deploy.limitOverride?.containers?.memoryBytes ?? null,
  },
}

const certificate = (scope: CapacityScope): CapacityCertificate => ({
  sustainableRooms: 30,
  certifiedOn: '2026-12-27',
  evidence: 'run de exemplo',
  scope,
})

describe('MP-60: o certificado de carga identifica o que foi certificado', () => {
  test('o certificado desta versão é o do kernel, dos limites e da infraestrutura de hoje', () => {
    // Sem certificado, vale o teto provisório (nada a conferir); com certificado, nada pode ter mudado.
    if (CERTIFIED_CAPACITY)
      expect(certificateScopeDrift(CERTIFIED_CAPACITY.scope, currentScope)).toEqual([])
    else
      expect(resolveActiveCapacity({ configured: undefined, certificate: null }).basis).toBe(
        'provisional',
      )
  })

  test('mudar o kernel, os processos, as réplicas ou os limites do contêiner invalida o certificado', () => {
    const certified = certificate(currentScope)
    expect(certificateScopeDrift(certified.scope, currentScope)).toEqual([])
    expect(
      certificateScopeDrift(certified.scope, { ...currentScope, kernelSha256: 'f'.repeat(64) }),
    ).toEqual(['kernelSha256'])
    expect(
      certificateScopeDrift(certified.scope, {
        ...currentScope,
        kernelProcessesPerNode: currentScope.kernelProcessesPerNode + 1,
      }),
    ).toEqual(['kernelProcessesPerNode'])
    expect(
      certificateScopeDrift(certified.scope, {
        ...currentScope,
        replicas: currentScope.replicas + 1,
      }),
    ).toEqual(['replicas'])
    expect(
      certificateScopeDrift(certified.scope, {
        ...currentScope,
        containerLimits: { cpu: 8, memoryBytes: 8 * 1024 ** 3 },
      }),
    ).toEqual(['containerLimits'])
  })
})
