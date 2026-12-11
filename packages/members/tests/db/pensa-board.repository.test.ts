import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { emptyPensaBoard, pensaBoardNode } from '@sistemazero/core/pensa'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePensaBoardRepository } from '../../src/infrastructure/persistence/drizzle/pensa-board.repository'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

async function refusal(work: () => Promise<unknown>, message?: string) {
  let caught: unknown
  try {
    await work()
  } catch (error) {
    caught = error
  }
  expect(caught instanceof Error).toBe(true)
  if (message) expect((caught as Error).message).toContain(message)
}

const url = accessRightsDatabaseUrl
describe.skipIf(!url)('Pensa livre: SQL privado, revisões e concorrência', () => {
  let connection: DbConnection,
    repo: DrizzlePensaBoardRepository,
    database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const accountId = crypto.randomUUID(),
    otherId = crypto.randomUUID(),
    now = new Date('2026-12-10T15:00:00Z'),
    clock = () => now
  const context = (id = accountId, generation = '2026-01-01T00:00:00.000000Z') =>
    learningCreationContextFixture({
      kind: 'adult_account',
      accountId: id,
      role: 'customer',
      authCreatedAtUTC6: generation,
      clock,
    })
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repo = new DrizzlePensaBoardRepository(connection.db, clock)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  }, 15_000)
  test('migração real: grava, repete intenção e rejeita alteração do mesmo pedido', async () => {
    const id = crypto.randomUUID(),
      input = { requestId: crypto.randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
    const saved = await repo.save(context(), id, input)
    expect(saved.board.revision).toBe(1)
    expect(await repo.save(context(), id, input)).toEqual(saved)
    let refusal: unknown
    try {
      await repo.save(context(), id, { ...input, document: { ...input.document, title: 'Mudou' } })
    } catch (error) {
      refusal = error
    }
    expect(refusal instanceof Error ? refusal.message : '').toContain('outra alteração')
    expect(await repo.history(context(), id)).toHaveLength(1)
  })
  test('dúvidas em aberto: o jsonpath traz só as Dúvidas do dono, sem as resolvidas', async () => {
    const id = crypto.randomUUID(),
      outro = crypto.randomUUID()
    const doc = {
      ...emptyPensaBoard(),
      title: 'Mapa do jogo',
      nodes: [
        { ...pensaBoardNode('text'), role: 'question' as const, text: 'Sobe em parede?' },
        { ...pensaBoardNode('text'), role: 'question' as const, text: 'Feita', resolved: true },
        { ...pensaBoardNode('text'), role: 'idea' as const, text: 'Ideia' },
      ],
    }
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: doc,
    })
    await repo.save(context(otherId), outro, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: doc,
    })
    const abertas = await repo.openQuestions(context())
    expect(abertas.filter((item) => item.boardId === id).map((item) => item.text)).toEqual([
      'Sobe em parede?',
    ])
    expect(abertas.some((item) => item.boardId === outro)).toBe(false)
  })
  test('duas janelas: só uma escrita vence, a outra recebe o documento atual sem perder a edição local', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    const command = (title: string) => ({
      requestId: crypto.randomUUID(),
      baseRevision: 1,
      document: { ...emptyPensaBoard(), title, nodes: [pensaBoardNode('text')] },
    })
    const results = await Promise.all([
      repo.save(context(), id, command('A')),
      repo.save(context(), id, command('B')),
    ])
    expect(results.filter((r) => r.conflict)).toHaveLength(1)
    expect((await repo.get(context(), id)).revision).toBe(2)
    expect(await repo.history(context(), id)).toHaveLength(2)
  })
  test('dono e geração fazem parte da leitura; ID conhecido não revela conteúdo', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    await refusal(() => repo.get(context(otherId), id), 'não está disponível')
    await refusal(
      () => repo.get(context(accountId, '2026-02-01T00:00:00.000000Z'), id),
      'não está disponível',
    )
  })
  test('restauração é uma nova revisão, preserva histórico e mantém apenas 20 versões', async () => {
    const id = crypto.randomUUID()
    let revision = 0
    for (let i = 0; i < 22; i++) {
      const result = await repo.save(context(), id, {
        requestId: crypto.randomUUID(),
        baseRevision: revision,
        document: { ...emptyPensaBoard(), title: `Ideia ${i}` },
      })
      revision = result.board.revision
    }
    const versions = await repo.history(context(), id)
    expect(versions).toHaveLength(20)
    const old = versions.at(-1)!
    const restored = await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: revision,
      document: (await repo.version(context(), id, old.revision)).document,
    })
    expect(restored.board.revision).toBe(23)
    expect(restored.board.document.title).toBe(old.title)
  })
  test('apagar limpa imagens e versões; pedido atrasado não ressuscita o quadro', async () => {
    const id = crypto.randomUUID()
    await repo.save(context(), id, {
      requestId: crypto.randomUUID(),
      baseRevision: 0,
      document: emptyPensaBoard(),
    })
    await repo.delete(context(), id)
    await refusal(
      () =>
        repo.save(context(), id, {
          requestId: crypto.randomUUID(),
          baseRevision: 0,
          document: emptyPensaBoard(),
        }),
      'não está disponível',
    )
    const [row] =
      await connection.sql`select count(*)::int as count from members.pensa_board_versions where board_id=${id}::uuid`
    expect(row?.count).toBe(0)
  })
  test('a cerca de exclusão da conta recusa escrita atrasada', async () => {
    await connection.sql`insert into members.account_deletion_fences(account_id,created_at)values(${otherId}::uuid,now())`
    await refusal(() =>
      repo.save(context(otherId), crypto.randomUUID(), {
        requestId: crypto.randomUUID(),
        baseRevision: 0,
        document: emptyPensaBoard(),
      }),
    )
  })
})
