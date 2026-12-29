import { describe, expect, test } from 'bun:test'
import {
  type CapacityNode,
  CapacityPolicy,
  NODE_MEMORY_CEILING,
  PROVISIONAL_ACTIVE_ROOMS,
  resolveActiveCapacity,
} from '../../src/application/operations/capacity-policy'

const ready: CapacityNode = { state: 'ready', roomSlots: 32, memory: null }
const policy = (activeRooms = 3) =>
  new CapacityPolicy({ activeRooms, basis: 'provisional', certifiedRooms: null })

describe('MP-54: admissão por capacidade global', () => {
  test('capacidade global esgotada recusa a sala nova com a causa', () => {
    expect(policy().admit(ready, { globalOpenRooms: 3, nodeOpenRooms: 1 })).toEqual({
      admitted: false,
      code: 'CAPACITY_REACHED',
      cause: 'global-rooms',
      utilization: 1,
      level: 'expand',
    })
    // Acima do teto (outro nó aceitou antes de a capacidade baixar): continua recusando.
    expect(policy().admit(ready, { globalOpenRooms: 5, nodeOpenRooms: 0 })).toMatchObject({
      admitted: false,
      cause: 'global-rooms',
    })
  })

  test('o nó sem lugar no pool, drenando ou sem memória recusa, cada um com a sua causa', () => {
    expect(
      policy(21).admit({ ...ready, roomSlots: 8 }, { globalOpenRooms: 8, nodeOpenRooms: 8 }),
    ).toMatchObject({ admitted: false, cause: 'node-rooms' })
    expect(
      policy(21).admit({ ...ready, state: 'draining' }, { globalOpenRooms: 0, nodeOpenRooms: 0 }),
    ).toMatchObject({ admitted: false, cause: 'node-draining' })
    const full = { usedBytes: NODE_MEMORY_CEILING * 1000, limitBytes: 1000 }
    expect(
      policy(21).admit({ ...ready, memory: full }, { globalOpenRooms: 1, nodeOpenRooms: 1 }),
    ).toMatchObject({ admitted: false, cause: 'node-memory' })
    // O nó sem pool (ainda subindo) não tem lugar nenhum.
    expect(
      policy(21).admit({ ...ready, roomSlots: 0 }, { globalOpenRooms: 0, nodeOpenRooms: 0 }),
    ).toMatchObject({ admitted: false, cause: 'node-rooms' })
  })

  test('abaixo do teto admite e diz o nível do alerta', () => {
    expect(policy(10).admit(ready, { globalOpenRooms: 0, nodeOpenRooms: 0 })).toEqual({
      admitted: true,
      utilization: 0,
      level: 'normal',
    })
    expect(policy(10).admit(ready, { globalOpenRooms: 7, nodeOpenRooms: 7 })).toMatchObject({
      admitted: true,
      level: 'investigate',
    })
    expect(policy(20).admit(ready, { globalOpenRooms: 17, nodeOpenRooms: 3 })).toMatchObject({
      admitted: true,
      level: 'limit',
    })
    const memory = { usedBytes: 899, limitBytes: 1000 }
    expect(
      policy(10).admit({ ...ready, memory }, { globalOpenRooms: 1, nodeOpenRooms: 1 }),
    ).toMatchObject({ admitted: true })
  })
})

describe('MP-54: capacidade ativa', () => {
  test('sem certificado vale o teto provisório, que a configuração só baixa', () => {
    expect(resolveActiveCapacity({ configured: undefined, certificate: null })).toEqual({
      activeRooms: PROVISIONAL_ACTIVE_ROOMS,
      basis: 'provisional',
      certifiedRooms: null,
    })
    expect(resolveActiveCapacity({ configured: 5, certificate: null }).activeRooms).toBe(5)
    expect(() =>
      resolveActiveCapacity({ configured: PROVISIONAL_ACTIVE_ROOMS + 1, certificate: null }),
    ).toThrow(/teto provisório/)
  })

  test('com certificado, no máximo 70% da carga sustentável', () => {
    const certificate = {
      sustainableRooms: 40,
      certifiedOn: '2027-01-10',
      evidence: 'MP-58',
      scope: {
        kernelSha256: 'e'.repeat(64),
        kernelProcessesPerNode: 4,
        replicas: 2,
        containerLimits: { cpu: null, memoryBytes: null },
      },
    }
    expect(resolveActiveCapacity({ configured: undefined, certificate })).toEqual({
      activeRooms: 28,
      basis: 'certified',
      certifiedRooms: 40,
    })
    expect(() => resolveActiveCapacity({ configured: 29, certificate })).toThrow(/70%/)
    expect(() =>
      resolveActiveCapacity({
        configured: undefined,
        certificate: { ...certificate, sustainableRooms: 0 },
      }),
    ).toThrow()
  })

  test('capacidade ativa precisa ser um número inteiro positivo', () => {
    expect(() => policy(0)).toThrow()
    expect(() => policy(1.5)).toThrow()
  })
})
