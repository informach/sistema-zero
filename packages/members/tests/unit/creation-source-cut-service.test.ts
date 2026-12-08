/**
 * Virada das criações: o serviço do corte (`CreationSourceCutService`) com o Auth sintético e os
 * repositórios falsos, sem banco. A página da administração serve todas as administradoras com
 * uma instância só: a autoridade reaproveitada é da mesma pessoa e da mesma sessão.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CreationSourceCutService } from '../../src/application/creations/creation-source-cut.service'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'

const NOW = Date.parse('2026-12-08T12:00:00.000Z')
const createdAt = '2025-02-01T10:00:00.654321Z'
type Actor = { userId: string; sessionId: string }
const actorOf = (authority: CreationHistoryAuthorityInput): Actor => ({
  userId: authority.expectedRequest.actor.userId,
  sessionId: authority.expectedRequest.actor.sessionId,
})

function harness(imports: Partial<Record<keyof CreationHistoryImportRepository, unknown>>) {
  // O relógio parado: a janela de 2 s do Auth e o reaproveitamento (1,2 s) nunca vencem.
  const clock = () => new Date(NOW)
  const auth = creationAnchoringAuthFake({ clock })
  const service = new CreationSourceCutService({
    source: auth.identities,
    controls: {},
    cuts: {},
    classifier: {},
    imports,
    activation: {},
    clock,
  } as unknown as ConstructorParameters<typeof CreationSourceCutService>[0])
  return { auth, service }
}

describe('o serviço do corte: a autoridade é de quem pediu', () => {
  test('a mesma pessoa em outra sessão ganha outra inspeção; a mesma sessão reaproveita', async () => {
    const seen: Actor[] = []
    const h = harness({
      status: async (authority: CreationHistoryAuthorityInput) => {
        seen.push(actorOf(authority))
        return {}
      },
    })
    const first = { userId: randomUUID(), sessionId: randomUUID() }
    const otherSession = { userId: first.userId, sessionId: randomUUID() }
    h.auth.add({ kind: 'adult', id: first.userId, createdAt })
    const cutId = randomUUID()
    await h.service.status(first, cutId)
    await h.service.status(first, cutId)
    expect(h.auth.calls.inspections).toHaveLength(1)
    await h.service.status(otherSession, cutId)
    expect(h.auth.calls.inspections).toHaveLength(2)
    expect(seen).toEqual([first, first, otherSession])
  })

  test('duas administradoras no mesmo sujeito, dentro da janela, ganham inspeções separadas', async () => {
    const a = { userId: randomUUID(), sessionId: randomUUID() }
    const b = { userId: randomUUID(), sessionId: randomUUID() }
    const kid = randomUUID()
    const item = {
      key: { userId: kid, physicalAudience: 'kids' },
      keyHash: 'a'.repeat(64),
      itemHash: 'b'.repeat(64),
      snapshot: { classification: { state: 'needs_resolution', reason: 'unclassified' } },
    }
    // A ordem que reaproveitava a autoridade da outra: B lista os itens (a última inspeção passa a
    // ser a de B), A inspeciona o sujeito e lê a chave, e só então B lê a mesma chave.
    const bListed = Promise.withResolvers<void>()
    const aRead = Promise.withResolvers<void>()
    const reads: Actor[] = []
    const h = harness({
      listCutItems: async (authority: CreationHistoryAuthorityInput) => {
        if (actorOf(authority).userId === a.userId) await bListed.promise
        else {
          bListed.resolve()
          await aRead.promise
        }
        return [item]
      },
      keyState: async (authority: CreationHistoryAuthorityInput) => {
        const actor = actorOf(authority)
        reads.push(actor)
        if (actor.userId === a.userId) aRead.resolve()
        return { state: 'committed' }
      },
    })
    h.auth.add(
      { kind: 'adult', id: a.userId, createdAt },
      { kind: 'adult', id: b.userId, createdAt },
      { kind: 'profile', id: kid, creator: randomUUID(), createdAt },
    )
    const cutId = randomUUID()
    const [ofA, ofB] = await Promise.all([
      h.service.import(a, { run: randomUUID(), cutId, apply: false }),
      h.service.import(b, { run: randomUUID(), cutId, apply: false }),
    ])
    expect([ofA.committed, ofB.committed]).toEqual([1, 1])
    // Cada leitura da chave levou a autoridade (e o ator do recibo) de quem pediu.
    expect(reads).toEqual([a, b])
    // A lista de cada uma e o sujeito de cada uma: quatro inspeções, nenhuma emprestada.
    expect(h.auth.calls.inspections).toHaveLength(4)
  })
})
