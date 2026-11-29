import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import type { EntitlementRepository } from '../../src/domain/ports/entitlement-repository.port'
import { InMemoryParentControlsRepository } from '../fakes/parent-controls-in-memory'

// Lote 17 (regra adotada 71): a chave dos pais do Clube no access-check, direto no serviço. A rota
// (com o DTO) está em `tests/integration/access-check.test.ts`.

const clock = () => new Date('2026-11-29T12:00:00Z')

/** Conta sem matrícula: o que importa aqui é só a chave dos pais. */
const noEntitlements = {
  listActiveByUser: async () => [],
} as unknown as EntitlementRepository

function build() {
  const repo = new InMemoryParentControlsRepository()
  const service = new AccessCheckService(
    noEntitlements,
    clock,
    new ParentControlsService(repo, clock),
  )
  return { repo, service }
}

describe('AccessCheckService.execute com profileId (lote 17)', () => {
  test('sem linha guardada, a chave vale ligada', async () => {
    const { service } = build()
    const result = await service.execute(randomUUID(), [], randomUUID())
    expect(result.clube).toBe(true)
  })

  test('a chave desligada do perfil volta false; a de outro perfil não interfere', async () => {
    const { repo, service } = build()
    const accountId = randomUUID()
    const off = randomUUID()
    const sibling = randomUUID()
    await repo.save({ userId: off, accountId }, { clube: false }, accountId, clock())
    expect((await service.execute(accountId, [], off)).clube).toBe(false)
    expect((await service.execute(accountId, [], sibling)).clube).toBe(true)
  })

  test('sem profileId, a resposta não tem o campo', async () => {
    const { service } = build()
    const result = await service.execute(randomUUID(), [])
    expect('clube' in result).toBe(false)
    expect(Object.keys(result).sort()).toEqual(
      ['communities', 'familyTier', 'fullPlan', 'grants', 'hasMaster', 'hasMasterKids'].sort(),
    )
  })

  test('falha ao ler as chaves sobe, nunca vira ligada', async () => {
    const { repo, service } = build()
    repo.failReads = true
    await expect(service.execute(randomUUID(), [], randomUUID())).rejects.toThrow()
  })

  test('sem leitor das chaves, o pedido com profileId falha (nunca responde ligada)', async () => {
    const service = new AccessCheckService(noEntitlements, clock)
    await expect(service.execute(randomUUID(), [], randomUUID())).rejects.toThrow()
    expect('clube' in (await service.execute(randomUUID(), []))).toBe(false)
  })
})
