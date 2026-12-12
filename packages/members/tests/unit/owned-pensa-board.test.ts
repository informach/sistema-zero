import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { PensaBoardService } from '../../src/application/pensa/board.service'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import type { PensaBoardRepository } from '../../src/domain/ports/pensa-board-repository.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

test('titular usa apresentação adulta, mantém P/criador e lê o quadro sem licença de edição', async () => {
  const clock = () => new Date('2027-04-01T12:00:00.000Z')
  const source = freeToolActorFixture({ clock, kind: 'owned_learner_profile', adultSelf: true })
  let licensed = true
  const operations: string[] = []
  const observe = (context: Parameters<PensaBoardRepository['list']>[0], operation: string) => {
    context.assertCurrent()
    expect(context.identity).toEqual(source.identity)
    expect(context.storage.kind).toBe('owned_learner_profile')
    operations.push(operation)
  }
  const unexpected = async (): Promise<never> => {
    throw new Error('Porta não usada nesta prova.')
  }
  const store: PensaBoardRepository = {
    page: async (context) => {
      observe(context, 'page')
      return { items: [], nextCursor: null }
    },
    list: async (context) => {
      observe(context, 'list')
      return []
    },
    openQuestions: async (context) => {
      observe(context, 'questions')
      return []
    },
    get: unexpected,
    history: unexpected,
    version: unexpected,
    save: async (context, id, input) => {
      observe(context, 'save')
      return {
        conflict: false,
        board: { id, document: input.document, revision: 1, updatedAt: clock().toISOString() },
      }
    },
    delete: async (context) => {
      observe(context, 'delete')
    },
  }
  const access = new FreeToolAccessService({
    clock,
    actors: {
      resolve: async (actor) => {
        expect(actor).toEqual(source.actor)
        return source
      },
    },
    reader: {
      read: async () => ({
        mode: 'editor',
        licenseOwned: licensed,
        journeyAllowed: true,
        dailyLimitReached: false,
        nextChangeAt: null,
        observationHash: 'a'.repeat(64),
      }),
    },
    subjects: {
      assertSubject: async (context) => {
        expect(context.identity).toEqual(source.identity)
      },
    },
    shadow: { observeTools: () => {} },
  })
  const service = new PensaBoardService({ access, store }),
    id = randomUUID()
  await expect(service.list(source.actor, 'adult')).resolves.toEqual([])
  await expect(service.page(source.actor, 'adult', {})).resolves.toEqual({
    items: [],
    nextCursor: null,
  })
  const input = { requestId: randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
  await expect(service.save(source.actor, 'adult', id, input)).resolves.toMatchObject({
    board: { id, revision: 1 },
  })
  licensed = false
  await expect(service.list(source.actor, 'adult')).resolves.toEqual([])
  await expect(service.save(source.actor, 'adult', id, input)).rejects.toBeInstanceOf(
    AccessDeniedError,
  )
  await expect(service.delete(source.actor, 'adult', id)).resolves.toEqual({ deleted: true })
  await expect(service.list(source.actor, 'kids')).rejects.toBeInstanceOf(AccessDeniedError)
  expect(operations).toEqual(['list', 'page', 'save', 'list', 'delete'])
})
