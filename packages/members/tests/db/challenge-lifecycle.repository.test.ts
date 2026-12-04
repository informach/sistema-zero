import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { desiredKind } from '../../src/application/challenge-lifecycle/send-challenge-lifecycle.service'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import { DrizzleChallengeLifecycleRepository } from '../../src/infrastructure/persistence/drizzle/challenge-lifecycle.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import {
  DrizzleCourseStartsRepository,
  loadCourseAccountProgress,
} from '../../src/infrastructure/persistence/drizzle/course-reminders.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { FakeCatalogGateway } from '../fakes/in-memory'
import { grantProvedFinancialFixture } from '../fixtures/proved-financial-purchase'
import { openKidsJourneyTestDatabase, optInKidsJourneyDatabase } from './kids-journey-database'

const testDatabaseUrl = optInKidsJourneyDatabase('CHALLENGE_LIFECYCLE_TEST_DATABASE_URL')
const createdCourses = new Set<string>()
const PAID_AT = new Date(Date.now() - 4 * 86_400_000)
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível — teste do ciclo do Desafio PULADO.')
}

describe.skipIf(!testDatabaseUrl)('DrizzleChallengeLifecycleRepository no Postgres real', () => {
  let conn: DbConnection
  const createdIds: string[] = []
  const accounts = new Set<string>()

  beforeAll(async () => {
    if (!testDatabaseUrl) throw new Error('Banco descartável não configurado')
    conn = await openKidsJourneyTestDatabase(testDatabaseUrl)
  }, 60_000)

  afterAll(async () => {
    if (!conn) return
    const purge = new PurgeUserDataService(new DrizzleUserDataPurgeRepository(conn.db))
    for (const userId of accounts) await purge.execute({ userId, profileIds: [] })
    if (createdIds.length > 0) {
      await conn.sql`delete from members.lesson_completions where user_id = any(${createdIds}::uuid[])`
      await conn.sql`delete from members.lesson_navigation where user_id = any(${createdIds}::uuid[])`
      await conn.sql`delete from members.profile_preferences where user_id = any(${createdIds}::uuid[])`
      await conn.sql`delete from members.lesson_progress where user_id = any(${createdIds}::uuid[])`
    }
    for (const id of createdCourses) {
      await conn.sql`delete from members.lessons where course_id = ${id}`
      await conn.sql`delete from members.modules where course_id = ${id}`
      await conn.sql`delete from members.courses where id = ${id}`
    }
    await conn.close()
  })

  async function purchase(
    accountId: string,
    accessType: 'course' | 'all_courses' | 'all_kids_courses',
    courseRef: string | null,
  ) {
    accounts.add(accountId)
    const productId = randomUUID(),
      paymentId = randomUUID(),
      offerSlug = `challenge-fixture-${randomUUID()}`,
      catalog = new FakeCatalogGateway()
    catalog.set(offerSlug, {
      offerId: randomUUID(),
      offerSlug,
      items: [
        {
          productId,
          sku: 'challenge-fixture',
          name: 'Desafio de teste',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType, ...(courseRef ? { courseRef } : {}) },
        },
      ],
    })
    await grantProvedFinancialFixture(
      conn.db,
      {
        userId: accountId,
        paymentId,
        offerRef: offerSlug,
        grantedAt: PAID_AT,
        accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
      },
      catalog,
    )
    const item = await new DrizzleEntitlementRepository(conn.db).findByIdempotencyKey(
      `payment:${paymentId}:${productId}`,
    )
    if (!item) throw new Error('Original challenge purchase did not produce a receipt')
    return item
  }
  async function proofClock() {
    const [clock] = await conn.sql<{ at: string }[]>`select clock_timestamp() as at`
    if (!clock) throw new Error('SQL clock unavailable')
    return new Date(Math.max(new Date(clock.at).getTime(), Date.now()))
  }

  test('uma chave sem prova não encobre uma compra comprovada do Desafio', async () => {
    const accountId = randomUUID()
    await ensureChallengeCourse(conn)
    const item = await purchase(accountId, 'course', 'desafio-primeiro-jogo')
    await conn.sql`insert into members.entitlements
      (id,user_id,product_id,product_kind,access_type,snapshot,status,source_kind,source_id,granted_at,idempotency_key,created_at,updated_at)
      values (${randomUUID()},${accountId},${randomUUID()},'course','all_kids_courses','{}'::jsonb,'active','manual','unqualified-master',${PAID_AT.toISOString()}::timestamptz,${randomUUID()},now(),now())`
    // The same applies to a legacy course receipt with a longer physical deadline.
    // It neither becomes a candidate nor suppresses this actually proved purchase.
    await conn.sql`insert into members.entitlements
      (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,granted_at,expires_at,idempotency_key,created_at,updated_at)
      values (${randomUUID()},${accountId},${randomUUID()},'course','course','desafio-primeiro-jogo',
        '{"accessPolicy":{"mode":"fixed","durationValue":30,"durationUnit":"days"}}'::jsonb,
        'active','payment',${randomUUID()},${PAID_AT.toISOString()}::timestamptz,
        ${new Date(PAID_AT.getTime() + 365 * 86_400_000).toISOString()}::timestamptz,${randomUUID()},now(),now())`
    const found = (
      await new DrizzleChallengeLifecycleRepository(conn.db).listCandidates(await proofClock(), 50)
    ).filter((candidate) => candidate.accountId === accountId)
    expect(found.map((candidate) => candidate.entitlementId)).toEqual([item.id])
  })

  test('curso reorganizado: aulas arquivadas não impedem conclusão nem contam como início', async () => {
    const account = randomUUID()
    const finishedAccount = randomUUID()
    createdIds.push(account, finishedAccount)
    const slug = `curso-reorganizado-${randomUUID()}`
    const { courseId, lessonIds } = await ensureChallengeCourse(conn, slug)
    createdCourses.add(courseId)
    const [active, retired] = lessonIds as [string, string]
    await conn.sql`update members.lessons set archived_at = now() where id = ${retired}`
    const retiredModule = randomUUID()
    const retiredModuleLesson = randomUUID()
    await conn.sql`insert into members.modules (id, course_id, title, sort_order, archived_at, created_at, updated_at)
      values (${retiredModule}, ${courseId}, 'Módulo retirado', 1, now(), now(), now())`
    await conn.sql`insert into members.lessons (id, module_id, course_id, slug, title, sort_order, created_at, updated_at)
      values (${retiredModuleLesson}, ${retiredModule}, ${courseId}, 'aula-retirada', 'Retirada', 0, now(), now())`
    for (const lesson of [retired, retiredModuleLesson]) {
      await conn.sql`insert into members.lesson_navigation (user_id, account_id, lesson_id, section_id, updated_at, subject_kind)
        values (${account}, ${account}, ${lesson}, ${randomUUID()}, now(), 'adult_account')`
      await conn.sql`insert into members.lesson_progress (id, user_id, lesson_id, course_id, updated_at, subject_kind)
        values (${randomUUID()}, ${account}, ${lesson}, ${courseId}, now(), 'adult_account')`
    }
    await conn.sql`insert into members.lesson_completions (id, user_id, course_id, lesson_id, completed_at, subject_kind)
      values (${randomUUID()}, ${finishedAccount}, ${courseId}, ${active}, now(), 'adult_account')`

    const progress = await loadCourseAccountProgress(conn.db, slug, [account, finishedAccount])
    expect(progress?.lessonCount).toBe(1)
    expect(
      (await new DrizzleCourseRepository(conn.db).countPublishedLessonsByCourseIds([courseId])).get(
        courseId,
      ),
    ).toBe(1)
    expect(progress?.completedAt.has(finishedAccount)).toBe(true)
    expect(progress?.started.has(account)).toBe(false)
    expect(
      await new DrizzleCourseStartsRepository(conn.db).startedAccounts(slug, [
        account,
        finishedAccount,
      ]),
    ).toEqual([finishedAccount])
  })

  test('progresso só pertence à compra pela relação explícita e não ambígua perfil→conta', async () => {
    const accountId = randomUUID()
    const otherAccountId = randomUUID()
    const correctProfileId = randomUUID()
    const wrongProfileId = randomUUID()
    createdIds.push(accountId, otherAccountId, correctProfileId, wrongProfileId)

    const { courseId, lessonIds } = await ensureChallengeCourse(conn)
    const [firstLessonId] = lessonIds
    if (!firstLessonId) throw new Error('curso de teste sem aulas')

    const entitlementId = (await purchase(accountId, 'course', 'desafio-primeiro-jogo')).id
    // Um perfil de OUTRA conta conclui tudo. O candidato da conta compradora
    // continua sem início: não existe inferência por “último perfil” ou e-mail.
    await conn.sql`
      insert into members.profile_preferences (user_id, account_id, palette, updated_at)
      values (${wrongProfileId}, ${otherAccountId}, null, now())
      on conflict (user_id) do update set account_id = excluded.account_id
    `
    for (const lessonId of lessonIds) {
      await conn.sql`
        insert into members.lesson_completions (id, user_id, lesson_id, course_id, completed_at, subject_kind)
        values (${randomUUID()}, ${wrongProfileId}, ${lessonId}, ${courseId}, now(), 'learner_profile')
        on conflict do nothing
      `
    }

    const repo = new DrizzleChallengeLifecycleRepository(conn.db)
    // ⚠️⚠️ O banco de `tests/db` é COMPARTILHADO entre os arquivos e o
    // `listCandidates` é uma varredura GLOBAL: o `renewal-reminder` insere
    // matrículas com o MESMO `course_ref` e só as limpa no `beforeEach` dele,
    // dentro de uma janela de datas — o que sobra vira um segundo candidato aqui.
    // Asserir a contagem global fazia o arquivo passar sozinho e reprovar no CI,
    // dependendo da ORDEM dos arquivos. A régua é a MATRÍCULA DESTE teste, que é
    // o sujeito dele; a presença de outras não diz nada sobre o repositório.
    const meusCandidatos = async () => {
      const todos = await repo.listCandidates(await proofClock(), 10)
      return todos.filter((candidato) => candidato.entitlementId === entitlementId)
    }

    const before = await meusCandidatos()
    expect(before).toHaveLength(1)
    expect(before[0]).toMatchObject({ started: false, dayOneComplete: false, completed: false })

    // `lesson_navigation.account_id` prova a posse do perfil correto.
    await conn.sql`
      insert into members.lesson_navigation (user_id, account_id, lesson_id, section_id, updated_at, subject_kind)
      values (${correctProfileId}, ${accountId}, ${firstLessonId}, ${randomUUID()}, now(), 'learner_profile')
      on conflict do nothing
    `
    await conn.sql`
      insert into members.lesson_completions (id, user_id, lesson_id, course_id, completed_at, subject_kind)
      values (${randomUUID()}, ${correctProfileId}, ${firstLessonId}, ${courseId}, now(), 'learner_profile')
      on conflict do nothing
    `
    const attributed = await meusCandidatos()
    expect(attributed).toHaveLength(1)
    expect(attributed[0]).toMatchObject({ started: true, dayOneComplete: true, completed: false })

    // Uma segunda relação conflitante torna a posse ambígua; o repositório não
    // escolhe uma conta arbitrariamente e retira esse progresso da automação.
    await conn.sql`
      insert into members.profile_preferences (user_id, account_id, palette, updated_at)
      values (${correctProfileId}, ${otherAccountId}, null, now())
      on conflict (user_id) do update set account_id = excluded.account_id
    `
    const ambiguous = await meusCandidatos()
    expect(ambiguous).toHaveLength(1)
    expect(ambiguous[0]).toMatchObject({
      started: false,
      dayOneComplete: false,
      completed: false,
    })
  })
  test('Desafio adulto: o candidato vem com o público, e só `all_courses` o encobre', async () => {
    const accountId = randomUUID()
    createdIds.push(accountId)
    await ensureChallengeCourse(conn, 'desafio-primeiro-jogo-adulto', 'adult')
    const original = await purchase(accountId, 'course', 'desafio-primeiro-jogo-adulto')
    const entitlementId = original.id
    if (!original.expiresAt) throw new Error('Original fixed term is missing')
    const expiryKey = original.expiresAt.toISOString().slice(0, 10)

    const repo = new DrizzleChallengeLifecycleRepository(conn.db)
    const meus = async () =>
      (await repo.listCandidates(await proofClock(), 50)).filter(
        (candidato) => candidato.entitlementId === entitlementId,
      )

    expect(await meus()).toEqual([
      expect.objectContaining({ audience: 'adult', courseRef: 'desafio-primeiro-jogo-adulto' }),
    ])

    // Quem já recebeu o aviso de conclusão sai do lote (não ocupa a vaga das compras novas).
    await conn.sql`
      insert into members.entitlement_lifecycle_messages_sent (entitlement_id, expires_on, message_kind, sent_at)
      values (${entitlementId}, ${expiryKey}, 'completed', now())
    `
    expect(await meus()).toHaveLength(0)
    await conn.sql`
      delete from members.entitlement_lifecycle_messages_sent where entitlement_id = ${entitlementId}
    `

    // A chave Kids não cobre o curso adulto; a chave adulta comprovada (mesmo vencimento) cobre.
    await purchase(accountId, 'all_kids_courses', null)
    expect(await meus()).toHaveLength(1)
    await purchase(accountId, 'all_courses', null)
    expect(await meus()).toHaveLength(0)
  })

  test('a conclusão já enviada continua terminal depois de uma extensão administrativa', async () => {
    const accountId = randomUUID()
    await ensureChallengeCourse(conn)
    const item = await purchase(accountId, 'course', 'desafio-primeiro-jogo')
    if (!item.expiresAt) throw new Error('Original challenge expiry is missing')
    const repo = new DrizzleChallengeLifecycleRepository(conn.db)
    await repo.markMessageSent(
      item.id,
      item.expiresAt.toISOString().slice(0, 10),
      'completed',
      await proofClock(),
    )
    await new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(conn.db),
      new DrizzleEntitlementRepository(conn.db),
    ).execute({
      id: item.id,
      actorId: randomUUID(),
      action: 'extend',
      expiresAt: new Date(item.expiresAt.getTime() + 86_400_000),
    })
    expect(
      (await repo.listCandidates(await proofClock(), 50)).some(
        (candidate) => candidate.entitlementId === item.id,
      ),
    ).toBe(false)
  })

  test('conteúdo arquivado não bloqueia a conclusão real do Desafio', async () => {
    const accountId = randomUUID(),
      profileId = randomUUID()
    createdIds.push(profileId)
    const { courseId, lessonIds } = await ensureChallengeCourse(conn)
    const firstLesson = lessonIds[0]
    if (!firstLesson) throw new Error('Active curriculum is empty')
    const [module] = await conn.sql<
      { module_id: string }[]
    >`select module_id::text as module_id from members.lessons where id=${firstLesson}`
    if (!module) throw new Error('Active lesson has no module')
    await conn.sql`insert into members.lessons (id,module_id,course_id,slug,title,sort_order,is_published,archived_at,created_at,updated_at)
      select ${randomUUID()},${module.module_id},${courseId},${randomUUID()},'Parte retirada',coalesce(max(sort_order),-1)+1,true,now(),now(),now()
        from members.lessons where module_id=${module.module_id}`
    const retiredModule = randomUUID()
    await conn.sql`insert into members.modules (id,course_id,title,sort_order,archived_at,created_at,updated_at)
      select ${retiredModule},${courseId},'Módulo retirado',coalesce(max(sort_order),-1)+1,now(),now(),now()
        from members.modules where course_id=${courseId}`
    await conn.sql`insert into members.lessons (id,module_id,course_id,slug,title,sort_order,is_published,created_at,updated_at)
      values (${randomUUID()},${retiredModule},${courseId},${randomUUID()},'Parte do módulo retirado',0,true,now(),now())`
    await conn.sql`insert into members.profile_preferences (user_id,account_id,palette,updated_at) values (${profileId},${accountId},null,now())`
    for (const lessonId of lessonIds)
      await conn.sql`insert into members.lesson_completions (id,user_id,course_id,lesson_id,completed_at) values (${randomUUID()},${profileId},${courseId},${lessonId},now())`
    const item = await purchase(accountId, 'course', 'desafio-primeiro-jogo')
    const found = (
      await new DrizzleChallengeLifecycleRepository(conn.db).listCandidates(await proofClock(), 50)
    ).find((candidate) => candidate.entitlementId === item.id)
    expect(found).toMatchObject({ started: true, dayOneComplete: true, completed: true })
  })

  test('a reserva futura não encobre o período atual e a cadência espera o início comprovado', async () => {
    const accountId = randomUUID(),
      productId = randomUUID(),
      paymentId = randomUUID(),
      secondPayment = randomUUID(),
      offerSlug = `challenge-stack-${randomUUID()}`,
      catalog = new FakeCatalogGateway()
    accounts.add(accountId)
    await ensureChallengeCourse(conn)
    catalog.set(offerSlug, {
      offerId: randomUUID(),
      offerSlug,
      items: [
        {
          productId,
          sku: 'challenge-stack',
          name: 'Desafio de teste',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: 'course', courseRef: 'desafio-primeiro-jogo' },
        },
      ],
    })
    const command = {
      userId: accountId,
      paymentId,
      offerRef: offerSlug,
      grantedAt: PAID_AT,
      accessPolicy: { mode: 'fixed' as const, durationValue: 6, durationUnit: 'months' as const },
    }
    await grantProvedFinancialFixture(conn.db, command, catalog)
    await grantProvedFinancialFixture(
      conn.db,
      { ...command, paymentId: secondPayment, stackOnActiveSameOffer: true },
      catalog,
    )
    const repo = new DrizzleEntitlementRepository(conn.db),
      lifecycle = new DrizzleChallengeLifecycleRepository(conn.db)
    const first = await repo.findByIdempotencyKey(`payment:${paymentId}:${productId}`),
      second = await repo.findByIdempotencyKey(`payment:${secondPayment}:${productId}`)
    if (!first || !second) throw new Error('Original challenge reservations are missing')
    const now = await proofClock()
    expect(
      (await lifecycle.listCandidates(now, 50))
        .filter((candidate) => candidate.accountId === accountId)
        .map((candidate) => candidate.entitlementId),
    ).toEqual([first.id])
    const startsAt = addUtcCalendarMonths(PAID_AT, 6),
      future = new Date(startsAt.getTime() + 12 * 3_600_000)
    const entries = (await lifecycle.listCandidates(future, 50)).filter(
      (candidate) => candidate.accountId === accountId,
    )
    expect(entries).toHaveLength(1)
    const candidate = entries[0]
    if (!candidate) throw new Error('Reserved challenge period did not start')
    expect(candidate.entitlementId).toBe(second.id)
    expect(candidate.grantedAt).toEqual(PAID_AT)
    expect(candidate.accessStartedAt).toEqual(startsAt)
    expect(desiredKind(candidate, false, future)).toBeNull()
    expect(desiredKind(candidate, true, new Date(startsAt.getTime() + 48 * 3_600_000))).toBe(
      'not_started',
    )
  })
})

