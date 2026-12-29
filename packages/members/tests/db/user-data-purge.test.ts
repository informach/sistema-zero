import { afterAll, beforeAll, test as bunTest, describe, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { criarDocumentoVazio } from '@sistemazero/molda-cenarios-core/v2'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { InvalidStateTransitionError } from '../../src/domain/shared/errors'
import { DrizzleCenariosRepository } from '../../src/infrastructure/persistence/drizzle/cenarios.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleInviteGiftInviterRepository } from '../../src/infrastructure/persistence/drizzle/invite-gift-inviter.repository'
import { DrizzlePensaProjectRepository } from '../../src/infrastructure/persistence/drizzle/pensa-project.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { kidsJourneyTestTarget, OwnedKidsJourneyTestWork } from './kids-journey-database'
import { openOwnedKidsJourneyTestDatabase } from './owned-kids-journey-database'

const target = process.env.KIDS_JOURNEY_PURGE_TEST_DATABASE_URL
if (target !== undefined) kidsJourneyTestTarget(target) // Invalid explicit targets fail, never skip/fallback.

describe.skipIf(!target)('Purga de dados do usuário no Postgres real', () => {
  let conn: DbConnection
  const ownedWork = new OwnedKidsJourneyTestWork()
  function test(name: string, operation: () => Promise<void>) {
    bunTest(name, () => ownedWork.track(operation))
  }

  beforeAll(
    () =>
      ownedWork.track(async () => {
        // Additive real migration history in an explicit owned DB. Never DROP, FORCE or port fallback.
        conn = await openOwnedKidsJourneyTestDatabase(target!)
        // Every suite starts from real migration seeds in its own GUID; cases use new identities.
      }),
    60_000,
  )

  afterAll(async () => {
    await ownedWork.drain()
    await conn?.close()
  })

  async function addEntitlement(accountId: string, id = randomUUID()) {
    await conn.sql`insert into members.entitlements
      (id, user_id, product_id, product_kind, access_type, snapshot, source_kind,
       source_id, granted_at, idempotency_key, created_at, updated_at)
      values (${id}, ${accountId}, ${randomUUID()}, 'course', 'course', '{}'::jsonb, 'manual',
        ${randomUUID()}, now(), ${randomUUID()}, now(), now())`
  }

  async function addXp(profileId: string) {
    await conn.sql`insert into members.xp_events
      (id, user_id, source_type, source_id, amount, created_at)
      values (${randomUUID()}, ${profileId}, 'lesson_complete', ${randomUUID()}, 10, now())`
  }

  async function addSectionProgress(profileId: string, accountId: string) {
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID()
    await conn.sql`insert into members.courses (id, slug, title, created_at, updated_at)
      values (${courseId}, ${courseId}, 'Curso', now(), now())`
    await conn.sql`insert into members.modules (id, course_id, title, created_at, updated_at)
      values (${moduleId}, ${courseId}, 'Módulo', now(), now())`
    await conn.sql`insert into members.lessons
      (id, module_id, course_id, slug, title, created_at, updated_at)
      values (${lessonId}, ${moduleId}, ${courseId}, ${lessonId}, 'Aula', now(), now())`
    await conn.sql`insert into members.lesson_section_progress
      (user_id, account_id, lesson_id, section_id, revision, subject_kind)
      values (${profileId}, ${accountId}, ${lessonId}, ${randomUUID()}, 'revision', 'learner_profile')`
    // Saúde do curso (Lote 11 da melhoria do admin): quem baixou o material também sai.
    await conn.sql`insert into members.lesson_material_downloads
      (lesson_id, course_id, attachment_id, user_id, first_at, last_at, subject_kind)
      values (${lessonId}, ${courseId}, ${randomUUID()}, ${profileId}, now(), now(), 'learner_profile')`
  }

  test('remove dados de todas as tabelas pessoais, inclusive as adicionadas recentemente', async () => {
    const accountId = randomUUID()
    const profileId = randomUUID()
    const entitlementId = randomUUID()

    // Histórico do bootstrap da Jornada Kids (saiu no lote FC2): a coorte capturada da conta também
    // sai na purga, inclusive o filho que não veio em `userIds`.
    const preparationId = randomUUID()
    await conn.sql`insert into members.kids_journey_preparations
      (id, expected_version, source_policy, candidate_policy, draft_hash, catalog_hash, catalog,
       origin, actor_kind, capture_stage, status, reason, created_at, updated_at)
      values (${preparationId}, 0, '{}'::jsonb, '{}'::jsonb, repeat('a',64), repeat('b',64),
        '[]'::jsonb, 'seed', 'system', 'auth', 'capturing', 'Carga inicial', now(), now())`
    for (const userId of [profileId, randomUUID()])
      await conn.sql`insert into members.kids_journey_preparation_owners(preparation_id, user_id, account_id)
        values (${preparationId}, ${userId}, ${accountId})`
    await addEntitlement(accountId, entitlementId)
    await conn.sql`insert into members.pinta_causal_units(user_id,account_id,audience,op_id,intent_hash,state,expires_at)
      values(${profileId},${accountId},'kids',${randomUUID()},repeat('1',64),'reserved',now())`
    await conn.sql`insert into members.pinta_causal_objects(id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
      values(${randomUUID()},${profileId},${accountId},'kids','example','owned-object',false,now())`
    await conn.sql`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values (${profileId},${accountId},'kids','pinta',7)`
    await conn.sql`insert into members.kids_journey_earned(user_id,account_id,level,capabilities,policy_version,updated_at)
      values (${profileId},${accountId},'coder','["studio","pinta"]'::jsonb,0,now())`
    await conn.sql`
      insert into members.teacher_threads
        (id, user_id, account_id, audience, context_type, last_message_at, created_at)
      values
        (${randomUUID()}, ${profileId}, ${accountId}, 'kids', 'general', now(), now())`
    await new DrizzlePensaProjectRepository(conn.db).create(
      { profileId, accountId, privileged: false },
      { requestId: randomUUID(), message: 'Quero criar meu jogo.' },
    )
    await conn.sql`insert into members.ai_usage_daily (account_id, day, feature) values (${accountId}, '2026-07-24', 'pensa-chat')`
    await conn.sql`insert into members.parent_reports_sent (account_id, week_key, sent_at) values (${accountId}, 'w:2026-07-20', now())`
    await conn.sql`insert into members.parent_report_prefs (account_id, updated_at) values (${accountId}, now())`
    // Famílias e Escolas: as chaves dos pais (lote 2) e o tempo de uso (lote 4).
    await conn.sql`insert into members.parent_controls (user_id, account_id, updated_by, updated_at) values (${profileId}, ${accountId}, ${accountId}, now())`
    await conn.sql`insert into members.usage_time_days (user_id, account_id, day, seconds, updated_at) values (${profileId}, ${accountId}, '2026-11-28', 600, now())`
    await conn.sql`insert into members.usage_time_clocks (user_id, account_id, last_beat_at, updated_at) values (${profileId}, ${accountId}, now(), now())`
    await conn.sql`insert into members.renewal_reminders_sent (entitlement_id, expires_on) values (${entitlementId}, '2026-08-01')`
    // Jornada adulta da conta: capacidades congeladas e o piso da etapa (0138).
    await conn.sql`insert into members.adult_journey_grants (user_id, capability, policy_version, granted_at)
      values (${accountId}, 'studio', 1, now())`
    await conn.sql`insert into members.adult_journey_reached (user_id, position, policy_version, reached_at, updated_at)
      values (${accountId}, 2, 1, now(), now())`
    // Uma criação do PERFIL (user_id = perfil) e outra só da CONTA: as duas somem.
    await conn.sql`
      insert into members.creations
        (id, user_id, account_id, tool, item_id, name, kind, item_updated_at, created_at, synced_at)
      values
        (${randomUUID()}, ${profileId}, ${accountId}, 'studio', 'proj-1', 'Nave', 'classic', now(), now(), now()),
        (${randomUUID()}, ${accountId}, ${accountId}, 'pinta', 'd-1', 'nave', 'pixel-sprite', now(), now(), now())`

    await addSectionProgress(profileId, accountId)
    const cleanupId = randomUUID()
    const createdAt = new Date('2026-08-19T12:00:00.000Z')
    const notBefore = new Date('2026-08-19T12:15:00.000Z')
    await new DrizzleUserDataPurgeRepository(conn.db).purgeForUser({
      userIds: [accountId, profileId],
      accountId,
      cleanup: {
        id: cleanupId,
        prefixes: [`creations/${accountId}/`, `creations/${profileId}/`],
        notBefore,
        createdAt,
      },
    })

    const tables = [
      'kids_journey_earned',
      'kids_journey_preparation_owners',
      'lesson_section_progress',
      'creations',
      'teacher_threads',
      'creation_inventory_floors',
      'pinta_causal_units',
      'pinta_causal_objects',
      'pensa_projects',
      'ai_usage_daily',
      'parent_reports_sent',
      'parent_report_prefs',
      'parent_controls',
      'usage_time_days',
      'usage_time_clocks',
      'renewal_reminders_sent',
      'adult_journey_grants',
      'adult_journey_reached',
      'lesson_material_downloads',
    ]
    for (const table of tables) {
      const rows = await conn.sql.unsafe<{ count: number }[]>(
        `select count(*)::int as count from members.${table}`,
      )
      expect(rows[0]?.count).toBe(0)
    }
    const [fence] = await conn.sql`
      select account_id from members.account_deletion_fences where account_id = ${accountId}`
    expect(fence?.account_id).toBe(accountId)
    const [job] = await conn.sql<
      Array<{ id: string; prefixes: string[]; not_before: string; completed_at: string | null }>
    >`select id, prefixes, not_before, completed_at
      from members.creation_cleanup_jobs where account_id = ${accountId}`
    expect(job?.id).toBe(cleanupId)
    expect(job?.prefixes).toEqual([`creations/${accountId}/`, `creations/${profileId}/`])
    expect(new Date(job?.not_before ?? '').toISOString()).toBe(notBefore.toISOString())
    expect(job?.completed_at).toBeNull()
  })

  test('MP-47 (29/12): o nome de quem convidou sai com quem convidou e com quem recebeu', async () => {
    const inviters = new DrizzleInviteGiftInviterRepository(conn.db)
    const pedro = randomUUID()
    const familia = randomUUID()
    const outraFamilia = randomUUID()
    const now = new Date('2026-12-29T12:00:00.000Z')
    const recebido = `scholarship:${randomUUID()}`
    const outro = `scholarship:${randomUUID()}`
    const deOutraPessoa = `scholarship:${randomUUID()}`
    await inviters.record(
      { sourceId: recebido, userId: familia, firstName: 'Pedro', inviterAccountId: pedro },
      now,
    )
    await inviters.record(
      { sourceId: outro, userId: outraFamilia, firstName: 'Pedro', inviterAccountId: pedro },
      now,
    )
    await inviters.record(
      { sourceId: deOutraPessoa, userId: outraFamilia, firstName: 'Ana', inviterAccountId: null },
      now,
    )
    // Só a conta que recebeu lê o nome; a mesma origem com outra conta não troca a linha.
    expect([...(await inviters.firstNamesOf(familia, [recebido, outro]))]).toEqual([
      [recebido, 'Pedro'],
    ])
    await inviters.record(
      { sourceId: recebido, userId: outraFamilia, firstName: 'Rui', inviterAccountId: null },
      now,
    )
    expect((await inviters.firstNamesOf(familia, [recebido])).get(recebido)).toBe('Pedro')
    // O banco também recusa nome fora da régua e origem que não é de convite.
    await expect(
      inviters.record(
        {
          sourceId: `scholarship:${randomUUID()}`,
          userId: familia,
          firstName: ' Pedro',
          inviterAccountId: null,
        },
        now,
      ),
    ).rejects.toThrow()
    await expect(
      inviters.record(
        {
          sourceId: `manual:${randomUUID()}`,
          userId: familia,
          firstName: 'Pedro',
          inviterAccountId: null,
        },
        now,
      ),
    ).rejects.toThrow()

    const purge = (accountId: string) =>
      new DrizzleUserDataPurgeRepository(conn.db).purgeForUser({
        userIds: [accountId],
        accountId,
        cleanup: {
          id: randomUUID(),
          prefixes: [`creations/${accountId}/`],
          notBefore: new Date('2026-12-29T12:15:00.000Z'),
          createdAt: now,
        },
      })
    // Pedro pede a exclusão da conta: o nome dele sai das duas famílias; o da Ana fica.
    await purge(pedro)
    const left = await conn.sql<{ source_id: string }[]>`
      select source_id from members.invite_gift_inviters
      where source_id in (${recebido}, ${outro}, ${deOutraPessoa})`
    expect(left.map((row) => row.source_id)).toEqual([deOutraPessoa])
    // A família que recebeu o presente pede a exclusão: o nome guardado com ela também sai.
    await purge(outraFamilia)
    const [remaining] = await conn.sql<{ count: number }[]>`
      select count(*)::int as count from members.invite_gift_inviters
      where source_id = ${deOutraPessoa}`
    expect(remaining?.count).toBe(0)
  })

  test('espera reservas em voo no mesmo lock antes de instalar a cerca e apagar o índice', async () => {
    const accountId = randomUUID()
    const profileId = randomUUID()
    let releaseLock!: () => void
    let confirmLock!: () => void
    const locked = new Promise<void>((resolve) => {
      confirmLock = resolve
    })
    const release = new Promise<void>((resolve) => {
      releaseLock = resolve
    })
    const holder = conn.sql.begin(async (sql) => {
      await sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${profileId}`}, 0))`
      confirmLock()
      await release
    })
    await locked

    let settled = false
    const purge = new DrizzleUserDataPurgeRepository(conn.db)
      .purgeForUser({
        userIds: [accountId, profileId],
        accountId,
        cleanup: {
          id: randomUUID(),
          prefixes: [`creations/${accountId}/`, `creations/${profileId}/`],
          notBefore: new Date('2026-08-19T12:15:00.000Z'),
          createdAt: new Date('2026-08-19T12:00:00.000Z'),
        },
      })
      .finally(() => {
        settled = true
      })
    await Bun.sleep(30)
    expect(settled).toBe(false)

    releaseLock()
    await holder
    await purge
    expect(settled).toBe(true)
  })

  test('finalize sem a cerca de exclusão recusa sem apagar; com a cerca, purga o que chegou depois', async () => {
    // ⚠️ É a defesa contra o worker antigo que trata a limpeza de um PLANO do Pensa como
    // exclusão de conta: `{accountId: família, userIds: [perfil]}` apagaria tudo da família.
    const accountId = randomUUID()
    const profileId = randomUUID()
    const service = new PurgeUserDataService(new DrizzleUserDataPurgeRepository(conn.db))
    await addEntitlement(accountId)
    await addXp(profileId)

    let refused: unknown = null
    try {
      await service.finalize({ userId: accountId, profileIds: [profileId] })
    } catch (cause) {
      refused = cause
    }
    expect(refused).toBeInstanceOf(InvalidStateTransitionError)
    const count = async (table: string, column: string, id: string) =>
      (
        await conn.sql.unsafe<{ n: number }[]>(
          `select count(*)::int as n from members.${table} where ${column} = $1`,
          [id],
        )
      )[0]?.n
    expect(await count('entitlements', 'user_id', accountId)).toBe(1)
    expect(await count('xp_events', 'user_id', profileId)).toBe(1)
    expect(await count('account_deletion_fences', 'account_id', accountId)).toBe(0)
    expect(await count('creation_cleanup_jobs', 'account_id', accountId)).toBe(0)

    // A exclusão de verdade: a 1ª purga instala a cerca junto com o job do worker.
    await service.execute({ userId: accountId, profileIds: [profileId] })
    expect(await count('account_deletion_fences', 'account_id', accountId)).toBe(1)
    // Uma escrita que escapou antes da cerca some na segunda purga, pedida pelo worker.
    await addXp(profileId)
    await service.finalize({ userId: accountId, profileIds: [profileId] })
    expect(await count('xp_events', 'user_id', profileId)).toBe(0)
    expect(await count('entitlements', 'user_id', accountId)).toBe(0)
  })

  test('Molda Cenários: leva o espaço da conta inteiro e agenda os arquivos; o da equipe fica', async () => {
    const accountId = randomUUID()
    const profileId = randomUUID()
    const agora = new Date()
    const cenarios = new DrizzleCenariosRepository(conn.db)
    const montar = async (espacoId: string) => {
      const biblioteca = await cenarios.criarBiblioteca(
        { id: randomUUID(), espacoId, nome: 'Aventura', licenca: 'propria', criadoPor: profileId },
        10,
        agora,
      )
      const digest = randomUUID().replaceAll('-', '').repeat(2)
      await cenarios.reservarBlobs(
        espacoId,
        [{ digest, bytes: 10, tipo: 'modelo' }],
        agora,
        new Date(agora.getTime() + 3_600_000),
      )
      await cenarios.confirmarBlobs(
        espacoId,
        [{ digest, bytes: 10, tipoDoConteudo: 'model/gltf-binary' }],
        agora,
      )
      await cenarios.criarModelos(
        biblioteca!.id,
        [
          {
            id: randomUUID(),
            nome: 'Árvore',
            pasta: '',
            etiquetas: [],
            digest,
            bytes: 10,
            triangulos: 1,
            min: [0, 0, 0],
            max: [1, 1, 1],
            miniatura: null,
          },
        ],
        10,
        profileId,
        agora,
      )
      const mundo = await cenarios.criarMundo(
        { id: randomUUID(), espacoId, nome: 'Ilha', criadoPor: profileId },
        10,
        agora,
      )
      await cenarios.editarMundo(mundo!.id, { bibliotecas: [biblioteca!.id] }, agora)
      const id = randomUUID()
      await cenarios.criarCenario(
        {
          id,
          mundoId: mundo!.id,
          nome: 'Praia',
          documento: criarDocumentoVazio(id, 'Praia'),
          criadoPor: profileId,
        },
        10,
        agora,
      )
      await cenarios.gravarLote(
        {
          cenarioId: id,
          revisaoEsperada: 0,
          documento: criarDocumentoVazio(id, 'Praia nova'),
          comandos: [{ tipo: 'cenario.renomear', nome: 'Praia nova' }],
          operacaoId: randomUUID(),
          autorId: profileId,
        },
        agora,
      )
    }
    const daConta = await cenarios.espacoDaConta(accountId, 1000, agora)
    const daEquipe = await cenarios.espacoDaEquipe(1000, agora)
    // O espaço da conta tem o id dela: é o que deixa a purga saber o caminho dos arquivos.
    expect(daConta.id).toBe(accountId)
    await montar(daConta.id)
    await montar(daEquipe.id)

    await new PurgeUserDataService(new DrizzleUserDataPurgeRepository(conn.db)).execute({
      userId: accountId,
      profileIds: [profileId],
    })

    expect(await cenarios.espaco(accountId)).toBeNull()
    const sobrou = async (tabela: string) =>
      (
        await conn.sql.unsafe<{ n: number }[]>(`select count(*)::int as n from members.${tabela}`)
      )[0]?.n
    // Só o que é da equipe continua de pé, uma linha em cada tabela.
    for (const tabela of [
      'cenario_espacos',
      'cenario_blobs',
      'cenario_bibliotecas',
      'cenario_modelos',
      'cenario_mundos',
      'cenario_mundo_bibliotecas',
      'cenario_cenarios',
      'cenario_lotes',
    ])
      expect(`${tabela}: ${await sobrou(tabela)}`).toBe(`${tabela}: 1`)
    const [job] = await conn.sql<{ prefixes: string[] }[]>`
      select prefixes from members.creation_cleanup_jobs where account_id = ${accountId}`
    expect(job?.prefixes).toContain(`cenarios/${accountId}/`)
    expect(job?.prefixes).not.toContain(`cenarios/${daEquipe.id}/`)
  })
})
