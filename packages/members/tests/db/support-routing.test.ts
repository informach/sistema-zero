import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'
import {
  AccountSessionLearningStorageContextSchema,
  type ConversationDeliveryLifecycleRequest,
  ConversationDeliveryLifecycleSchema,
  canonicalConversationDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import {
  StaffConversationAuthorizationSchema,
  type StaffConversationRequest,
} from '@sistemazero/core/staff'
import {
  ProfileAffiliationsRequestSchema,
  ProfileAffiliationsSnapshotSchema,
} from '@sistemazero/core/support-routing'
import { eq, sql } from 'drizzle-orm'
import { GuardianHelpService } from '../../src/application/support-routing/guardian-help.service'
import { HelpRequestService } from '../../src/application/support-routing/help-request.service'
import {
  HelpRoutingCycleService,
  HelpRoutingStaffService,
} from '../../src/application/support-routing/help-routing-staff.service'
import { LessonNotFoundError } from '../../src/domain/course/course.errors'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'
import type { HelpConversationWriter } from '../../src/domain/ports/support-routing.port'
import { createProfileAffiliationHttpDirectory } from '../../src/infrastructure/gateways/profile-affiliation-http.gateway'
import { assertCanonicalConversationSource } from '../../src/infrastructure/persistence/drizzle/conversation-source-control'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGuardianConversationReader } from '../../src/infrastructure/persistence/drizzle/guardian-conversation.reader'
import {
  accountDeletionFences,
  helpRequests,
  helpRouteEvents,
  helpRoutes,
  learningConversationStaffReads,
  learningConversationMessages as teacherMessages,
  learningConversations as teacherThreads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolWorkshopHelpConversations } from '../../src/infrastructure/persistence/drizzle/school-workshop-help.repository'
