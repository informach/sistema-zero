import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { institutionWallSlug } from '@sistemazero/core/institutions'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { AccessResolutionService } from '../../src/application/access/access-resolution.service'
import { InstitutionWallService } from '../../src/application/institution-walls/institution-wall.service'
import { ModerationFeedbackService } from '../../src/application/moderation/feedback.service'
import { HubActorIdentityUnavailableError } from '../../src/domain/identity/hub-actor-identity'
import type {
  CreateShowcaseThreadInput,
  ListThreadsOpts,
} from '../../src/domain/ports/thread-repository.port'
import { MicroCache } from '../../src/infrastructure/cache/micro-cache'
import { DrizzleCommunityReadRepository } from '../../src/infrastructure/persistence/drizzle/community-read.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleInstitutionWallRepository } from '../../src/infrastructure/persistence/drizzle/institution-wall.repository'
import { DrizzleModerationRepository } from '../../src/infrastructure/persistence/drizzle/moderation.repository'
import {
  channels,
  comments,
  reactions,
  spaces,
  studioArtifactCleanups,
  studioPublicationReservations,
  threads,
  wallParticipants,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'
import { FakeMembersGateway } from '../fakes/in-memory'

/**
 * O mural de cada instituição no PostgreSQL de verdade (lote 17, seção 16.2): as migrations
 * `0026` e `0027` sobre um banco com o Mural já existente, a sincronização com trava e versão, a
 * troca de mural em SQL, o filtro de participantes, o `distinct author_grade` e o `removedBy`.
 * Opt-in (`TEST_DATABASE_URL`, banco local descartável); pulado não prova o SQL.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const MIGRATIONS = path.join(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
const MURAL_SLUGS = ['mural-dos-criadores', 'mural-dos-criadores-adulto', 'clube-dos-criadores']

/** O comando do banco precisa falhar (o CHECK recusa). Os objetos do driver são só "thenables". */
async function expectFailure(run: () => PromiseLike<unknown>) {
  let failed = false
  try {
    await run()
  } catch {
    failed = true
  }
  expect(failed).toBe(true)
}

describe.skipIf(!databaseUrl)('mural de cada instituição (PostgreSQL)', () => {
  let connection: DbConnection
  let walls: DrizzleInstitutionWallRepository
  let service: InstitutionWallService
  let threadRepo: DrizzleThreadRepository
  let read: DrizzleCommunityReadRepository
  const now = new Date('2026-11-29T12:00:00Z')
  let version = Date.now()

  beforeAll(async () => {
    const url = new URL(databaseUrl as string)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Use a dedicated loopback test database')
    connection = createDbConnection(databaseUrl as string, { max: 4 })
    walls = new DrizzleInstitutionWallRepository(connection.db)
    threadRepo = new DrizzleThreadRepository(connection.db)
    read = new DrizzleCommunityReadRepository(connection.db)
    service = new InstitutionWallService(
      walls,
      new AccessResolutionService(new FakeMembersGateway(), new MicroCache(0), walls),
      () => now,
      () => randomUUID(),
    )
  })
  afterAll(async () => {
    await connection?.close()
  })

  /** As migrations até a 0025 (um banco de antes do lote 17), numa cópia da pasta. */
  function migrationsUntil0025(): string {
    const dir = mkdtempSync(path.join(tmpdir(), 'hub-0025-'))
    mkdirSync(path.join(dir, 'meta'))
    const journal = JSON.parse(readFileSync(path.join(MIGRATIONS, 'meta/_journal.json'), 'utf8'))
    journal.entries = journal.entries.filter((e: { idx: number }) => e.idx <= 25)
    writeFileSync(path.join(dir, 'meta/_journal.json'), JSON.stringify(journal))
    for (const entry of journal.entries as { tag: string }[])
      copyFileSync(path.join(MIGRATIONS, `${entry.tag}.sql`), path.join(dir, `${entry.tag}.sql`))
    return dir
  }

  async function runSqlFile(name: string) {
    const text = readFileSync(path.join(MIGRATIONS, name), 'utf8')
    for (const statement of text.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
  }

  test('as migrations 0026 e 0027 sobre o Mural já existente: a marca entra e rodar de novo não quebra', async () => {
    const old = migrationsUntil0025()
    try {
      await migrate(connection.db, {
        migrationsFolder: old,
        migrationsTable: 'hub_migrations',
        migrationsSchema: 'drizzle',
      })
    } finally {
      rmSync(old, { recursive: true, force: true })
    }
    // As linhas de antes do lote (só as colunas que existiam até a 0025).
    await connection.sql`delete from hub.spaces where slug in ${connection.sql(MURAL_SLUGS)}`
    const access = { visibility: 'community_gated', courses: [], roles: [] }
    for (const [slug, audience] of [
      ['mural-dos-criadores', 'kids'],
      ['mural-dos-criadores-adulto', 'adult'],
      ['clube-dos-criadores', 'kids'],
    ] as const)
      await connection.sql`
        insert into hub.spaces (id, slug, name, audience, access_config, created_at, updated_at)
        values (${randomUUID()}, ${slug}, ${slug}, ${audience}, ${JSON.stringify(access)}::jsonb,
                ${now.toISOString()}, ${now.toISOString()})`
    await migrate(connection.db, {
      migrationsFolder: MIGRATIONS,
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
    // Banco reaproveitado (a 0027 já tinha rodado antes destas linhas): a mesma 0027 à mão.
    await runSqlFile('0027_walls_mark.sql')
    // Idempotentes: rodar de novo não quebra nem muda nada.
    await runSqlFile('0026_institution_walls.sql')
    await runSqlFile('0027_walls_mark.sql')
    await runSqlFile('0028_comment_move_source.sql')
    const marked = await connection.db
      .select({ slug: spaces.slug, wallKind: spaces.wallKind, open: spaces.wallOpen })
      .from(spaces)
      .where(inArray(spaces.slug, MURAL_SLUGS))
    expect(Object.fromEntries(marked.map((r) => [r.slug, r.wallKind]))).toEqual({
      'mural-dos-criadores': 'criadores',
      'mural-dos-criadores-adulto': 'criadores',
      'clube-dos-criadores': null,
    })
    expect(marked.every((r) => r.open)).toBe(true)
    // O CHECK recusa a marca de instituição sem a instituição (e o contrário).
    await expectFailure(
      () =>
        connection.sql`update hub.spaces set wall_kind = 'instituicao' where slug = 'clube-dos-criadores'`,
    )
    await expectFailure(
      () =>
        connection.sql`update hub.spaces set wall_kind = 'outro' where slug = 'clube-dos-criadores'`,
    )
  }, 60_000)

  test('a sincronização cria o servidor e os canais, só sobe a versão e serializa a corrida', async () => {
    const institutionId = randomUUID()
    const slug = institutionWallSlug(institutionId)
    const body = (over: Record<string, unknown> = {}) => ({
      kind: 'escola',
      name: 'Colégio Araucária',
      status: 'em_uso',
      muralOn: true,
      participants: [],
      version: ++version,
      ...over,
    })
    // Duas primeiras sincronizações em corrida: um servidor só.
    const [first, second] = await Promise.all([
      service.sync(institutionId, body()),
      service.sync(institutionId, body()),
    ])
    expect([first.spaceSlug, second.spaceSlug]).toEqual([slug, slug])
    const created = await connection.db.select().from(spaces).where(eq(spaces.slug, slug))
    expect(created).toHaveLength(1)
    const space = created[0]
    if (!space) throw new Error('servidor não nasceu')
    expect(space).toMatchObject({
      wallKind: 'instituicao',
      institutionId,
      institutionKind: 'escola',
      institutionStatus: 'em_uso',
      audience: 'kids',
      requiresApproval: true,
      teaserWhenLocked: false,
      status: 'active',
    })
    expect(space.accessConfig).toMatchObject({ visibility: 'role_gated', roles: [] })
    const made = await connection.db
      .select({ slug: channels.slug, segment: channels.segment, policy: channels.postingPolicy })
      .from(channels)
      .where(eq(channels.spaceId, space.id))
    expect(made.map((c) => [c.slug, c.segment, c.policy]).sort()).toEqual([
      ['anos-finais', 'anos-finais', 'staff_only'],
      ['anos-iniciais', 'anos-iniciais', 'staff_only'],
      ['ensino-medio', 'ensino-medio', 'staff_only'],
    ])
    // Versão menor ou igual: ignorada.
    const stale = await service.sync(institutionId, body({ version: 1, name: 'Outro' }))
    expect(stale).toEqual({ applied: false, spaceSlug: slug })
    // Encerrada: o servidor arquiva (some da leitura do aluno) e os posts ficam.
    expect(await service.sync(institutionId, body({ status: 'encerrada' }))).toEqual({
      applied: true,
      spaceSlug: slug,
    })
    expect(await read.findActiveSpaceBySlug(slug)).toBeNull()
    const [firstChannel] = await channelIds(space.id)
    if (!firstChannel) throw new Error('canal não nasceu')
    const archived = await read.findSpaceByChannelId(firstChannel)
    expect(archived).toMatchObject({ status: 'archived', institution: { status: 'encerrada' } })
  }, 60_000)

  async function channelIds(spaceId: string) {
    return (
      await connection.db
        .select({ id: channels.id })
        .from(channels)
        .where(eq(channels.spaceId, spaceId))
    ).map((c) => c.id)
  }

  test('a clínica troca a lista inteira de participantes; a parceira não guarda nenhum', async () => {
    const clinicId = randomUUID()
    const [a, b] = [randomUUID(), randomUUID()]
    await service.sync(clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      status: 'em_uso',
      muralOn: false,
      participants: [a, b],
      version: ++version,
    })
    const clinic = await read.findActiveSpaceBySlug(institutionWallSlug(clinicId))
    if (!clinic) throw new Error('clínica não nasceu')
    expect(clinic.institution).toMatchObject({ kind: 'clinica', open: false })
    expect(await walls.isParticipant(clinic.id, a)).toBe(true)
    await service.sync(clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      status: 'em_uso',
      muralOn: true,
      participants: [b],
      version: ++version,
    })
    expect(await walls.isParticipant(clinic.id, a)).toBe(false)
    expect(await walls.isParticipant(clinic.id, b)).toBe(true)
    expect((await read.findActiveSpaceBySlug(clinic.slug))?.institution?.open).toBe(true)

    const partnerId = randomUUID()
    await service.sync(partnerId, {
      kind: 'parceira',
      name: 'Projeto Semear',
      status: 'em_uso',
      muralOn: true,
      participants: [a],
      version: ++version,
    })
    const partner = await read.findActiveSpaceBySlug(institutionWallSlug(partnerId))
    if (!partner) throw new Error('parceira não nasceu')
    const rows = await connection.db
      .select()
      .from(wallParticipants)
      .where(eq(wallParticipants.spaceId, partner.id))
    expect(rows).toEqual([])
    // A lista geral nunca mostra mural de instituição; a lista das instituições, sim.
    const general = await read.listActiveSpaces('kids')
    expect(general.some((s) => s.institution !== null)).toBe(false)
    expect(
      (await read.listInstitutionWalls([clinicId, partnerId])).map((s) => s.slug).sort(),
    ).toEqual([clinic.slug, partner.slug].sort())
  }, 60_000)

  async function schoolWall() {
    const institutionId = randomUUID()
    await service.sync(institutionId, {
      kind: 'escola',
      name: 'Colégio Araucária',
      status: 'em_uso',
      muralOn: true,
      participants: [],
      version: ++version,
    })
    const space = await read.findActiveSpaceBySlug(institutionWallSlug(institutionId))
    if (!space) throw new Error('escola não nasceu')
    const list = await read.listActiveChannels(space.id)
    const finais = list.find((c) => c.segment === 'anos-finais')
    if (!finais) throw new Error('canal não nasceu')
    return { space, finais }
  }

  async function creatorsChannel() {
    const [mural] = await connection.db
      .select({ id: spaces.id })
      .from(spaces)
      .where(and(eq(spaces.slug, 'mural-dos-criadores'), eq(spaces.audience, 'kids')))
    if (!mural) throw new Error('rode o teste das migrations antes')
    const [existing] = await connection.db
      .select({ id: channels.id })
      .from(channels)
      .where(and(eq(channels.spaceId, mural.id), eq(channels.slug, 'parede')))
    if (existing) return existing.id
    const id = randomUUID()
    await connection.db.insert(channels).values({
      id,
      spaceId: mural.id,
      slug: 'parede',
      name: 'Parede',
      postingPolicy: 'staff_only',
      createdAt: now,
      updatedAt: now,
    })
    return id
  }

  const showcase = (
    channelId: string,
    authorId: string,
    over: Partial<Omit<CreateShowcaseThreadInput, 'playId'>> = {},
  ): CreateShowcaseThreadInput & { playId: string } => {
    const id = randomUUID()
    return {
      id,
      channelId,
      authorId,
      authorDisplayName: 'Sofia',
      authorPublic: false,
      title: 'Meu jogo',
      slug: id,
      body: 'Fiz no Estúdio!',
      playId: randomUUID(),
      coverImageUrl: 'https://art.test/studio/cover/a.webp',
      challengeKey: 'm:2026-11',
      idempotencyKey: id,
      showcaseSourceKey: randomUUID().replaceAll('-', ''),
      now,
      ...over,
    }
  }

  test('a troca de mural em SQL: um registro, a chave e a reserva intactas, nada na fila de limpeza', async () => {
    const from = await creatorsChannel()
    const { finais } = await schoolWall()
    const author = randomUUID()
    const accountId = randomUUID()
    const input = showcase(from, author)
    const { thread } = await threadRepo.createShowcaseThread(input)
    // A reserva finalizada da publicação aponta para o post (o caminho de trava da moderação).
    const reservationId = randomUUID()
    await connection.db.insert(studioPublicationReservations).values({
      id: reservationId,
      idempotencyKey: randomUUID(),
      playId: input.playId,
      authorId: author,
      accountId,
      audience: 'kids',
      phase: 'finalized',
      threadId: thread.id,
      createdAt: now,
      updatedAt: now,
    })
    const commentId = randomUUID()
    const commenter = randomUUID()
    await connection.db.insert(comments).values({
      id: commentId,
      threadId: thread.id,
      authorId: commenter,
      body: 'Legal!',
      status: 'visible',
      createdAt: now,
    })
    // Um comentário que a equipe já tinha tirado do ar e o recurso devolveu (`moderated_at` gravado).
    const returnedId = randomUUID()
    await connection.db.insert(comments).values({
      id: returnedId,
      threadId: thread.id,
      authorId: commenter,
      body: 'Voltou!',
      status: 'visible',
      moderatedAt: now,
      moderationReason: 'Engano',
      moderationSource: 'equipe',
      createdAt: now,
    })
    await connection.db.insert(reactions).values([
      {
        id: randomUUID(),
        targetType: 'thread',
        targetId: thread.id,
        userId: randomUUID(),
        emoji: '👍',
        createdAt: now,
      },
      {
        id: randomUUID(),
        targetType: 'comment',
        targetId: commentId,
        userId: randomUUID(),
        emoji: '😂',
        createdAt: now,
      },
    ])
    const cleanupsBefore = (await connection.db.select().from(studioArtifactCleanups)).length
    const later = new Date('2026-11-30T09:00:00Z')

    // Outro autor não move; o post precisa estar no ar.
    expect(
      await threadRepo.moveShowcaseThread({
        threadId: thread.id,
        authorId: randomUUID(),
        toChannelId: finais.id,
        authorGrade: 'ef6',
        now: later,
      }),
    ).toBeNull()
    const moved = await threadRepo.moveShowcaseThread({
      threadId: thread.id,
      authorId: author,
      toChannelId: finais.id,
      authorGrade: 'ef6',
      now: later,
    })
    expect(moved?.thread).toMatchObject({
      id: thread.id,
      playId: input.playId,
      channelId: finais.id,
      authorGrade: 'ef6',
      challengeKey: null,
      commentCount: 0,
      createdAt: later,
      lastActivityAt: later,
    })
    const rows = await connection.db.select().from(threads).where(eq(threads.playId, input.playId))
    expect(rows).toHaveLength(1)
    expect(rows[0]?.showcaseSourceKey).toBe(input.showcaseSourceKey)
    const [reservation] = await connection.db
      .select()
      .from(studioPublicationReservations)
      .where(eq(studioPublicationReservations.id, reservationId))
    expect(reservation).toMatchObject({ threadId: thread.id, phase: 'finalized' })
    const [comment] = await connection.db.select().from(comments).where(eq(comments.id, commentId))
    expect(comment).toMatchObject({
      status: 'hidden',
      moderatedAt: null,
      moderationSource: 'troca',
    })
    expect((await threadRepo.findCommentById(commentId))?.hiddenByMove).toBe(true)
    // A troca não é moderação: nada em "Avisos da equipe". O caller legado sem
    // autoridade atual também não pode abrir um recurso; a regra hiddenByMove
    // com ator qualificado é provada pelo teste HTTP de moderation-feedback.
    const moderation = new DrizzleModerationRepository(connection.db)
    const notices = await moderation.listModeratedByAuthor(commenter, 10)
    expect(notices.map((n) => n.targetId)).not.toContain(returnedId)
    expect(notices.map((n) => n.targetId)).not.toContain(commentId)
    const feedback = new ModerationFeedbackService(read, threadRepo, moderation, () => later)
    for (const id of [commentId, returnedId]) {
      // try/catch, não `expect(...).rejects`: com o driver do banco, o `rejects` do Bun deixou a
      // consulta pendurada (a conexão parou no meio do protocolo e o teste esgotou o tempo).
      let refused: unknown = null
      try {
        await feedback.appeal(
          {
            userId: commenter,
            accountId: commenter,
            displayName: 'Sofia',
            profilePublic: false,
            role: 'customer',
            status: 'active',
            privileged: false,
            kidsContext: true,
            institutions: [],
          },
          'comment',
          id,
          'Quero de volta',
        )
      } catch (error) {
        refused = error
      }
      expect(refused).toBeInstanceOf(HubActorIdentityUnavailableError)
    }
    const left = await connection.db
      .select()
      .from(reactions)
      .where(inArray(reactions.targetId, [thread.id, commentId]))
    expect(left).toEqual([])
    expect((await connection.db.select().from(studioArtifactCleanups)).length).toBe(cleanupsBefore)
    // O /jogar continua resolvendo o mesmo link.
    expect((await threadRepo.hasVisibleShowcasePlayId(input.playId)).visible).toBe(true)
    // O perfil público não lê o mural da instituição; a lista do próprio perfil, sim.
    expect(await threadRepo.listShowcaseByAuthor(author, 10, 'kids', 'public')).toEqual([])
    expect(await threadRepo.listShowcaseByAuthor(author, 10, 'kids')).toHaveLength(1)
    // Fora do ar não muda de mural.
    await threadRepo.setThreadStatus(thread.id, 'hidden', ['visible'], later)
    expect(
      await threadRepo.moveShowcaseThread({
        threadId: thread.id,
        authorId: author,
        toChannelId: from,
        authorGrade: null,
        now: later,
      }),
    ).toBeNull()
  }, 60_000)

  test('o filtro de participantes, o distinct author_grade, o ano e "Os meus" em SQL', async () => {
    const { space, finais } = await schoolWall()
    const [sixth, seventh, gone] = [randomUUID(), randomUUID(), randomUUID()]
    for (const [author, grade] of [
      [sixth, 'ef6'],
      [seventh, 'ef7'],
      [gone, 'ef7'],
    ] as const)
      await threadRepo.createShowcaseThread(showcase(finais.id, author, { authorGrade: grade }))
    expect(await read.wallGrades(finais.id)).toEqual(['ef6', 'ef7'])
    const page = (opts: Partial<ListThreadsOpts>) =>
      threadRepo.listThreads(finais.id, {
        viewerId: sixth,
        includeAllPending: false,
        cursor: null,
        limit: 10,
        ...opts,
      })
    expect((await page({ grade: 'ef7' })).items.map((t) => t.authorId).sort()).toEqual(
      [seventh, gone].sort(),
    )
    expect((await page({ authorId: sixth })).items.map((t) => t.authorId)).toEqual([sixth])
    // Participantes (a régua da clínica, aplicada aqui no servidor de teste).
    await connection.db.insert(wallParticipants).values([
      { spaceId: space.id, profileId: sixth },
      { spaceId: space.id, profileId: seventh },
    ])
    const onlyParticipants = await page({ participantsOfSpace: space.id, sort: 'recent' })
    expect(onlyParticipants.items.map((t) => t.authorId).sort()).toEqual([sixth, seventh].sort())
    const target = onlyParticipants.items[0]
    if (!target) throw new Error('sem post')
    for (const author of [sixth, gone])
      await connection.db.insert(comments).values({
        id: randomUUID(),
        threadId: target.id,
        authorId: author,
        body: 'Oi',
        status: 'visible',
        createdAt: now,
      })
    const filtered = await threadRepo.listComments(target.id, {
      viewerId: sixth,
      includeAllPending: false,
      after: null,
      limit: 10,
      participantsOfSpace: space.id,
    })
    expect(filtered.items.map((c) => c.authorId)).toEqual([sixth])
  }, 60_000)

  test('quem tirou do ar: a escola (moderation_source + o tipo do servidor), em SQL', async () => {
    const { space, finais } = await schoolWall()
    const author = randomUUID()
    const { thread } = await threadRepo.createShowcaseThread(showcase(finais.id, author))
    const moderation = new DrizzleModerationRepository(connection.db)
    await threadRepo.setThreadStatus(thread.id, 'hidden', ['visible'], now)
    await moderation.recordContentModeration(
      'thread',
      thread.id,
      'Fora do tema',
      now,
      'instituicao',
    )
    const [row] = await moderation.listModeratedByAuthor(author, 5)
    expect(row).toMatchObject({
      targetId: thread.id,
      removedBy: 'escola',
      moderationReason: 'Fora do tema',
    })
    const appeal = await moderation.createAppeal({
      targetType: 'thread',
      targetId: thread.id,
      spaceId: space.id,
      spaceAudience: 'kids',
      authorId: author,
      authorAccountId: null,
      authorDisplayName: 'Sofia',
      message: 'Era o meu jogo',
      now,
    })
    expect(appeal).not.toBeNull()
    // A criação do recurso já devolve quem tirou do ar (a mesma régua da lista).
    expect(appeal).toMatchObject({ removedBy: 'escola', moderationReason: 'Fora do tema' })
    const { items } = await moderation.listAppeals({ spaceId: space.id, limit: 5, offset: 0 })
    expect(items).toMatchObject([{ targetId: thread.id, removedBy: 'escola' }])
    // A equipe grava `equipe` (e as linhas antigas, nulas, também são da equipe).
    await moderation.recordContentModeration('thread', thread.id, null, now)
    expect((await moderation.listModeratedByAuthor(author, 5))[0]?.removedBy).toBe('equipe')
    const [check] = await connection.db
      .select({ source: threads.moderationSource })
      .from(threads)
      .where(eq(threads.id, thread.id))
    expect(check?.source).toBe('equipe')
    await expectFailure(() =>
      connection.db.execute(
        sql`update hub.threads set moderation_source = 'outra' where id = ${thread.id}::uuid`,
      ),
    )
  }, 60_000)
})