async function ensureChallengeCourse(
  conn: DbConnection,
  slug = 'desafio-primeiro-jogo',
  audience: 'kids' | 'adult' = 'kids',
): Promise<{ courseId: string; lessonIds: string[] }> {
  let [course] = await conn.sql<{ id: string }[]>`
    select id::text as id from members.courses where slug = ${slug} limit 1
  `
  if (!course) {
    const id = randomUUID()
    await conn.sql`
      insert into members.courses (id, slug, title, status, audience, created_at, updated_at)
      values (${id}, ${slug}, 'Desafio do Primeiro Jogo', 'published', ${audience}, now(), now())
    `
    createdCourses.add(id)
    course = { id }
  }

  let lessonRows = await conn.sql<{ id: string }[]>`
    select l.id::text as id
      from members.lessons l
      join members.modules m on m.id = l.module_id
     where l.course_id = ${course.id} and l.is_published = true
     order by m.sort_order, l.sort_order, l.id
  `
  if (lessonRows.length === 0) {
    let [module] = await conn.sql<{ id: string }[]>`
      select id::text as id from members.modules where course_id = ${course.id}
      order by sort_order, id limit 1
    `
    if (!module) {
      const id = randomUUID()
      await conn.sql`
        insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
        values (${id}, ${course.id}, 'Desafio', 0, now(), now())
      `
      module = { id }
    }
    const [sortRow] = await conn.sql<{ next_sort: number }[]>`
      select coalesce(max(sort_order), -1)::int + 1 as next_sort
        from members.lessons where module_id = ${module.id}
    `
    const nextSort = sortRow?.next_sort ?? 0
    for (const offset of [0, 1]) {
      await conn.sql`
        insert into members.lessons
          (id, module_id, course_id, slug, title, sort_order, is_published, created_at, updated_at)
        values (${randomUUID()}, ${module.id}, ${course.id}, ${`teste-ciclo-${randomUUID()}`},
          ${`Dia ${offset + 1}`}, ${nextSort + offset}, true, now(), now())
      `
    }
    lessonRows = await conn.sql<{ id: string }[]>`
      select l.id::text as id
        from members.lessons l
        join members.modules m on m.id = l.module_id
       where l.course_id = ${course.id} and l.is_published = true
       order by m.sort_order, l.sort_order, l.id
    `
  }
  return { courseId: course.id, lessonIds: lessonRows.map((lesson) => lesson.id) }
}