import { appendStaffConversationMessage } from '../../src/infrastructure/persistence/drizzle/staff-conversation.repository'
import { DrizzleSupportRoutingRepository } from '../../src/infrastructure/persistence/drizzle/support-routing.repository'
import { DrizzleSystemTeamConversationInboxReader } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-inbox.reader'
import { DrizzleSystemTeamConversationReadRepository } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-read.repository'
import { DrizzleSystemTeamConversationTargetReader } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-target.reader'
import { createHelpConversationWriter } from '../../src/infrastructure/support-routing/help-conversation-writer'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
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
    let service: HelpRequestService
    let guardian: GuardianHelpService
    const staffActor = { userId: randomUUID(), sessionId: randomUUID() }
    let staffDenied = false
    const staffAuthority = {
      async read(request: StaffConversationRequest) {
        return StaffConversationAuthorizationSchema.parse(
          staffDenied
            ? { state: 'denied', request }
            : {
                state: 'resolved',
                request,
                role: 'staff',
                userVersion: 1,
                checkedAt: clock().toISOString(),
                validUntil: new Date(clock().getTime() + 1000).toISOString(),
              },
        )
      },
    }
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
    // Dublê do contrato completo de vínculos Auth; o adaptador HTTP e as janelas são reais.
    const activeLinks = new Set<string>()
    let linksDown = false
    let affiliationLifetime = 1000,
      originLifetime = 1000,
      originFamilyDrift = false
    const authChecks: string[] = []
    const fetchImpl = async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      authChecks.push(url.pathname)
      if (linksDown) return new Response('fora', { status: 503 })
      if (
        url.pathname !== '/auth/internal/profile-help-affiliations' ||
        init?.method !== 'POST' ||
        typeof init.body !== 'string'
      )
        throw new Error('Contrato Auth inesperado')
      const request = ProfileAffiliationsRequestSchema.parse(JSON.parse(init.body))
      const activeInstitutionIds = [...activeLinks]
        .filter((key) => key.startsWith(`${request.profileId}:`))
        .map((key) => key.slice(request.profileId.length + 1))
        .sort()
      return Response.json(
        ProfileAffiliationsSnapshotSchema.parse({
          request,
          activeInstitutionIds,
          checkedAt: clock().toISOString(),
          validUntil: new Date(clock().getTime() + affiliationLifetime).toISOString(),
        }),
      )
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
      deliver: async (requestId) => {
        if (writerFailure === 'before') throw new Error('Fonte de recados pausada')
        const result = await realWriter.deliver(requestId)
        if (writerFailure === 'after') throw new Error('Queda depois de gravar')
        return result
      },
    }

    type Child = {
      profileId: string
      accountId: string
      sessionId: string
      familyId: string
      detailsVersion: number
      authorizerId: string
      claims: string[]
    }
    const children = new Map<string, Child>()
    const child = (claims: string[] = [], sharedUuid = false): Child => {
      const accountId = randomUUID()
      const who = {
        profileId: sharedUuid ? accountId : randomUUID(),
        accountId,
        authorizerId: accountId,
        detailsVersion: 1,
        sessionId: randomUUID(),
        familyId: randomUUID(),
        claims,
      }
      children.set(who.profileId, who)
      return who
    }
    // External Auth lifecycle protocol fixture; actual ledger, locks and cutover stay SQL-native.
    const lifecycle = {
      read: async (request: ConversationDeliveryLifecycleRequest) => {
        const records = request.profileIds.map((profileId) => {
          const who = children.get(profileId)
          return {
            profileId,
            profile: who
              ? {
                  profileId,
                  creatorAccountSnapshotId: who.accountId,
                  status: 'active',
                  admissionState: 'ready',
                  detailsVersion: who.detailsVersion,
                  createdAt: '2026-11-29T00:00:00.123456Z',
                  custody: { kind: 'family_account', familyId: who.familyId },
                }
              : null,
          }
        })
        return ConversationDeliveryLifecycleSchema.parse({
          source: 'auth-conversation-delivery-lifecycle-v1',
          request,
          records,
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 1000).toISOString(),
          snapshotHash: sha256Hex(canonicalConversationDeliveryLifecycle({ request, records })),
        })
      },
    }
    const inboxOf = async (profileId: string) => {
      const inbox = await new DrizzleSystemTeamConversationInboxReader(
        database.connection.db,
        clock,
      ).read(
        {
          state: 'resolved',
          request: { actor: { userId: randomUUID(), sessionId: randomUUID() }, action: 'read' },
          role: 'staff',
          userVersion: 1,
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 1000).toISOString(),
        },
        { audience: 'kids', subject: { kind: 'learner_profile', profileId }, limit: 50 },
      )
      return inbox.conversations
    }
    // Dublê da sessão de estudo atestada pelo Auth, validada pelo schema do Core.
    const subjectOf = (who: Child, kind: 'learner' | 'adult' = 'learner') => ({
      preview: false,
      storage: {
        resolve: async () =>
          kind === 'adult'
            ? AccountSessionLearningStorageContextSchema.parse({
                kind: 'adult_account',
                accountId: who.accountId,
              })
            : AccountSessionLearningStorageContextSchema.parse({
                kind: 'learner_profile',
                scope: {
                  state: 'resolved',
                  actor: {
                    userId: who.authorizerId,
                    profileId: who.profileId,
                    sessionId: who.sessionId,
                  },
                  verifiedActor: {
                    actorId: who.authorizerId,
                    sessionId: who.sessionId,
                    familyId: who.familyId,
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
      actor: { userId: who.profileId, accountId: who.authorizerId, privileged: false },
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
        .where(eq(teacherThreads.subjectId, profileId))
    const messagesOf = async (profileId: string) =>
      database.connection.db
        .select({ id: teacherMessages.id, body: teacherMessages.body })
        .from(teacherMessages)
        .innerJoin(teacherThreads, eq(teacherThreads.id, teacherMessages.conversationId))
        .where(eq(teacherThreads.subjectId, profileId))
    const requestsOf = (profileId: string) =>
      database.connection.db
        .select()
        .from(helpRequests)
        .where(eq(helpRequests.profileId, profileId))

    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      const db = database.connection.db
      repository = new DrizzleSupportRoutingRepository(db, clock)
      await activateEmptyConversationSourceFixture(db, clock)
      realWriter = createHelpConversationWriter({ db, lifecycle, clock })
      service = new HelpRequestService({
        repository,
        lifecycle,
        affiliations: createProfileAffiliationHttpDirectory({
          baseUrl: 'http://auth.test',
          internalToken: 'token-interno-de-teste-0123',
          fetchImpl,
          clock,
        }),
        writer,
        // Dublê do protocolo do LearningExecution.helpOrigin, nunca aprovação pedagógica ou licença real.
        lessons: {
          helpOrigin: async (_actor, subject, lessonId, sectionId) => {
            if (lessonId !== LESSON || sectionId !== SECTION) throw new LessonNotFoundError()
            const original = await subject.storage.resolve()
            if (original.kind !== 'learner_profile') throw new Error('Contexto infantil esperado')
            const context = AccountSessionLearningStorageContextSchema.parse({
                ...original,
                scope: {
                  ...original.scope,
                  verifiedActor: {
                    ...original.scope.verifiedActor,
                    familyId: originFamilyDrift
                      ? randomUUID()
                      : original.scope.verifiedActor.familyId,
                  },
                },
                executionWindow: {
                  checkedAt: clock().toISOString(),
                  validUntil: new Date(clock().getTime() + originLifetime).toISOString(),
                },
              }),
              window = captureLearningStorageWindow(context, clock)
            return {
              context,
              assertCurrent: window.assertCurrent,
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
      guardian = new GuardianHelpService({
        authority,
        reader: new DrizzleGuardianConversationReader(db, clock),
        repository,
        clock,
      })
      staff = new HelpRoutingStaffService({
        repository,
        clock,
        authority: staffAuthority,
        targets: new DrizzleSystemTeamConversationTargetReader(db, clock),
      })
      cycle = new HelpRoutingCycleService({ repository, requests: service, clock, logger })
    }, 120_000)

    afterAll(async () => {
      await database?.close()
    })

    beforeEach(() => {
      activeLinks.clear()
      linksDown = false
      affiliationLifetime = 1000
      originLifetime = 1000
      originFamilyDrift = false
      guardianDown = false
      writerFailure = 'none'
      staffDenied = false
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
      const view = await staff.route(staffActor, result.conversationId)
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
      const inbox = await inboxOf(kid.profileId)
      expect(inbox.map((row) => row.id)).toEqual([result.conversationId])
    })

    test('oficina ao vivo: a ajuda vai à equipe do encontro; oficina que não é da criança é recusada', async () => {
      const OCCURRENCE = randomUUID(),
        EDUCATOR = randomUUID(),
        kid = child(),
        other = child()
      const seats = new Map([[kid.profileId, OCCURRENCE]])
      // Dublê do LiveService.workshopHelpOrigin (vaga e acesso atuais têm teste próprio).
      const workshops = new HelpRequestService({
        ...(service as unknown as { deps: ConstructorParameters<typeof HelpRequestService>[0] })
          .deps,
        workshops: {
          workshopHelpOrigin: async (learnerId, occurrenceId) =>
            seats.get(learnerId) === occurrenceId
              ? {
                  educatorId: EDUCATOR,
                  // Oficina oficial: sem escola dona, a conversa é do Sistema Zero.
                  institutionId: null,
                  courseId: COURSE,
                  lessonId: LESSON,
                  title: 'Oficina · Sábado',
                }
              : null,
        },
      })
      const command = {
        ...lessonCommand(),
        origin: { kind: 'workshop_occurrence' as const, occurrenceId: OCCURRENCE },
      }
      const result = await workshops.request({ ...input(kid), command })
      expect(result.state).toBe('delivered')
      if (result.state !== 'delivered') throw new Error('não entregue')
      // Oficina oficial: a Caixa da equipe do Sistema Zero vê a conversa.
      expect((await inboxOf(kid.profileId)).map((row) => row.id)).toEqual([result.conversationId])
      const [thread] = await threadsOf(kid.profileId)
      expect(thread).toMatchObject({
        contextType: 'workshop_occurrence',
        contextRef: OCCURRENCE,
        workflowStatus: 'waiting_teacher',
      })
      const view = await staff.route(staffActor, result.conversationId)
      expect(view.route).toMatchObject({
        owner: { kind: 'platform' },
        reason: 'origin_owner',
        originKind: 'workshop_occurrence',
        state: 'assigned',
      })
      const routes = await database.connection.db
        .select({ responsibleAdultId: helpRoutes.responsibleAdultId })
        .from(helpRoutes)
        .where(eq(helpRoutes.firstRequestId, result.requestId))
      expect(routes).toEqual([{ responsibleAdultId: EDUCATOR }])
      // Outra criança, mesma oficina: sem vaga, nada é gravado.
      expect(await failure(workshops.request({ ...input(other), command: { ...command } }))).toBe(
        'HELP_ORIGIN_INVALID',
      )
      expect(await requestsOf(other.profileId)).toHaveLength(0)
      // E-7: a educadora da escola lê, responde e marca como lida a conversa do encontro.
      const school = new DrizzleSchoolWorkshopHelpConversations(database.connection.db, clock)
      const [listed] = await school.list([OCCURRENCE, randomUUID()], EDUCATOR)
      expect(listed).toMatchObject({
        id: result.conversationId,
        profileId: kid.profileId,
        occurrenceId: OCCURRENCE,
        unread: true,
      })
      expect(await school.list([randomUUID()], EDUCATOR)).toEqual([])
      expect(await school.origin(result.conversationId)).toEqual({
        occurrenceId: OCCURRENCE,
        profileId: kid.profileId,
      })
      const replyId = randomUUID()
      const reply = {
        id: replyId,
        conversationId: result.conversationId,
        body: 'Oi! Já vou te ajudar.',
        authorName: 'Paula',
      }
      expect((await school.reply(EDUCATOR, reply)).state).toBe('recorded')
      // Repetir o mesmo recado não duplica.
      expect((await school.reply(EDUCATOR, reply)).state).toBe('replayed')
      const opened = await school.read(result.conversationId, EDUCATOR)
      expect(opened.messages.map((message) => message.authorRole)).toEqual(['student', 'teacher'])
      expect(opened.messages[1]).toMatchObject({ authorId: EDUCATOR, authorName: 'Paula' })
      expect(opened.conversation).toMatchObject({
        workflowStatus: 'waiting_student',
        unread: false,
      })
      // A resposta fica na conversa da criança, que o responsável lê nos Recados.
      expect(await messagesOf(kid.profileId)).toHaveLength(2)
      // Conversa que não é de oficina não é lida por este caminho.
      const general = await service.request({ ...input(other), command: generalCommand() })
      if (general.state !== 'delivered') throw new Error('não entregue')
      expect(await school.origin(general.conversationId)).toBeNull()
      expect(
        await failure(
          school.reply(EDUCATOR, {
            ...reply,
            id: randomUUID(),
            conversationId: general.conversationId,
          }),
        ),
      ).toBe('CONTENT_NOT_FOUND')
    })

    test('F2 da P1-14: a oficina da turma da escola é da escola; a Caixa da equipe não a vê', async () => {
      const OCCURRENCE = randomUUID(),
        EDUCATOR = randomUUID(),
        kid = child()
      const workshops = new HelpRequestService({
        ...(service as unknown as { deps: ConstructorParameters<typeof HelpRequestService>[0] })
          .deps,
        workshops: {
          workshopHelpOrigin: async (learnerId, occurrenceId) =>
            learnerId === kid.profileId && occurrenceId === OCCURRENCE
              ? {
                  educatorId: EDUCATOR,
                  institutionId: SCHOOL,
                  courseId: COURSE,
                  lessonId: LESSON,
                  title: 'Oficina · Jogos do 5º ano',
                }
              : null,
        },
      })
      const before = await staff.summary(staffActor)
      const result = await workshops.request({
        ...input(kid),
        command: {
          ...lessonCommand(),
          origin: { kind: 'workshop_occurrence' as const, occurrenceId: OCCURRENCE },
        },
      })
      // Entregue de verdade (não fica guardado com a família): a escola tem quem receba.
      expect(result.state).toBe('delivered')
      if (result.state !== 'delivered') throw new Error('não entregue')
      const routes = await database.connection.db
        .select({
          ownerKind: helpRoutes.ownerKind,
          ownerInstitutionId: helpRoutes.ownerInstitutionId,
          responsibleAdultId: helpRoutes.responsibleAdultId,
          state: helpRoutes.state,
          reason: helpRoutes.reason,
        })
        .from(helpRoutes)
        .where(eq(helpRoutes.firstRequestId, result.requestId))
      expect(routes).toEqual([
        {
          ownerKind: 'institution',
          ownerInstitutionId: SCHOOL,
          responsibleAdultId: EDUCATOR,
          state: 'assigned',
          reason: 'origin_owner',
        },
      ])
      // Decisão da dona (10/12/2026): só a escola atende. A Caixa da equipe não lista, não abre
      // pelo id e não conta a conversa como "aguardando a equipe".
      expect(await inboxOf(kid.profileId)).toHaveLength(0)
      expect(await failure(staff.route(staffActor, result.conversationId))).toBe(
        'CONTENT_NOT_FOUND',
      )
      expect((await staff.summary(staffActor)).awaitingTeam.count).toBe(before.awaitingTeam.count)
      const other = child(),
        normal = await service.request({ ...input(other), command: generalCommand() }),
        proof = await staffAuthority.read({ actor: staffActor, action: 'read' })
      if (normal.state !== 'delivered' || proof.state !== 'resolved')
        throw new Error('Fonte da prova indisponível')
      const reads = new DrizzleSystemTeamConversationReadRepository(database.connection.db, clock),
        normalItem = {
          subject: { kind: 'learner_profile' as const, profileId: other.profileId },
          conversationId: normal.conversationId,
          throughSequence: 1,
        }
      expect(
        await failure(
          reads.mark(proof, {
            audience: 'kids',
            items: [
              normalItem,
              {
                subject: { kind: 'learner_profile', profileId: kid.profileId },
                conversationId: result.conversationId,
                throughSequence: 1,
              },
            ],
          }),
        ),
      ).toBe('CONTENT_NOT_FOUND')
      expect(
        await database.connection.db
          .select()
          .from(learningConversationStaffReads)
          .where(eq(learningConversationStaffReads.conversationId, normal.conversationId)),
      ).toHaveLength(0)
      expect(await reads.mark(proof, { audience: 'kids', items: [normalItem] })).toEqual({
        conversations: [{ id: normal.conversationId, readSequence: 1, changed: true }],
      })
      // A educadora da escola lê e responde; a família lê a conversa nos Recados.
      const school = new DrizzleSchoolWorkshopHelpConversations(database.connection.db, clock)
      const [listed] = await school.list([OCCURRENCE], EDUCATOR)
      expect(listed).toMatchObject({ id: result.conversationId, profileId: kid.profileId })
      expect(
        (
          await school.reply(EDUCATOR, {
            id: randomUUID(),
            conversationId: result.conversationId,
            body: 'Oi! Já vou te ajudar.',
            authorName: 'Paula',
          })
        ).state,
      ).toBe('recorded')
      expect(await messagesOf(kid.profileId)).toHaveLength(2)
    })

    test('equipe precisa de autoridade própria atual e cabeçalho factual para ler rotas', async () => {
      const kid = child(),
        result = await service.request({ ...input(kid), command: generalCommand() })
      if (result.state !== 'delivered') throw new Error('não entregue')
      staffDenied = true
      expect(await failure(staff.route(staffActor, result.conversationId))).toBe('ForbiddenError')
      expect(await failure(staff.summary(staffActor))).toBe('ForbiddenError')
      staffDenied = false
      expect(await failure(staff.route(staffActor, randomUUID()))).toBe('CONTENT_NOT_FOUND')
      expect((await staff.route(staffActor, result.conversationId)).route?.owner).toEqual({
        kind: 'platform',
      })
    })

    test('com vínculo e sem principal: fica guardado com a família, sem recado nem equipe', async () => {
      const kid = child([SCHOOL])
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      const before = await staff.summary(staffActor)
      const result = await service.request({ ...input(kid), command: generalCommand() })
      expect(result).toMatchObject({
        state: 'route_pending',
        reason: 'principal_required',
        version: 1,
      })
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
      const inbox = await inboxOf(kid.profileId)
      expect(inbox).toHaveLength(0)
      const after = await staff.summary(staffActor)
      expect(after.pending.count).toBe(before.pending.count + 1)
      expect(JSON.stringify(after)).not.toContain(kid.profileId)
      expect(JSON.stringify(after)).not.toContain(BODY_MARKER)
      expect(authChecks).toEqual(['/auth/internal/profile-help-affiliations'])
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

    test('vínculo criado depois do login é factual e Auth fora sem claims não fabrica atendimento SZ', async () => {
      const kid = child()
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      expect((await service.request({ ...input(kid), command: generalCommand() })).state).toBe(
        'route_pending',
      )
      const another = child()
      linksDown = true
      expect(await failure(service.request({ ...input(another), command: generalCommand() }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      expect(await requestsOf(another.profileId)).toHaveLength(0)
    })

    test('origem com outra família e atividade sem inspeção qualificada não gravam pedido', async () => {
      const kid = child()
      originFamilyDrift = true
      expect(await failure(service.request({ ...input(kid), command: lessonCommand() }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      originFamilyDrift = false
      expect(
        await failure(
          service.request({
            ...input(kid),
            command: {
              ...generalCommand(),
              purpose: 'activity_help',
              origin: { kind: 'activity', activityId: randomUUID(), revisionId: randomUUID() },
            },
          }),
        ),
      ).toBe('HELP_ROUTE_UNAVAILABLE')
      expect(await requestsOf(kid.profileId)).toHaveLength(0)
    })

    test('prazo curto da origem ou dos vínculos vence durante INSERT: aceite inteiro reverte', async () => {
      for (const source of ['origin', 'affiliations'] as const) {
        const kid = child(),
          command = source === 'origin' ? lessonCommand() : generalCommand(),
          { db, sql: connection } = database.connection,
          { helpRequestId } = await import('../../src/domain/support-routing/support-route'),
          requestId = helpRequestId(kid.profileId, command.operationId),
          key = `qa-help-accept:${requestId}`,
          held = Promise.withResolvers<number>(),
          release = Promise.withResolvers<void>()
        originLifetime = source === 'origin' ? 500 : 1000
        affiliationLifetime = source === 'affiliations' ? 500 : 1000
        await db.execute(
          sql.raw(
            `create function members.qa_help_accept_barrier() returns trigger language plpgsql as $$ begin if NEW.id='${requestId}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return NEW; end $$`,
          ),
        )
        await db.execute(
          sql`create trigger qa_help_accept_barrier before insert on members.help_requests for each row execute function members.qa_help_accept_barrier()`,
        )
        const holding = connection.begin(async (tx) => {
            const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
            if (!session) throw new Error('Sessão ausente')
            await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
            held.resolve(session.pid)
            await release.promise
          }),
          blocker = await held.promise,
          observed = failure(service.request({ ...input(kid), command }))
        try {
          let blocked = false
          const until = performance.now() + 400
          while (performance.now() < until) {
            const [state] = await connection<
              { blocked: boolean }[]
            >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))) as blocked`
            if (state?.blocked) {
              blocked = true
              break
            }
            await new Promise<void>((resolve) => setImmediate(resolve))
          }
          expect(blocked).toBe(true)
          now = new Date(now.getTime() + 501)
          release.resolve()
          await holding
          expect(await observed).toBe('LEARNING_IDENTITY_UNAVAILABLE')
          expect(await requestsOf(kid.profileId)).toHaveLength(0)
          expect(await threadsOf(kid.profileId)).toHaveLength(0)
          expect(await messagesOf(kid.profileId)).toHaveLength(0)
        } finally {
          release.resolve()
          await holding
          await observed
          await db.execute(sql`drop trigger qa_help_accept_barrier on members.help_requests`)
          await db.execute(sql`drop function members.qa_help_accept_barrier()`)
        }
      }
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
      // Lost ACK after the atomic commit: both message and delivered ledger already exist.
      writerFailure = 'after'
      now = new Date(now.getTime() + 10 * 60_000)
      await cycle.runCycle()
      expect((await requestsOf(kid.profileId))[0]?.state).toBe('delivered')
      expect(await threadsOf(kid.profileId)).toHaveLength(1)
      // The next recovery cycle must not dispatch a committed delivery again.
      writerFailure = 'none'
      now = new Date(now.getTime() + 60 * 60_000)
      const run = await cycle.runCycle()
      expect(run.delivered).toBe(0)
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

    test('entregadores concorrentes usam locks nativos e confirmam mensagem e recibo uma única vez', async () => {
      const kid = child(),
        { sql: connection } = database.connection
      writerFailure = 'before'
      await failure(service.request({ ...input(kid), command: generalCommand() }))
      writerFailure = 'none'
      const [stalled] = await requestsOf(kid.profileId)
      if (!stalled) throw new Error('Pedido ausente')
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>(),
        holding = connection.begin(async (tx) => {
          const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
          if (!session) throw new Error('Sessão ausente')
          await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${kid.accountId}`},0))`
          held.resolve(session.pid)
          await release.promise
        }),
        blocker = await held.promise,
        work = Promise.all([realWriter.deliver(stalled.id), realWriter.deliver(stalled.id)])
      try {
        let blocked = false
        const deadline = performance.now() + 700
        while (performance.now() < deadline) {
          const [row] = await connection<
            { count: number }[]
          >`select count(*)::int as count from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))`
          if ((row?.count ?? 0) >= 2) {
            blocked = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        release.resolve()
        await holding
        const results = await work
        expect(results[0]?.conversationId).toBe(results[1]?.conversationId)
        expect(results.every((result) => result.state === 'delivered')).toBe(true)
        expect(await messagesOf(kid.profileId)).toHaveLength(1)
        expect(await threadsOf(kid.profileId)).toHaveLength(1)
        expect((await requestsOf(kid.profileId))[0]?.version).toBe(stalled.version + 1)
      } finally {
        release.resolve()
        await holding
        await work
      }
    })

    test('selector de recuperação é readonly e lease antigo ativo impede cancelar até expirar', async () => {
      const kid = child(),
        { db } = database.connection
      writerFailure = 'before'
      await failure(service.request({ ...input(kid), command: generalCommand() }))
      writerFailure = 'none'
      const [stalled] = await requestsOf(kid.profileId)
      if (!stalled) throw new Error('Pedido ausente')
      const leaseUntil = new Date(now.getTime() + 60_000)
      await db.update(helpRequests).set({ leaseUntil }).where(eq(helpRequests.id, stalled.id))
      expect(
        await failure(
          service.cancel({
            ...input(kid),
            requestId: stalled.id,
            command: { expectedVersion: stalled.version },
          }),
        ),
      ).toBe('HELP_INVALID_STATE')
      const later = new Date(now.getTime() + 10 * 60_000)
      expect((await repository.listStalled(later, 100)).some((row) => row.id === stalled.id)).toBe(
        true,
      )
      expect((await repository.listStalled(later, 100)).some((row) => row.id === stalled.id)).toBe(
        true,
      )
      expect((await requestsOf(kid.profileId))[0]).toMatchObject({
        version: stalled.version,
        attempts: stalled.attempts,
        leaseUntil,
      })
      now = later
      expect(
        (
          await service.cancel({
            ...input(kid),
            requestId: stalled.id,
            command: { expectedVersion: stalled.version },
          })
        ).state,
      ).toBe('canceled')
      expect((await requestsOf(kid.profileId))[0]).toMatchObject({
        body: null,
        route: null,
        pendingReason: null,
        nextAttemptAt: null,
        leaseUntil: null,
      })
      expect(await failure(realWriter.deliver(stalled.id))).toBe('HELP_INVALID_STATE')
      expect(await threadsOf(kid.profileId)).toHaveLength(0)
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

    test('claims antigos cheios não substituem a fonte completa atual sem vínculos', async () => {
      const claims = Array.from({ length: 10 }, () => randomUUID())
      const kid = child(claims)
      expect((await service.request({ ...input(kid), command: generalCommand() })).state).toBe(
        'delivered',
      )
      expect(await requestsOf(kid.profileId)).toHaveLength(1)
      expect(await threadsOf(kid.profileId)).toHaveLength(1)
      expect(authChecks).toEqual(['/auth/internal/profile-help-affiliations'])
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
      const currentContext = await subjectOf(kid).storage.resolve()
      if (currentContext.kind !== 'learner_profile') throw new Error('Perfil esperado na fixture.')
      expect(
        await failure(
          repository.keepPending(
            pending.requestId,
            1,
            'principal_required',
            { kind: 'learner', id: kid.profileId },
            now,
            {
              context: currentContext,
              lifecycle: await lifecycle.read({
                purpose: 'conversation_delivery',
                operationId: pending.requestId,
                profileIds: [kid.profileId],
              }),
            },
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
      const view = await staff.route(staffActor, delivered.conversationId)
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

    test('Mesa da família, lote 6: o responsável retira o recado que ninguém respondeu', async () => {
      const kid = child()
      const parent = { userId: randomUUID(), sessionId: randomUUID() }
      const stranger = { userId: randomUUID(), sessionId: randomUUID() }
      guardians.set(parent.userId, new Set([kid.profileId]))
      const delivered = await service.request({ ...input(kid), command: lessonCommand() })
      if (delivered.state !== 'delivered') throw new Error('não entregue')

      // A lista traz o começo da última mensagem, quem escreveu e se dá para retirar.
      const list = await guardian.conversations(parent, kid.profileId, 0)
      const [summary] = list.conversations
      expect(summary).toMatchObject({
        id: delivered.conversationId,
        workflowStatus: 'waiting_teacher',
        lastMessageRole: 'student',
        lastMessageSequence: 1,
        withdrawable: true,
      })
      expect(summary?.lastMessagePreview).toContain('Não entendi o pulo')
      const seen = { expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' } }

      // Terceiro e conversa de outra criança: 404 sem revelar.
      expect(
        await failure(guardian.withdraw(stranger, kid.profileId, delivered.conversationId, seen)),
      ).toBe('CONTENT_NOT_FOUND')
      const other = child()
      const otherResult = await service.request({ ...input(other), command: generalCommand() })
      if (otherResult.state !== 'delivered') throw new Error('não entregue')
      expect(
        await failure(guardian.withdraw(parent, kid.profileId, otherResult.conversationId, seen)),
      ).toBe('CONTENT_NOT_FOUND')
      // Estado que o responsável viu não é o de agora: 409 de versão, nada muda.
      expect(
        await failure(
          guardian.withdraw(parent, kid.profileId, delivered.conversationId, {
            expected: { lastMessageSequence: 2, workflowStatus: 'waiting_teacher' },
          }),
        ),
      ).toBe('HELP_VERSION_CONFLICT')

      // Duas abas ao mesmo tempo: uma retira, a outra recebe o conflito.
      const results = await Promise.allSettled([
        guardian.withdraw(parent, kid.profileId, delivered.conversationId, seen),
        guardian.withdraw(parent, kid.profileId, delivered.conversationId, seen),
      ])
      const ok = results.filter((r) => r.status === 'fulfilled')
      const refused = results.flatMap((r) =>
        r.status === 'rejected' ? [(r.reason as { code?: string }).code] : [],
      )
      expect(ok).toHaveLength(1)
      expect(refused).toEqual(['HELP_VERSION_CONFLICT'])
      const withdrawn = ok[0]?.status === 'fulfilled' ? ok[0].value : null
      expect(withdrawn).toMatchObject({
        id: delivered.conversationId,
        workflowStatus: 'resolved',
        withdrawable: false,
      })
      const [thread] = await database.connection.db
        .select()
        .from(teacherThreads)
        .where(eq(teacherThreads.id, delivered.conversationId))
      expect(thread?.workflowStatus).toBe('resolved')
      expect(thread?.lastMessageSequence).toBe(1)
      const events = await database.connection.db
        .select()
        .from(helpRouteEvents)
        .where(eq(helpRouteEvents.conversationId, delivered.conversationId))
      const canceled = events.filter((event) => event.kind === 'canceled')
      expect(canceled).toHaveLength(1)
      expect(canceled[0]).toMatchObject({ actorKind: 'guardian', reason: 'guardian_withdrawn' })
      // Retirar de novo: já está resolvida.
      expect(
        await failure(
          guardian.withdraw(parent, kid.profileId, delivered.conversationId, {
            expected: { lastMessageSequence: 1, workflowStatus: 'resolved' },
          }),
        ),
      ).toBe('HELP_INVALID_STATE')

      // A equipe já respondeu: não dá mais para retirar.
      const answered = await service.request({ ...input(kid), command: lessonCommand() })
      if (answered.state !== 'delivered') throw new Error('não entregue')
      await database.connection.db.transaction(async (tx) => {
        await assertCanonicalConversationSource(tx)
        await appendStaffConversationMessage(
          tx,
          {
            kind: 'learner_profile',
            profileId: kid.profileId,
            creatorAccountSnapshotId: kid.accountId,
          },
          {
            subject: { kind: 'learner_profile', profileId: kid.profileId },
            scope: { audience: 'kids', scopeKey: 'profile' },
          },
          {
            id: randomUUID(),
            conversationId: answered.conversationId,
            body: 'Olha o passo 2.',
            authorName: 'Equipe',
          },
          staffActor.userId,
          now,
        )
        // A criança escreve de novo e a conversa volta a esperar a equipe.
        await tx
          .update(teacherThreads)
          .set({ workflowStatus: 'waiting_teacher' })
          .where(eq(teacherThreads.id, answered.conversationId))
      })
      const afterReply = await guardian.conversations(parent, kid.profileId, 0)
      // A mesma aula volta à mesma conversa: a sequência é a de agora, não a do começo.
      const replied = afterReply.conversations.find((c) => c.id === answered.conversationId)
      expect(replied).toMatchObject({
        lastMessageRole: 'teacher',
        lastMessagePreview: 'Olha o passo 2.',
        withdrawable: false,
      })
      expect(
        await failure(
          guardian.withdraw(parent, kid.profileId, answered.conversationId, {
            expected: {
              lastMessageSequence: replied?.lastMessageSequence ?? -1,
              workflowStatus: 'waiting_teacher',
            },
          }),
        ),
      ).toBe('HELP_INVALID_STATE')
    })

    test('uma falha no recibo reverte mensagem, conversa, rota e evento juntos', async () => {
      const kid = child(),
        command = generalCommand(),
        db = database.connection.db
      const failId = (await import('../../src/domain/support-routing/support-route')).helpRequestId(
        kid.profileId,
        command.operationId,
      )
      await db.execute(
        sql.raw(
          `create function members.qa_help_receipt_failure() returns trigger language plpgsql as $$ begin if NEW.id='${failId}'::uuid and NEW.state='delivered' then raise exception 'PRIVATE_RECEIPT_BODY'; end if; return NEW; end $$`,
        ),
      )
      await db.execute(
        sql`create trigger qa_help_receipt_failure before update on members.help_requests for each row execute function members.qa_help_receipt_failure()`,
      )
      try {
        expect(await failure(service.request({ ...input(kid), command }))).toBe(
          'HELP_ROUTE_UNAVAILABLE',
        )
        expect(await threadsOf(kid.profileId)).toHaveLength(0)
        expect(await messagesOf(kid.profileId)).toHaveLength(0)
        expect((await requestsOf(kid.profileId))[0]?.state).toBe('delivering')
        const routes = await db
          .select()
          .from(helpRoutes)
          .where(eq(helpRoutes.subjectId, kid.profileId))
        expect(routes).toHaveLength(0)
        const events = await db
          .select()
          .from(helpRouteEvents)
          .where(eq(helpRouteEvents.requestId, failId))
        expect(events.map((event) => event.kind)).toEqual(['routed'])
        expect(logs.join(' ')).not.toContain('PRIVATE_RECEIPT_BODY')
      } finally {
        await db.execute(sql`drop trigger qa_help_receipt_failure on members.help_requests`)
        await db.execute(sql`drop function members.qa_help_receipt_failure()`)
      }
      expect((await service.request({ ...input(kid), command })).state).toBe('delivered')
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
    })

    test('o ciclo não adota nova custódia; mudança inócua de detalhes não bloqueia a origem aceita', async () => {
      const kid = child(),
        command = generalCommand(),
        originalFamily = kid.familyId
      writerFailure = 'before'
      expect(await failure(service.request({ ...input(kid), command }))).toBe(
        'HELP_ROUTE_UNAVAILABLE',
      )
      writerFailure = 'none'
      kid.familyId = randomUUID()
      now = new Date(now.getTime() + 10 * 60_000)
      await cycle.runCycle()
      expect(await messagesOf(kid.profileId)).toHaveLength(0)
      expect((await requestsOf(kid.profileId))[0]?.state).toBe('delivering')
      kid.familyId = originalFamily
      kid.detailsVersion += 1
      now = new Date(now.getTime() + 60 * 60_000)
      await cycle.runCycle()
      expect((await requestsOf(kid.profileId))[0]?.state).toBe('delivered')
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
    })

    test('criador removido e UUID adulto igual não cercam a criança nem o guardião atual', async () => {
      const kid = child([], true),
        parent = { userId: randomUUID(), sessionId: randomUUID() }
      kid.authorizerId = parent.userId
      guardians.set(parent.userId, new Set([kid.profileId]))
      await database.connection.db
        .insert(accountDeletionFences)
        .values({ accountId: kid.accountId, createdAt: clock() })
      const delivered = await service.request({ ...input(kid), command: generalCommand() })
      if (delivered.state !== 'delivered') throw new Error('Conversa infantil não entregue.')
      const opened = await guardian.conversation(
        parent,
        kid.profileId,
        delivered.conversationId,
        undefined,
      )
      expect(opened.messages).toHaveLength(1)
      expect(JSON.stringify(opened)).not.toContain('creatorAccountSnapshotId')
      const [row] = await threadsOf(kid.profileId)
      expect(row).toMatchObject({
        subjectKind: 'learner_profile',
        subjectId: kid.profileId,
        creatorAccountSnapshotId: kid.accountId,
      })
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      kid.claims = [SCHOOL]
      const pending = await service.request({ ...input(kid), command: generalCommand() })
      if (pending.state !== 'route_pending') throw new Error('Pedido não ficou guardado.')
      expect(
        (
          await guardian.cancel(parent, kid.profileId, pending.requestId, {
            expectedVersion: pending.version,
          })
        ).state,
      ).toBe('canceled')
      expect(await messagesOf(kid.profileId)).toHaveLength(1)
    })

    test('janela factual vence depois da mensagem e antes do recibo: TX inteira reverte', async () => {
      const kid = child(),
        command = generalCommand(),
        { db, sql: connection } = database.connection
      writerFailure = 'before'
      await failure(service.request({ ...input(kid), command }))
      writerFailure = 'none'
      const [request] = await requestsOf(kid.profileId)
      if (!request) throw new Error('Pedido de teste ausente')
      const key = `qa-help-final:${request.id}`,
        held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      await db.execute(
        sql.raw(
          `create function members.qa_help_final_barrier() returns trigger language plpgsql as $$ begin if NEW.id='${request.id}'::uuid and NEW.state='delivered' then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return NEW; end $$`,
        ),
      )
      await db.execute(
        sql`create trigger qa_help_final_barrier before update on members.help_requests for each row execute function members.qa_help_final_barrier()`,
      )
      const holding = connection.begin(async (tx) => {
          const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
          if (!session) throw new Error('Sessão ausente')
          await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
          held.resolve(session.pid)
          await release.promise
        }),
        blocker = await held.promise,
        observed = failure(realWriter.deliver(request.id))
      try {
        let blocked = false
        const until = performance.now() + 700
        while (performance.now() < until) {
          const [state] = await connection<
            { blocked: boolean }[]
          >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))) as blocked`
          if (state?.blocked) {
            blocked = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        now = new Date(now.getTime() + 1001)
        release.resolve()
        await holding
        expect(await observed).toBe('CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE')
        expect(await messagesOf(kid.profileId)).toHaveLength(0)
        expect(await threadsOf(kid.profileId)).toHaveLength(0)
        expect((await requestsOf(kid.profileId))[0]?.state).toBe('delivering')
        expect(
          await db.select().from(helpRoutes).where(eq(helpRoutes.subjectId, kid.profileId)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await holding
        await observed
        await db.execute(sql`drop trigger qa_help_final_barrier on members.help_requests`)
        await db.execute(sql`drop function members.qa_help_final_barrier()`)
      }
    })

    test('leitura própria e familiar não adotam pedido histórico sem origem aceita', async () => {
      const kid = child([SCHOOL]),
        parent = { userId: randomUUID(), sessionId: randomUUID() }
      activeLinks.add(`${kid.profileId}:${SCHOOL}`)
      guardians.set(parent.userId, new Set([kid.profileId]))
      const pending = await service.request({ ...input(kid), command: generalCommand() })
      if (pending.state !== 'route_pending') throw new Error('Pedido não ficou guardado')
      await database.connection.db.execute(
        sql`update ${helpRequests} set delivery=delivery-'learningSource' where id=${pending.requestId}::uuid`,
      )
      expect(await failure(service.listOwn(input(kid)))).toBe(
        'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED',
      )
      expect(await failure(guardian.requests(parent, kid.profileId))).toBe(
        'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED',
      )
      expect((await requestsOf(kid.profileId))[0]?.body).toContain(BODY_MARKER)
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
