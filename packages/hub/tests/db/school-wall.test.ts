import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { SchoolWallHubPost } from '@sistemazero/core/institutions'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { ValidationError } from '../../src/domain/shared/errors'
import {
  SchoolWallAlreadyDecidedError,
  SchoolWallPostNotFoundError,
  SchoolWallRequestConflictError,
  SchoolWallSourceChangedError,
} from '../../src/domain/space/school-wall'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleSchoolWallRepository } from '../../src/infrastructure/persistence/drizzle/school-wall.repository'

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola no PostgreSQL de verdade. A migration oficial
 * `0036_school_wall_posts`, um envio vivo por jogo, a versão nova que substitui, o envio ao mesmo
 * tempo, o filtro da escola e dos autores (a autoridade que o serviço das escolas manda), a busca
 * literal, o cursor, a decisão presa à revisão e à impressão e os CHECKs. Opt-in
 * (`TEST_DATABASE_URL`, banco local descartável); pulado não prova o SQL.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const MIGRATIONS = path.join(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
const FP = `v2:${'a'.repeat(64)}`
const FP2 = `v2:${'b'.repeat(64)}`

/** A operação precisa falhar com o erro esperado (sem `expect(promise).rejects`, que pendura). */
async function failure(run: () => PromiseLike<unknown>): Promise<unknown> {
  try {
    await run()
  } catch (error) {
    return error
  }
  return null
}

describe.skipIf(!databaseUrl)('mural da escola no hub (PostgreSQL)', () => {
  let connection: DbConnection
  let walls: DrizzleSchoolWallRepository
  let clock = Date.parse('2026-12-06T12:00:00.000Z')
  const now = () => {
    clock += 1_000
    return new Date(clock)
  }
  const school = randomUUID()
  const otherSchool = randomUUID()
  const klass = randomUUID()
  const lesson = randomUUID()
  const teacher = randomUUID()

  function submitInput(patch: Partial<Parameters<DrizzleSchoolWallRepository['submit']>[0]>) {
    return {
      id: randomUUID(),
      institutionId: school,
      profileId: randomUUID(),
      classId: klass,
      lessonId: lesson,
      blockId: randomUUID(),
      revision: 1,
      contentFingerprint: FP,
      title: 'O farol que pisca',
      requestId: randomUUID(),
      now: now(),
      ...patch,
    }
  }

  beforeAll(async () => {
    const url = new URL(databaseUrl as string)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Use a dedicated loopback test database')
    connection = createDbConnection(databaseUrl as string, { max: 6 })
    await migrate(connection.db, {
      migrationsFolder: MIGRATIONS,
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
    walls = new DrizzleSchoolWallRepository(connection.db)
  }, 60_000)

  afterAll(async () => {
    if (!connection) return
    await connection.sql`delete from hub.school_wall_posts where institution_id in (${school}, ${otherSchool})`
    await connection.close()
  })

  test('um envio vivo por jogo: repetir devolve o mesmo, a versão nova substitui', async () => {
    const ana = randomUUID()
    const block = randomUUID()
    const firstInput = submitInput({ profileId: ana, blockId: block })
    const first = await walls.submit(firstInput)
    expect(first.created).toBe(true)
    expect(first.post.status).toBe('esperando')
    // O mesmo pedido: o mesmo envio.
    const again = await walls.submit({ ...firstInput, id: randomUUID(), now: now() })
    expect(again.created).toBe(false)
    expect(again.post.id).toBe(first.post.id)
    // A mesma versão num pedido novo, ainda viva: o mesmo envio.
    const sameVersion = await walls.submit(submitInput({ profileId: ana, blockId: block }))
    expect(sameVersion.post.id).toBe(first.post.id)
    // O mesmo pedido com outro jogo: conflito.
    const conflict = await failure(() =>
      walls.submit({ ...firstInput, id: randomUUID(), blockId: randomUUID(), now: now() }),
    )
    expect(conflict instanceof SchoolWallRequestConflictError).toBe(true)
    // Outra versão: o envio vivo anterior vira substituído na mesma transação.
    const next = await walls.submit(
      submitInput({ profileId: ana, blockId: block, revision: 2, contentFingerprint: FP2 }),
    )
    expect(next.created).toBe(true)
    const rows = await connection.sql<{ status: string; source_revision: number }[]>`
      select status, source_revision from hub.school_wall_posts
      where institution_id = ${school} and profile_id = ${ana} and block_id = ${block}
      order by created_at`
    expect(rows.map((row) => `${row.status}:${row.source_revision}`)).toEqual([
      'substituido:1',
      'esperando:2',
    ])
  })

  test('dois envios do mesmo jogo ao mesmo tempo: um vence, nenhum vivo a mais', async () => {
    const bruno = randomUUID()
    const block = randomUUID()
    const results = await Promise.allSettled([
      walls.submit(submitInput({ profileId: bruno, blockId: block, revision: 1 })),
      walls.submit(
        submitInput({ profileId: bruno, blockId: block, revision: 2, contentFingerprint: FP2 }),
      ),
    ])
    const rejected = results.filter((result) => result.status === 'rejected')
    for (const result of rejected)
      expect(
        (result as PromiseRejectedResult).reason instanceof SchoolWallRequestConflictError,
      ).toBe(true)
    const [row] = await connection.sql<{ live: number }[]>`
      select count(*)::int as live from hub.school_wall_posts
      where institution_id = ${school} and profile_id = ${bruno} and block_id = ${block}
        and status in ('esperando', 'aprovado')`
    expect(row?.live).toBe(1)
  })

  test('a consulta filtra pela escola e pelos autores, busca literal e cursor estável', async () => {
    const cleo = randomUUID()
    const davi = randomUUID()
    const titles = ['Pizzaria 100% do Enzo', 'A nave que desvia', 'Pizzaria das frações']
    for (const title of titles)
      await walls.submit(submitInput({ profileId: cleo, title, blockId: randomUUID() }))
    await walls.submit(submitInput({ profileId: davi, title: 'Fora do alcance' }))
    await walls.submit(
      submitInput({ institutionId: otherSchool, profileId: cleo, title: 'Outra escola' }),
    )
    const mine = await walls.query({
      institutionId: school,
      authors: [cleo],
      statuses: ['esperando'],
      limit: 10,
    })
    expect(mine.items.map((post) => post.title)).toEqual([...titles].reverse())
    expect(mine.items.every((post) => post.institutionId === school)).toBe(true)
    // `%` é literal: só o título que tem "100%".
    const literal = await walls.query({
      institutionId: school,
      authors: [cleo, davi],
      statuses: ['esperando'],
      q: '100%',
      limit: 10,
    })
    expect(literal.items.map((post) => post.title)).toEqual(['Pizzaria 100% do Enzo'])
    // Duas páginas sem repetir nem pular.
    const first = await walls.query({
      institutionId: school,
      authors: [cleo],
      statuses: ['esperando'],
      limit: 2,
    })
    expect(first.items.length).toBe(2)
    expect(first.nextCursor).not.toBeNull()
    const second = await walls.query({
      institutionId: school,
      authors: [cleo],
      statuses: ['esperando'],
      limit: 2,
      cursor: first.nextCursor ?? undefined,
    })
    expect(second.items.map((post) => post.title)).toEqual(titles.slice(0, 1))
    expect(second.nextCursor).toBeNull()
    // Sem autores ou sem situação: nada.
    expect(
      (await walls.query({ institutionId: school, authors: [], statuses: ['esperando'], limit: 5 }))
        .items.length,
    ).toBe(0)
  })

  test('revisão do C4: o cursor torto nunca vira "sem cursor"', async () => {
    const error = await failure(() =>
      walls.query({
        institutionId: school,
        authors: [randomUUID()],
        statuses: ['esperando'],
        limit: 5,
        cursor: 'torto',
      }),
    )
    expect(error instanceof ValidationError).toBe(true)
  })

  test('revisão do C4: "Meus" traz só o envio mais novo de cada jogo, sem repetir nem pular nas páginas', async () => {
    const gil = randomUUID()
    const own = ['esperando', 'aprovado', 'recusado', 'retirado'] as const
    const decide = (
      postId: string,
      decision: 'aprovar' | 'recusar' | 'retirar',
      reason: string | null,
      revision = 1,
      fp = FP,
    ) =>
      walls.decide({
        institutionId: school,
        postId,
        authors: [gil],
        decision,
        revision,
        contentFingerprint: fp,
        reason,
        actor: { accountId: teacher, role: 'professor' },
        now: now(),
      })
    // Jogo 1: recusado, depois mandado de novo (esperando). Só o novo aparece.
    const game1 = randomUUID()
    const old1 = await walls.submit(submitInput({ profileId: gil, blockId: game1 }))
    await decide(old1.post.id, 'recusar', 'Falta o placar.')
    const new1 = await walls.submit(
      submitInput({ profileId: gil, blockId: game1, revision: 2, contentFingerprint: FP2 }),
    )
    // Jogo 2: aprovado, tirado do mural, depois recusado de novo numa versão nova: a recusa mais
    // nova aparece com o motivo dela.
    const game2 = randomUUID()
    const old2 = await walls.submit(submitInput({ profileId: gil, blockId: game2 }))
    await decide(old2.post.id, 'aprovar', null)
    await decide(old2.post.id, 'retirar', 'Saiu.')
    const new2 = await walls.submit(
      submitInput({ profileId: gil, blockId: game2, revision: 2, contentFingerprint: FP2 }),
    )
    await decide(new2.post.id, 'recusar', 'Ainda falta o fim.', 2, FP2)
    // Jogo 3: recusado e depois cancelado numa versão nova: o jogo some de "Meus".
    const game3 = randomUUID()
    const old3 = await walls.submit(submitInput({ profileId: gil, blockId: game3 }))
    await decide(old3.post.id, 'recusar', null)
    const new3 = await walls.submit(
      submitInput({ profileId: gil, blockId: game3, revision: 2, contentFingerprint: FP2 }),
    )
    await walls.withdraw({
      institutionId: school,
      postId: new3.post.id,
      profileId: gil,
      now: now(),
    })
    // Jogo 4: só um envio recusado.
    const game4 = randomUUID()
    const only4 = await walls.submit(submitInput({ profileId: gil, blockId: game4 }))
    await decide(only4.post.id, 'recusar', 'Mostra o nome.')

    const all = await walls.query({
      institutionId: school,
      authors: [gil],
      statuses: [...own],
      limit: 20,
      latestPerGame: true,
    })
    expect(all.items.map((post) => post.id)).toEqual([only4.post.id, new2.post.id, new1.post.id])
    expect(all.items.map((post) => `${post.status}:${post.reason}`)).toEqual([
      'recusado:Mostra o nome.',
      'recusado:Ainda falta o fim.',
      'esperando:null',
    ])
    // Sem o filtro, as linhas velhas estão lá (o filtro é da aba "Meus", não um apagão).
    const raw = await walls.query({
      institutionId: school,
      authors: [gil],
      statuses: [...own],
      limit: 20,
    })
    expect(raw.items.length).toBe(6)
    // Página de um em um: os mesmos três, na mesma ordem, sem repetir nem pular.
    const seen: string[] = []
    let cursor: string | undefined
    for (let round = 0; round < 5; round += 1) {
      const page = await walls.query({
        institutionId: school,
        authors: [gil],
        statuses: [...own],
        limit: 1,
        latestPerGame: true,
        ...(cursor ? { cursor } : {}),
      })
      seen.push(...page.items.map((post) => post.id))
      if (!page.nextCursor) break
      cursor = page.nextCursor
    }
    expect(seen).toEqual(all.items.map((post) => post.id))
  })

  test('revisão do C4: a conta exata por autor tem o mesmo filtro da consulta', async () => {
    const hana = randomUUID()
    const ivo = randomUUID()
    const outsider = randomUUID()
    for (let index = 0; index < 3; index += 1)
      await walls.submit(submitInput({ profileId: hana, blockId: randomUUID() }))
    await walls.submit(submitInput({ profileId: ivo }))
    const ivoApproved = await walls.submit(submitInput({ profileId: ivo }))
    await walls.decide({
      institutionId: school,
      postId: ivoApproved.post.id,
      authors: [ivo],
      decision: 'aprovar',
      revision: 1,
      contentFingerprint: FP,
      reason: null,
      actor: { accountId: teacher, role: 'professor' },
      now: now(),
    })
    await walls.submit(submitInput({ profileId: outsider }))
    await walls.submit(submitInput({ institutionId: otherSchool, profileId: hana }))
    const counted = await walls.count({
      institutionId: school,
      authors: [hana, ivo],
      statuses: ['esperando'],
    })
    expect([...counted.counts].sort((a, b) => a.profileId.localeCompare(b.profileId))).toEqual(
      [
        { profileId: hana, count: 3 },
        { profileId: ivo, count: 1 },
      ].sort((a, b) => a.profileId.localeCompare(b.profileId)),
    )
    // A conta bate com a consulta, linha a linha (a mesma escola, os mesmos autores e situações).
    const listed = await walls.query({
      institutionId: school,
      authors: [hana, ivo],
      statuses: ['esperando'],
      limit: 100,
    })
    expect(listed.items.length).toBe(4)
    expect(
      (await walls.count({ institutionId: school, authors: [], statuses: ['esperando'] })).counts,
    ).toEqual([])
    expect(
      (await walls.count({ institutionId: school, authors: [ivo], statuses: ['aprovado'] })).counts,
    ).toEqual([{ profileId: ivo, count: 1 }])
  })

  test('a decisão presa à revisão e à impressão, e só para quem a autoridade alcança', async () => {
    const eva = randomUUID()
    const { post } = await walls.submit(submitInput({ profileId: eva, revision: 3 }))
    const decide = {
      institutionId: school,
      postId: post.id,
      authors: [eva],
      decision: 'aprovar' as const,
      revision: 3,
      contentFingerprint: FP,
      reason: null,
      actor: { accountId: teacher, role: 'professor' as const },
      now: now(),
    }
    expect(
      (await failure(() => walls.decide({ ...decide, revision: 4 }))) instanceof
        SchoolWallSourceChangedError,
    ).toBe(true)
    expect(
      (await failure(() => walls.decide({ ...decide, contentFingerprint: FP2 }))) instanceof
        SchoolWallSourceChangedError,
    ).toBe(true)
    expect(
      (await failure(() => walls.decide({ ...decide, authors: [randomUUID()] }))) instanceof
        SchoolWallPostNotFoundError,
    ).toBe(true)
    expect(
      (await failure(() => walls.decide({ ...decide, institutionId: otherSchool }))) instanceof
        SchoolWallPostNotFoundError,
    ).toBe(true)
    const approved = await walls.decide(decide)
    expect(approved.status).toBe('aprovado')
    expect(approved.decidedByAccountId).toBe(teacher)
    expect(approved.decidedRole).toBe('professor')
    // Repetir a mesma decisão: o mesmo envio (resposta perdida).
    const repeated = await walls.decide({ ...decide, now: now() })
    expect(repeated.decidedAt).toBe(approved.decidedAt)
    // Já aprovado: não aprovar não vale; tirar do mural vale, com o motivo.
    expect(
      (await failure(() => walls.decide({ ...decide, decision: 'recusar', now: now() }))) instanceof
        SchoolWallAlreadyDecidedError,
    ).toBe(true)
    const removed = await walls.decide({
      ...decide,
      decision: 'retirar',
      reason: 'O jogo mostra o nome de um colega.',
      actor: { accountId: randomUUID(), role: 'coordenacao' },
      now: now(),
    })
    expect(removed.status).toBe('retirado')
    expect(removed.reason).toBe('O jogo mostra o nome de um colega.')
    expect(
      (await failure(() =>
        walls.withdraw({ institutionId: school, postId: post.id, profileId: eva, now: now() }),
      )) instanceof SchoolWallAlreadyDecidedError,
    ).toBe(true)
  })

  test('o aluno tira o próprio envio; outro perfil não alcança', async () => {
    const fred = randomUUID()
    const { post } = await walls.submit(submitInput({ profileId: fred }))
    expect(
      (await failure(() =>
        walls.withdraw({
          institutionId: school,
          postId: post.id,
          profileId: randomUUID(),
          now: now(),
        }),
      )) instanceof SchoolWallPostNotFoundError,
    ).toBe(true)
    const cancelled = await walls.withdraw({
      institutionId: school,
      postId: post.id,
      profileId: fred,
      now: now(),
    })
    expect(cancelled.status).toBe('cancelado')
    const again = await walls.withdraw({
      institutionId: school,
      postId: post.id,
      profileId: fred,
      now: now(),
    })
    expect(again.updatedAt).toBe(cancelled.updatedAt)
    // Cancelado não volta a ser vivo: o jogo pode ser mandado de novo.
    const resent = await walls.submit(submitInput({ profileId: fred, blockId: post.blockId }))
    expect(resent.created).toBe(true)
  })

  test('os CHECKs: decisão sem quem, motivo na aprovação e impressão torta são recusados', async () => {
    const insert = (status: string, decided: boolean, reason: string | null, fp = FP) =>
      connection.sql`
        insert into hub.school_wall_posts (id, institution_id, profile_id, class_id, lesson_id,
          block_id, source_revision, source_fingerprint, title, status, reason, request_id,
          decided_by_account_id, decided_role, decided_at, created_at, updated_at)
        values (${randomUUID()}, ${school}, ${randomUUID()}, ${klass}, ${lesson}, ${randomUUID()},
          1, ${fp}, 'Jogo', ${status}, ${reason}, ${randomUUID()},
          ${decided ? teacher : null}, ${decided ? 'professor' : null},
          ${decided ? new Date().toISOString() : null}, now(), now())`
    expect((await failure(() => insert('aprovado', false, null))) !== null).toBe(true)
    expect((await failure(() => insert('esperando', true, null))) !== null).toBe(true)
    expect((await failure(() => insert('aprovado', true, 'motivo'))) !== null).toBe(true)
    expect((await failure(() => insert('esperando', false, null, 'v2:torta'))) !== null).toBe(true)
    expect((await failure(() => insert('publicado', false, null))) !== null).toBe(true)
    // O que vale passa.
    expect(await failure(() => insert('recusado', true, 'Falta terminar.'))).toBeNull()
  })

  test('revisão final: do zero, as CHECKs da origem escolar ficam validadas (0034, 0035 e 0037)', async () => {
    const rows = await connection.sql<{ conname: string; convalidated: boolean }[]>`
      select c.conname, c.convalidated from pg_constraint c
      join pg_namespace n on n.oid = c.connamespace
      where n.nspname = 'hub' and c.contype = 'c' and c.conname in (
        'general_content_subjects_owner_ck', 'general_moderation_seen_owner_ck',
        'learning_publication_subjects_owner_ck', 'mutes_bans_subject_ck',
        'reactions_subject_ck', 'read_state_subject_ck', 'showcase_deliveries_origin_ck')
      order by c.conname`
    expect(rows.map((row) => [row.conname, row.convalidated])).toEqual([
      ['general_content_subjects_owner_ck', true],
      ['general_moderation_seen_owner_ck', true],
      ['learning_publication_subjects_owner_ck', true],
      ['mutes_bans_subject_ck', true],
      ['reactions_subject_ck', true],
      ['read_state_subject_ck', true],
      ['showcase_deliveries_origin_ck', true],
    ])
    // Nenhuma CHECK do Hub ficou sem validar.
    const pending = await connection.sql<{ conname: string }[]>`
      select c.conname from pg_constraint c join pg_namespace n on n.oid = c.connamespace
      where n.nspname = 'hub' and c.contype = 'c' and not c.convalidated`
    expect(pending.map((row) => row.conname)).toEqual([])
  })

  test('as linhas devolvidas têm a forma do core (instantes com microssegundos)', async () => {
    const { post } = await walls.submit(submitInput({}))
    const parsed: SchoolWallHubPost = post
    expect(/\.\d{6}Z$/.test(parsed.createdAt)).toBe(true)
    expect(parsed.decidedAt).toBeNull()
  })
})
