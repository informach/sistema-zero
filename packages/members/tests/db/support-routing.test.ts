import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { eq, sql } from 'drizzle-orm'
import { GuardianHelpService } from '../../src/application/support-routing/guardian-help.service'
import { HelpRequestService } from '../../src/application/support-routing/help-request.service'
import {
  HelpRoutingCycleService,
  HelpRoutingStaffService,
} from '../../src/application/support-routing/help-routing-staff.service'
import { TeacherThreadsService } from '../../src/application/teacher-threads/teacher-threads.service'
import { LessonNotFoundError } from '../../src/domain/course/course.errors'
import type { HelpConversationWriter } from '../../src/domain/ports/support-routing.port'
import { createProfileAffiliationHttpDirectory } from '../../src/infrastructure/gateways/profile-affiliation-http.gateway'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  helpRequests,
  helpRouteEvents,
  helpRoutes,
  teacherMessages,
  teacherThreads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSupportRoutingRepository } from '../../src/infrastructure/persistence/drizzle/support-routing.repository'
import { DrizzleTeacherThreadRepository } from '../../src/infrastructure/persistence/drizzle/teacher-thread.repository'
import { createHelpConversationWriter } from '../../src/infrastructure/support-routing/help-conversation-writer'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const LESSON = randomUUID()
const SECTION = randomUUID()
const COURSE = randomUUID()
const SCHOOL = randomUUID()
const CLINIC = randomUUID()
const BODY_MARKER = 'DUVIDA_PRIVADA_QA_51c2'

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) =>
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: unknown }).code)
        : error instanceof Error
          ? error.name
          : String(error),
  )
}

/**
 * P1-14 no PostgreSQL real: roteamento, pedido guardado, recado, rota, histórico, leitura do
 * responsável e recuperação. Dublês rotulados apenas nos produtores externos: sessão de estudo e
 * guarda (Auth, validados pelos schemas do Core), a rota HTTP de vínculos do Auth (o adaptador real
 * roda sobre ela) e a conferência de aula (método real do LearningService, coberto em learning).
 */
describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-14: ajuda, recados e roteamento no PostgreSQL real',
  () => {
    let database: { connection: DbConnection; close(): Promise<void> }
    let repository: DrizzleSupportRoutingRepository
    let threads: TeacherThreadsService
    let service: HelpRequestService
    let guardian: GuardianHelpService
    let staff: HelpRoutingStaffService
    let cycle: HelpRoutingCycleService
    let now = new Date('2027-02-01T13:00:00.000Z')
    const clock = () => now
    const logs: string[] = []
    const logger: Logger = {
      debug: (message, context) => logs.push(JSON.stringify([message, context])),
      info: (message, context) => logs.push(JSON.stringify([message, context])),
      warn: (message, context) => logs.push(JSON.stringify([message, context])),
      error: (message, context) => logs.push(JSON.stringify([message, context])),
    }
    // Dublê da rota `/auth/internal/institution-links/check` (o adaptador real a consome).
    const activeLinks = new Set<string>()
    let linksDown = false
    const authChecks: string[] = []
    const fetchImpl = async (input: string | URL) => {
      const url = new URL(String(input))
      authChecks.push(url.pathname)
      if (linksDown) return new Response('fora', { status: 503 })
      const key = `${url.searchParams.get('subjectId')}:${url.searchParams.get('institutionId')}`
      return Response.json({ active: activeLinks.has(key), links: [] })
    }
    // Dublê da guarda (`/auth/internal/guardian-authorization`), validado pelo Core.
    const guardians = new Map<string, Set<string>>()
    let guardianDown = false
    const authority = {
      authorize: async (request: GuardianAuthorizationRequest) => {
        if (guardianDown) throw new Error('Auth fora')
        const allowed =
          request.permission === 'communicate' &&
          (guardians.get(request.actor.userId)?.has(request.profileId) ?? false)
        return GuardianAuthorizationDecisionSchema.parse({
          ...request,
          allowed,
          authorizationVersion: allowed ? 1 : null,
          validUntil: new Date(now.getTime() + 1_000).toISOString(),
        })
      },
    }
    // Escritor real com chave de falha para simular a fonte de recados pausada ou queda no meio.
    let writerFailure: 'none' | 'before' | 'after' = 'none'
    let realWriter: HelpConversationWriter
    const writer: HelpConversationWriter = {
      post: async (request) => {
        if (writerFailure === 'before') throw new Error('Fonte de recados pausada')
        const conversationId = await realWriter.post(request)
        if (writerFailure === 'after') throw new Error('Queda depois de gravar')
        return conversationId
      },
    }

    type Child = { profileId: string; accountId: string; sessionId: string; claims: string[] }
    const child = (claims: string[] = []): Child => ({
      profileId: randomUUID(),
      accountId: randomUUID(),
      sessionId: randomUUID(),
      claims,
    })
    // Dublê da sessão de estudo atestada pelo Auth, validada pelo schema do Core.
    const subjectOf = (who: Child, kind: 'learner' | 'adult' = 'learner') => ({
      preview: false,
      storage: {
        resolve: async () =>
          kind === 'adult'
            ? LearningStorageContextSchema.parse({
                kind: 'adult_account',
                accountId: who.accountId,
              })
            : LearningStorageContextSchema.parse({
                kind: 'learner_profile',
                scope: {
                  state: 'resolved',
                  actor: {
                    userId: who.accountId,
                    profileId: who.profileId,
                    sessionId: who.sessionId,
                  },
                  verifiedActor: {
                    actorId: who.accountId,
                    sessionId: who.sessionId,
                    familyId: randomUUID(),
                    kind: 'learner',
                    effectiveProfileId: who.profileId,
                    supportCaseId: null,
                    authorizationVersion: 1,
                  },
                  identity: {
                    kind: 'learner_profile',
                    profileId: who.profileId,
                    creatorAccountSnapshotId: who.accountId,
                  },
                  authorizationVersion: 1,
                  checkedAt: now.toISOString(),
                  validUntil: new Date(now.getTime() + 1_000).toISOString(),
                },
              }),
      },
    })
    const input = (who: Child) => ({
      subject: subjectOf(who),
      actor: { userId: who.profileId, accountId: who.accountId, privileged: false },
      claimedInstitutionIds: who.claims,
    })
    const lessonCommand = (
      body = `Não entendi o pulo ${BODY_MARKER}`,
      operationId = randomUUID(),
    ) => ({
      operationId,
      purpose: 'activity_help',
      origin: { kind: 'lesson_section', lessonId: LESSON, sectionId: SECTION },
      body,
    })
    const generalCommand = (body = `Dúvida geral ${BODY_MARKER}`, operationId = randomUUID()) => ({
      operationId,
      purpose: 'general_help',
      origin: { kind: 'general' },
      body,
    })
    const threadsOf = (profileId: string) =>
      database.connection.db
        .select()
        .from(teacherThreads)
        .where(eq(teacherThreads.userId, profileId))
    const messagesOf = async (profileId: string) =>
      database.connection.db
        .select({ id: teacherMessages.id, body: teacherMessages.body })
        .from(teacherMessages)
        .innerJoin(teacherThreads, eq(teacherThreads.id, teacherMessages.threadId))
        .where(eq(teacherThreads.userId, profileId))
    const requestsOf = (profileId: string) =>
      database.connection.db
        .select()
        .from(helpRequests)
        .where(eq(helpRequests.profileId, profileId))

    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      const db = database.connection.db
      repository = new DrizzleSupportRoutingRepository(db)
      threads = new TeacherThreadsService(new DrizzleTeacherThreadRepository(db), clock)
      realWriter = createHelpConversationWriter({ db, threads })
      service = new HelpRequestService({
        repository,
        affiliations: createProfileAffiliationHttpDirectory({
          baseUrl: 'http://auth.test',
          internalToken: 'token-interno-de-teste-0123',
          fetchImpl,
        }),
        writer,
        // Dublê da conferência de aula (o método real é `LearningService.helpOrigin`).
        lessons: {
          helpOrigin: async (_actor, _subject, lessonId, sectionId) => {
            if (lessonId !== LESSON || sectionId !== SECTION) throw new LessonNotFoundError()
            return {
              audience: 'kids' as const,
              courseId: COURSE,
              lessonId,
              title: 'Pulo do sapo · Parte 2',
              helpContext: {
                courseSlug: 'pulo-do-sapo',
                lessonId,
                sectionId,
                sectionTitle: 'Parte 2',
                revision: null,
                pending: [],
              },
            }
          },
        },
        clock,
        logger,
      })
      guardian = new GuardianHelpService({ authority, threads, repository, clock })
      staff = new HelpRoutingStaffService({ repository, clock })
      cycle = new HelpRoutingCycleService({ repository, requests: service, clock, logger })
    }, 120_000)

    afterAll(async () => {
      await database?.close()
    })

    beforeEach(() => {
      activeLinks.clear()
      linksDown = false
      guardianDown = false
      writerFailure = 'none'
      authChecks.length = 0
      now = new Date(now.getTime() + 60_000)
    })

    test('sem vínculo: a dúvida da aula vira recado do Sistema Zero com rota e histórico', async () => {
      const kid = child()
      const result = await service.request({ ...input(kid), command: lessonCommand() })
      expect(result.state).toBe('delivered')
      if (result.state !== 'delivered') throw new Error('não entregue')
      const [thread] = await threadsOf(kid.profileId)
      expect(thread).toMatchObject({
        id: result.conversationId,
        contextType: 'lesson_section',
        contextRef: `${LESSON}:${SECTION}`,
        workflowStatus: 'waiting_teacher',
      })
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
      const view = await staff.route(result.conversationId)
      expect(view.route).toMatchObject({
        owner: { kind: 'platform' },
        reason: 'no_active_affiliation',
        originKind: 'lesson_section',
        state: 'assigned',
      })
      expect(view.events.map((event) => event.kind)).toEqual(['routed', 'delivered'])
      expect(JSON.stringify(view)).not.toContain(BODY_MARKER)
      const [stored] = await requestsOf(kid.profileId)
      expect(stored?.body).toBeNull()
      // Equipe lê o recado na caixa existente (sem terceira caixa).
      const inbox = await threads.listForAdmin({
        staffUserId: randomUUID(),
        audience: 'kids',
        userIds: [kid.profileId],
        limit: 50,
        offset: 0,
      })
      expect(inbox.map((row) => row.id)).toEqual([result.conversationId])
    })

    test('com vínculo e sem principal: fica guardado com a família, sem recado nem equipe', async () => {
      const kid = child([SCHOOL])
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      const before = await staff.summary()
      const result = await service.request({ ...input(kid), command: generalCommand() })
      expect(result).toMatchObject({
        state: 'route_pending',
        reason: 'principal_required',
        version: 1,
      })
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
      const inbox = await threads.listForAdmin({
        staffUserId: randomUUID(),
        userIds: [kid.profileId, kid.accountId],
        limit: 50,
        offset: 0,
      })
      expect(inbox).toHaveLength(0)
      const after = await staff.summary()
      expect(after.pending.count).toBe(before.pending.count + 1)
      expect(JSON.stringify(after)).not.toContain(kid.profileId)
      expect(JSON.stringify(after)).not.toContain(BODY_MARKER)
      expect(authChecks).toEqual(['/auth/internal/institution-links/check'])
      const own = await service.listOwn(input(kid))
      expect(own.requests).toHaveLength(1)
      expect(own.requests[0]).toMatchObject({
        state: 'route_pending',
        body: expect.stringContaining(BODY_MARKER),
      })
    })

    test('vínculo que já terminou no Auth não segura o pedido: vai ao Sistema Zero', async () => {
      const kid = child([SCHOOL])
      const result = await service.request({ ...input(kid), command: generalCommand() })
      expect(result.state).toBe('delivered')
    })

    test('irmãos: um sem vínculo vai ao Sistema Zero, a irmã vinculada fica guardada', async () => {
      const brother = child()
      const sister = child([SCHOOL, CLINIC])
      activeLinks.add(`${sister.profileId}:${CLINIC}`)
      expect((await service.request({ ...input(brother), command: generalCommand() })).state).toBe(
        'delivered',
      )
      expect((await service.request({ ...input(sister), command: generalCommand() })).state).toBe(
        'route_pending',
      )
    })

    test('Auth fora com vínculos no token: 503 e nada gravado', async () => {
      const kid = child([SCHOOL])
      linksDown = true
      expect(await failure(service.request({ ...input(kid), command: generalCommand() }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      expect(await requestsOf(kid.profileId)).toHaveLength(0)
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
    })

    test('a criança não escolhe destino, dono, perfil nem contexto pelo corpo', async () => {
      const kid = child()
      const victim = child()
      for (const extra of [
        { owner: { kind: 'institution', institutionId: SCHOOL } },
        { institutionId: SCHOOL },
        { recipientId: randomUUID() },
        { profileId: victim.profileId },
      ])
        expect(
          await failure(
            service.request({ ...input(kid), command: { ...generalCommand(), ...extra } }),
          ),
        ).toBe('VALIDATION_ERROR')
      // Origem de outra aula/seção: recusada pela conferência real da origem.
      expect(
        await failure(
          service.request({
            ...input(kid),
            command: {
              ...lessonCommand(),
              origin: { kind: 'lesson_section', lessonId: LESSON, sectionId: randomUUID() },
            },
          }),
        ),
      ).toBe('LESSON_NOT_FOUND')
      // Tarefa institucional (F2) e oficina oficial (P1-15/16) não viram destino na F1.
      expect(
        await failure(
          service.request({
            ...input(kid),
            command: {
              ...lessonCommand(),
              origin: {
                kind: 'institution_assignment',
                institutionId: SCHOOL,
                assignmentId: randomUUID(),
              },
            },
          }),
        ),
      ).toBe('HELP_ORIGIN_INVALID')
      expect(
        await failure(
          service.request({
            ...input(kid),
            command: {
              ...lessonCommand(),
              origin: { kind: 'workshop_occurrence', occurrenceId: randomUUID() },
            },
          }),
        ),
      ).toBe('HELP_ROUTE_UNAVAILABLE')
      // Sessão de adulto não pede ajuda como criança.
      expect(
        await failure(
          service.request({
            ...input(kid),
            subject: subjectOf(kid, 'adult'),
            command: generalCommand(),
          }),
        ),
      ).toBe('ForbiddenError')
      expect(await requestsOf(kid.profileId)).toHaveLength(0)
      expect(await requestsOf(victim.profileId)).toHaveLength(0)
    })

    test('repetir a operação devolve o mesmo resultado; outro conteúdo é conflito', async () => {
      const kid = child()
      const command = generalCommand()
      const first = await service.request({ ...input(kid), command })
      const again = await service.request({ ...input(kid), command })
      expect(again).toEqual(first)
      expect(
        await failure(
          service.request({ ...input(kid), command: { ...command, body: 'Outro texto' } }),
        ),
      ).toBe('HELP_OPERATION_CONFLICT')
      // Mesmo operationId de outro perfil é outro pedido, sem vazar o primeiro.
      const other = child()
      expect((await service.request({ ...input(other), command })).state).toBe('delivered')
      expect(await threadsOf(kid.profileId)).toHaveLength(1)
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
    })

    test('duas tentativas simultâneas da mesma operação gravam um recado só', async () => {
      const kid = child()
      const command = generalCommand()
      const results = await Promise.allSettled(
        Array.from({ length: 4 }, () => service.request({ ...input(kid), command })),
      )
      const delivered = results.filter(
        (result) => result.status === 'fulfilled' && result.value.state === 'delivered',
      )
      expect(delivered.length).toBeGreaterThanOrEqual(1)
      expect(await threadsOf(kid.profileId)).toHaveLength(1)
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
    })

    test('falha ao gravar o recado: 503, pedido guardado e o ciclo conclui sem duplicar', async () => {
      const kid = child()
      writerFailure = 'before'
      const command = generalCommand()
      expect(await failure(service.request({ ...input(kid), command }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      const [stalled] = await requestsOf(kid.profileId)
      expect(stalled).toMatchObject({ state: 'delivering', attempts: 1 })
      expect(stalled?.body).toContain(BODY_MARKER)
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
      // Queda depois de gravar: a mensagem existe, o pedido não foi marcado.
      writerFailure = 'after'
      now = new Date(now.getTime() + 10 * 60_000)
      await cycle.runCycle()
      expect((await requestsOf(kid.profileId))[0]?.state).toBe('delivering')
      expect(await threadsOf(kid.profileId)).toHaveLength(1)
      // A próxima volta reaproveita a mesma mensagem e conversa (recado geral abriria outro).
      writerFailure = 'none'
      now = new Date(now.getTime() + 60 * 60_000)
      const run = await cycle.runCycle()
      expect(run.delivered).toBeGreaterThanOrEqual(1)
      const [done] = await requestsOf(kid.profileId)
      expect(done).toMatchObject({ state: 'delivered', body: null })
      expect(await threadsOf(kid.profileId)).toHaveLength(1)
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
      // A repetição da criança devolve o recado entregue.
      expect(await service.request({ ...input(kid), command })).toMatchObject({
        state: 'delivered',
        conversationId: done?.conversationId,
      })
    })

    test('só quem tem o lease grava a entrega; um segundo entregador espera', async () => {
      const kid = child()
      writerFailure = 'before'
      expect(await failure(service.request({ ...input(kid), command: generalCommand() }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      writerFailure = 'none'
      const [stalled] = await requestsOf(kid.profileId)
      if (!stalled) throw new Error('pedido ausente')
      const at = new Date(now.getTime() + 60 * 60_000)
      const first = await repository.acquireDelivery(stalled.id, at)
      if (first.kind !== 'acquired') throw new Error('lease não reservado')
      expect((await repository.acquireDelivery(stalled.id, at)).kind).toBe('busy')
      // Lease vencido: outro entregador reserva, e o lease antigo não conclui mais nada.
      const later = new Date(at.getTime() + 10 * 60_000)
      expect((await repository.acquireDelivery(stalled.id, later)).kind).toBe('acquired')
      expect(
        await failure(repository.finishDelivery(stalled.id, first.lease, randomUUID(), later)),
      ).toBe('HELP_ROUTE_UNAVAILABLE')
      const [still] = await requestsOf(kid.profileId)
      expect(still).toMatchObject({ state: 'delivering', conversationId: null })
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
      await repository.cancel(
        stalled.id,
        still?.version ?? 0,
        { kind: 'learner', id: kid.profileId },
        new Date(later.getTime() + 10 * 60_000),
      )
    })

    test('rajada de pedidos com o pool pequeno não trava (entrega sem segurar conexão)', async () => {
      // O pool desta bateria tem 5 conexões. Com a trava longa, cada entrega segurava uma e
      // esperava outra para gravar o recado: 8 ao mesmo tempo travavam até o timeout do banco.
      const kids = Array.from({ length: 8 }, () => child())
      const started = Date.now()
      const results = await Promise.all(
        kids.map((kid) => service.request({ ...input(kid), command: generalCommand() })),
      )
      expect(results.every((result) => result.state === 'delivered')).toBe(true)
      expect(Date.now() - started).toBeLessThan(10_000)
      for (const kid of kids) expect(await messagesOf(kid.profileId)).toHaveLength(1)
    }, 20_000)

    test('pedido parado em entregando pode ser cancelado pela criança e pelo responsável', async () => {
      const kid = child()
      const parent = { userId: randomUUID(), sessionId: randomUUID() }
      guardians.set(parent.userId, new Set([kid.profileId]))
      writerFailure = 'before'
      expect(await failure(service.request({ ...input(kid), command: generalCommand() }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      const [stalled] = await requestsOf(kid.profileId)
      if (!stalled) throw new Error('pedido ausente')
      const listed = await guardian.requests(parent, kid.profileId)
      expect(listed.requests).toEqual([
        expect.objectContaining({ id: stalled.id, state: 'delivering' }),
      ])
      const canceled = await guardian.cancel(parent, kid.profileId, stalled.id, {
        expectedVersion: stalled.version,
      })
      expect(canceled).toMatchObject({ state: 'canceled', body: null })
      writerFailure = 'none'
      now = new Date(now.getTime() + 60 * 60_000)
      await cycle.runCycle()
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
      // Entrega ainda não tentada (sem falha) não é cancelável: está em curso.
      const fresh = child()
      writerFailure = 'before'
      await failure(service.request({ ...input(fresh), command: generalCommand() }))
      writerFailure = 'none'
      const [again] = await requestsOf(fresh.profileId)
      await database.connection.db
        .update(helpRequests)
        .set({ attempts: 0 })
        .where(eq(helpRequests.id, again?.id ?? randomUUID()))
      expect(
        await failure(
          service.cancel({
            ...input(fresh),
            requestId: again?.id ?? randomUUID(),
            command: { expectedVersion: again?.version ?? 1 },
          }),
        ),
      ).toBe('HELP_INVALID_STATE')
    })

    test('lista de vínculos cheia no token e nenhum ativo: indisponível, não Sistema Zero', async () => {
      const claims = Array.from({ length: 10 }, () => randomUUID())
      const kid = child(claims)
      expect(await failure(service.request({ ...input(kid), command: generalCommand() }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      expect(await requestsOf(kid.profileId)).toHaveLength(0)
    })

    test('nova tentativa respeita a versão; sem vínculo, o pedido guardado é entregue', async () => {
      const kid = child([SCHOOL])
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      const pending = await service.request({ ...input(kid), command: generalCommand() })
      if (pending.state !== 'route_pending') throw new Error('não ficou pendente')
      const kept = await service.retry({
        ...input(kid),
        requestId: pending.requestId,
        command: { expectedVersion: 1 },
      })
      expect(kept).toMatchObject({ state: 'route_pending', version: 2 })
      expect(
        await failure(
          service.retry({
            ...input(kid),
            requestId: pending.requestId,
            command: { expectedVersion: 1 },
          }),
        ),
      ).toBe('HELP_VERSION_CONFLICT')
      // Duas abas leram a versão 1 antes da gravação: a escrita confere a versão de novo.
      expect(
        await failure(
          repository.keepPending(
            pending.requestId,
            1,
            'principal_required',
            { kind: 'learner', id: kid.profileId },
            now,
          ),
        ),
      ).toBe('HELP_VERSION_CONFLICT')
      activeLinks.clear()
      const delivered = await service.retry({
        ...input(kid),
        requestId: pending.requestId,
        command: { expectedVersion: 2 },
      })
      expect(delivered.state).toBe('delivered')
      if (delivered.state !== 'delivered') throw new Error('não entregue')
      const view = await staff.route(delivered.conversationId)
      expect(view.events.map((event) => event.kind)).toEqual([
        'pending',
        'retried',
        'retried',
        'delivered',
      ])
      // Outra criança não mexe no pedido.
      const stranger = child()
      expect(
        await failure(
          service.cancel({
            ...input(stranger),
            requestId: pending.requestId,
            command: { expectedVersion: 3 },
          }),
        ),
      ).toBe('HELP_NOT_FOUND')
    })

    test('responsável com permissão lê o recado e o pedido guardado; terceiro e queda não', async () => {
      const kid = child([SCHOOL])
      const parent = { userId: randomUUID(), sessionId: randomUUID() }
      const stranger = { userId: randomUUID(), sessionId: randomUUID() }
      guardians.set(parent.userId, new Set([kid.profileId]))
      // Recado entregue antes do vínculo.
      const delivered = await service.request({ ...input(kid), command: lessonCommand() })
      if (delivered.state !== 'delivered') throw new Error('não entregue')
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      const pending = await service.request({ ...input(kid), command: generalCommand() })
      if (pending.state !== 'route_pending') throw new Error('não ficou pendente')

      const list = await guardian.conversations(parent, kid.profileId, 0)
      expect(list.conversations).toEqual([
        expect.objectContaining({
          id: delivered.conversationId,
          owner: { kind: 'platform' },
          contextType: 'lesson_section',
        }),
      ])
      const opened = await guardian.conversation(
        parent,
        kid.profileId,
        delivered.conversationId,
        undefined,
      )
      expect(opened.messages).toHaveLength(1)
      expect(opened.nextCursor).toBeNull()
      expect(opened.messages[0]?.body).toContain(BODY_MARKER)
      // Ler como responsável não marca como lido pela criança.
      const [thread] = await threadsOf(kid.profileId)
      expect(thread?.studentLastReadAt?.getTime()).toBe(thread?.createdAt.getTime())
      const requests = await guardian.requests(parent, kid.profileId)
      expect(requests.requests).toEqual([
        expect.objectContaining({ id: pending.requestId, state: 'route_pending' }),
      ])

      expect(await failure(guardian.conversations(stranger, kid.profileId, 0))).toBe(
        'CONTENT_NOT_FOUND',
      )
      expect(await failure(guardian.requests(stranger, kid.profileId))).toBe('CONTENT_NOT_FOUND')
      // Conversa de outra criança pelo perfil autorizado: 404 sem revelar.
      const other = child()
      const otherResult = await service.request({ ...input(other), command: generalCommand() })
      if (otherResult.state !== 'delivered') throw new Error('não entregue')
      expect(
        await failure(
          guardian.conversation(parent, kid.profileId, otherResult.conversationId, undefined),
        ),
      ).toBe('CONTENT_NOT_FOUND')
      guardianDown = true
      expect(await failure(guardian.conversations(parent, kid.profileId, 0))).toBe(
        'PARENT_AUTHORITY_UNAVAILABLE',
      )
      guardianDown = false

      // Pedido guardado de outra criança pelo perfil autorizado: 404, e o pedido segue intacto.
      const cousin = child([SCHOOL])
      activeLinks.add(`${cousin.profileId}:${SCHOOL}`)
      const cousinPending = await service.request({ ...input(cousin), command: generalCommand() })
      if (cousinPending.state !== 'route_pending') throw new Error('não ficou pendente')
      expect(
        await failure(
          guardian.cancel(parent, kid.profileId, cousinPending.requestId, { expectedVersion: 1 }),
        ),
      ).toBe('HELP_NOT_FOUND')
      const [untouched] = await database.connection.db
        .select()
        .from(helpRequests)
        .where(eq(helpRequests.id, cousinPending.requestId))
      expect(untouched?.state).toBe('route_pending')

      // Responsável cancela o pedido guardado; a criança não o reenvia depois.
      const canceled = await guardian.cancel(parent, kid.profileId, pending.requestId, {
        expectedVersion: 1,
      })
      expect(canceled).toMatchObject({ state: 'canceled', body: null })
      expect(
        await failure(
          service.retry({
            ...input(kid),
            requestId: pending.requestId,
            command: { expectedVersion: 2 },
          }),
        ),
      ).toBe('HELP_INVALID_STATE')
      const [stored] = await database.connection.db
        .select()
        .from(helpRequests)
        .where(eq(helpRequests.id, pending.requestId))
      expect(stored?.body).toBeNull()
    })

    test('registros e histórico nunca levam o texto do pedido', async () => {
      const kid = child([SCHOOL])
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      await service.request({ ...input(kid), command: generalCommand() })
      expect(logs.join('\n')).not.toContain(BODY_MARKER)
      const events = await database.connection.db.select().from(helpRouteEvents)
      expect(JSON.stringify(events)).not.toContain(BODY_MARKER)
      const routes = await database.connection.db.select().from(helpRoutes)
      expect(JSON.stringify(routes)).not.toContain(BODY_MARKER)
    })

    test('CHECKs recusam pedido pendente sem motivo, entregue sem conversa e dono sem instituição', async () => {
      const db = database.connection.db
      const kid = child([SCHOOL])
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      const pending = await service.request({ ...input(kid), command: generalCommand() })
      if (pending.state !== 'route_pending') throw new Error('não ficou pendente')
      const violations = [
        sql`update members.help_requests set pending_reason = null where id = ${pending.requestId}`,
        sql`update members.help_requests set state = 'delivered' where id = ${pending.requestId}`,
        sql`update members.help_requests set body = null where id = ${pending.requestId}`,
        sql`update members.help_routes set owner_kind = 'institution', owner_institution_id = null where conversation_id in (select conversation_id from members.help_routes limit 1)`,
      ]
      for (const statement of violations) {
        const outcome = await db.execute(statement).then(
          () => 'aceitou',
          (error: unknown) => {
            const cause = (error as { cause?: { code?: string } }).cause
            return cause?.code ?? (error as { code?: string }).code ?? 'erro'
          },
        )
        expect(outcome).toBe('23514')
      }
    })
  },
)
