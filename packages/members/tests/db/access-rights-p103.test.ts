import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  AccessAction,
  AccessDecision,
  AccessGrant,
  ResourceRef,
} from '@sistemazero/core/access-rights'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { eq, sql } from 'drizzle-orm'
import { AccessDecisionService } from '../../src/application/access-rights/access-decision.service'
import { AccessOperationsService } from '../../src/application/access-rights/access-operations.service'
import { MembersAccessPolicyAuthority } from '../../src/application/access-rights/access-policy.authority'
import { AccessShadowService } from '../../src/application/access-rights/access-shadow.service'
import { GuardianCoverageService } from '../../src/application/access-rights/guardian-coverage.service'
import { WorkAccessResolver } from '../../src/application/access-rights/work-access.resolver'
import { WorkContinuityService } from '../../src/application/access-rights/work-continuity.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import {
  type AccessSourceCommand,
  AccessSourceCommandSchema,
} from '../../src/domain/access-rights/source-command'
import { projectWorkContinuity } from '../../src/domain/access-rights/work-continuity'
import { EntitlementConflictError } from '../../src/domain/entitlement/entitlement.errors'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleAccessRightsOperationsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights-operations.repository'
import { DrizzleWorkOwnership } from '../../src/infrastructure/persistence/drizzle/access-work-ownership.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  accessSourceEndings,
  accessWorkContinuity,
  creations,
  entitlements,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const DAY = 86_400_000
/**
 * Recusa de uma promessa do banco. No Bun 1.3.11, `expect(promessa).rejects` sobre uma
 * transação do Drizzle/postgres-js deixa a transação parada depois do BEGIN.
 */
async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  )
}
const logger = createLogger({ level: 'error' })
const game: ResourceRef = { kind: 'arquipelago', worldRef: 'vagalume' }
const studio: ResourceRef = { kind: 'free_tool', tool: 'studio' }
const T0 = new Date('2026-12-01T12:00:00.000Z')
const T1 = new Date(T0.getTime() + 30 * DAY)

let clockNow = T0
const clock = () => clockNow
const at = (date: Date) => {
  clockNow = date
}

/**
 * Dublê de contrato do Auth (`AccessIdentityScope`, validado pelo schema do Core). A prova
 * integrada com o Auth real e a família durável depende da P1-02 (D1–D4 em direitos-acesso.md).
 */
function identityDouble(admission: 'ready' | 'pending' = 'ready') {
  return {
    scope: async (_actor: VerifiedActor, selection: { profileId: string }) => ({
      profileId: selection.profileId,
      admission,
      actorAllowed: true,
      authorizationVersion: 1,
      validUntil: new Date(clockNow.getTime() + 2_000).toISOString(),
    }),
  }
}

function learner(profileId: string): VerifiedActor {
  return {
    actorId: randomUUID(),
    sessionId: randomUUID(),
    familyId: null,
    kind: 'learner',
    effectiveProfileId: profileId,
    supportCaseId: null,
    authorizationVersion: 1,
  }
}

/** Auth contract double for Members SQL only; real own-session proofs live in Auth SQL. */
const teamActor = (userId: string) => ({ userId, sessionId: randomUUID() })

function grant(
  source: AccessSourceCommand['source'],
  beneficiary: AccessSourceCommand['beneficiary'],
  resource: ResourceRef,
  endsAt: Date | null,
  actions: AccessAction[] = ['start', 'continue', 'edit', 'execute', 'read', 'export'],
  startsAt = T0,
): AccessGrant {
  return {
    id: randomUUID(),
    beneficiary,
    source,
    resource,
    actions,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt?.toISOString() ?? null,
    policyVersion: 'p103-sql-v1',
    status: 'active',
  }
}

function profileSource(
  profileId: string,
  kind: AccessSourceCommand['source']['kind'],
  resources: readonly ResourceRef[],
  endsAt: Date | null,
  startsAt = T0,
): AccessSourceCommand {
  const source = { kind, id: randomUUID(), version: 1 }
  const beneficiary = { kind: 'profile' as const, profileId }
  return {
    operationId: randomUUID(),
    expectedVersion: 0,
    source,
    beneficiary,
    profileCapacity: null,
    state: 'confirmed',
    grants: resources.map((resource) =>
      grant(source, beneficiary, resource, endsAt, undefined, startsAt),
    ),
  }
}

describe.skipIf(!accessRightsDatabaseUrl)('P1-03 no PostgreSQL real: cenários e operação', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let rights: DrizzleAccessRightsRepository
  let operations: DrizzleAccessRightsOperationsRepository
  let ownership: DrizzleWorkOwnership
  let decisions: AccessDecisionService
  let continuity: WorkContinuityService
  let works: WorkAccessResolver
  let ops: AccessOperationsService

  async function expectContinuityBoundary(
    profileId: string,
    work: Awaited<ReturnType<typeof creation>>,
    action: 'edit' | 'export',
    end: number,
  ) {
    const selection = { profileId, resource: work, action }
    const evidence = await rights.evidence(selection)
    // A borda civil é exata; ler SQL e gravar a auditoria consome tempo físico real.
    expect(licenseCoverage(selection, evidence, new Date(end - 1)).state).toBe('covered')
    expect(licenseCoverage(selection, evidence, new Date(end)).state).toBe('expired')
  }

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const db = database.connection.db
    rights = new DrizzleAccessRightsRepository(db)
    operations = new DrizzleAccessRightsOperationsRepository(db, clock)
    ownership = new DrizzleWorkOwnership(db)
    decisions = new AccessDecisionService({
      identity: identityDouble(),
      policy: new MembersAccessPolicyAuthority({
        parentControls: { forChild: async () => DEFAULT_PARENT_CONTROLS },
        usage: { today: async () => ({ blocked: false }) },
        ownership,
        clock,
        logger,
      }),
      rights,
      clock,
      id: () => randomUUID(),
      logger,
    })
    continuity = new WorkContinuityService({ rights, operations, ownership, clock, logger })
    works = new WorkAccessResolver({ decisions, ownership })
    ops = new AccessOperationsService({
      operations,
      rights,
      clock,
      logger,
      admin: {
        read: async (request) => ({
          state: 'resolved',
          request,
          role: 'admin',
          userVersion: 1,
          checkedAt: clock().toISOString(),
          validUntil: new Date(clockNow.getTime() + 2000).toISOString(),
        }),
      },
    })
  }, 120_000)

  afterAll(async () => {
    if (database) await database.close()
  }, 30_000)

  async function decide(profileId: string, resource: ResourceRef, action: AccessAction) {
    return decisions.decide(learner(profileId), { profileId, resource, action })
  }
  async function creation(profileId: string, tool: 'studio' | 'lesson-studio' = 'studio') {
    const id = randomUUID()
    await database.connection.db.insert(creations).values({
      id,
      userId: profileId,
      accountId: randomUUID(),
      tool,
      itemId: randomUUID().slice(0, 20),
      name: 'Meu jogo',
      kind: 'classic',
      itemUpdatedAt: T0,
      createdAt: T0,
      syncedAt: T0,
    })
    return { kind: 'created_work' as const, workId: id, tool: 'studio' as const }
  }

  test('cenário 1: fonte desconhecida é recusada no comando e recurso sem fonte é negado', async () => {
    at(T0)
    const profileId = randomUUID()
    const unknown = profileSource(profileId, 'purchase', [game], T1)
    expect(
      AccessSourceCommandSchema.safeParse({
        ...unknown,
        source: { ...unknown.source, kind: 'bonus' },
      }).success,
    ).toBe(false)
    expect(await decide(profileId, game, 'execute')).toEqual({
      status: 'denied',
      reason: 'not_covered',
    })
  }, 30_000)

  test('cenário 2: duas fontes do jogo; uma termina e a outra continua', async () => {
    at(T0)
    const profileId = randomUUID()
    const purchase = profileSource(profileId, 'purchase', [game], T1)
    const scholarship = profileSource(
      profileId,
      'scholarship',
      [game],
      new Date(T1.getTime() + 60 * DAY),
    )
    await rights.applySource(purchase, T0)
    await rights.applySource(scholarship, T0)
    at(new Date(T1.getTime() + 1))
    const allowed = await decide(profileId, game, 'execute')
    expect(allowed).toMatchObject({ status: 'allowed', authority: 'license' })
    if (allowed.status === 'allowed')
      expect(allowed.sourceGrantIds).toEqual([scholarship.grants[0]?.id ?? ''])
    at(new Date(T1.getTime() + 61 * DAY))
    expect(await decide(profileId, game, 'execute')).toEqual({
      status: 'denied',
      reason: 'expired',
    })
  }, 30_000)

  test('cenários 3 e 5: fim da licença não apaga quarto nem criação; bordas exatas de 30/90 dias', async () => {
    at(T0)
    const profileId = randomUUID()
    await rights.applySource(profileSource(profileId, 'purchase', [studio], T1), T0)
    const work = await creation(profileId)
    at(new Date(T0.getTime() + DAY))
    expect((await works.decide(learner(profileId), profileId, work, 'start')).status).toBe(
      'allowed',
    )
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    // O worker roda atrasado (10 dias depois do fim): o prazo continua contado do fim real.
    at(new Date(T1.getTime() + 10 * DAY))
    expect(await continuity.runCycle()).toBe(1)
    expect(await continuity.runCycle()).toBe(0)
    const [receipt] = await database.connection.db
      .select()
      .from(accessWorkContinuity)
      .where(sql`${accessWorkContinuity.workStartId} is not null`)
      .orderBy(sql`${accessWorkContinuity.issuedAt} desc`)
      .limit(1)
    expect(receipt?.cause).toBe('period_ended')
    expect(receipt?.coveredUntil.toISOString()).toBe(T1.toISOString())
    const editEnd = T1.getTime() + 30 * DAY
    const readEnd = T1.getTime() + 90 * DAY
    await expectContinuityBoundary(profileId, work, 'edit', editEnd)
    await expectContinuityBoundary(profileId, work, 'export', readEnd)
    for (const [instant, action, status] of [
      [editEnd - 60_000, 'edit', 'allowed'],
      [editEnd, 'edit', 'denied'],
      [readEnd - 60_000, 'export', 'allowed'],
      [readEnd, 'export', 'denied'],
      [readEnd - 1, 'start', 'denied'],
    ] as const) {
      at(new Date(instant))
      const decision = await works.decide(learner(profileId), profileId, work, action)
      expect(`${action}@${instant - T1.getTime()}:${decision.status}`).toBe(
        `${action}@${instant - T1.getTime()}:${status}`,
      )
    }
    // O quarto é nativo do perfil admitido: nenhuma fonte precisa existir.
    expect(
      await decide(
        profileId,
        { kind: 'profile_native', profileId, feature: 'personal_room' },
        'edit',
      ),
    ).toMatchObject({ status: 'allowed', authority: 'native_profile', sourceGrantIds: [] })
    const [row] = await database.connection.db
      .select({ deletedAt: creations.deletedAt })
      .from(creations)
      .where(eq(creations.id, work.workId))
    expect(row).toEqual({ deletedAt: null })
  }, 30_000)

  test('licença da Jornada não gera recibo nem continuidade para criação livre', async () => {
    at(T0)
    const profileId = randomUUID()
    const journey: ResourceRef = { kind: 'journey', audience: 'kids' }
    await rights.applySource(profileSource(profileId, 'purchase', [journey], T1), T0)
    const work = await creation(profileId)
    expect(
      await failure(continuity.recordStart({ profileId, work, licensedResource: journey })),
    ).toBe('Esta licença não cobre este trabalho.')
  }, 30_000)

  test('cenário 4: ferramenta da aula não abre o editor livre', async () => {
    at(T0)
    const profileId = randomUUID()
    await rights.applySource(
      profileSource(profileId, 'purchase', [{ kind: 'journey', audience: 'kids' }], T1),
      T0,
    )
    expect(await decide(profileId, studio, 'start')).toEqual({
      status: 'denied',
      reason: 'not_covered',
    })
    const lessonDraft = await creation(profileId, 'lesson-studio')
    expect(await works.decide(learner(profileId), profileId, lessonDraft, 'edit')).toEqual({
      status: 'denied',
      reason: 'policy_blocked',
    })
  }, 30_000)

  test('renovação sem lacuna não gera continuidade; o recibo usa a última revisão', async () => {
    at(T0)
    const profileId = randomUUID()
    const first = profileSource(profileId, 'purchase', [studio], T1)
    await rights.applySource(first, T0)
    const work = await creation(profileId)
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    const T2 = new Date(T1.getTime() + 30 * DAY)
    at(new Date(T1.getTime() - DAY))
    await rights.applySource(
      {
        ...first,
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...first.source, version: 2 },
        // A revisão substitui o conjunto inteiro: o período restante e o renovado (T0 até T2).
        grants: [
          grant({ ...first.source, version: 2 }, first.beneficiary, studio, T2, undefined, T0),
        ],
      },
      clockNow,
    )
    at(new Date(T1.getTime() + DAY))
    expect(await continuity.runCycle()).toBe(0)
    expect((await works.decide(learner(profileId), profileId, work, 'edit')).status).toBe('allowed')
    at(new Date(T2.getTime() + DAY))
    expect(await continuity.runCycle()).toBe(1)
    const [receipt] = await database.connection.db
      .select()
      .from(accessWorkContinuity)
      .orderBy(sql`${accessWorkContinuity.issuedAt} desc`)
      .limit(1)
    expect(receipt?.coveredFrom.toISOString()).toBe(T0.toISOString())
    expect(receipt?.coveredUntil.toISOString()).toBe(T2.toISOString())
  }, 30_000)

  test('troca de plano sem o recurso: continuidade conta da revisão, não do fim antigo', async () => {
    at(T0)
    const profileId = randomUUID()
    const first = profileSource(profileId, 'purchase', [studio, game], T1)
    await rights.applySource(first, T0)
    const work = await creation(profileId)
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    const R = new Date(T0.getTime() + 10 * DAY)
    at(R)
    await rights.applySource(
      {
        ...first,
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...first.source, version: 2 },
        grants: [grant({ ...first.source, version: 2 }, first.beneficiary, game, T1)],
      },
      R,
    )
    at(new Date(R.getTime() + 60_000))
    expect(await continuity.runCycle()).toBe(1)
    const state = await operations.profileState(profileId)
    expect(state.works[0]?.continuity[0]).toMatchObject({ cause: 'commercial_end' })
    expect(state.works[0]?.continuity[0]?.coveredUntil).toBe(R.toISOString())
    await expectContinuityBoundary(profileId, work, 'edit', R.getTime() + 30 * DAY)
    at(new Date(R.getTime() + 30 * DAY - 60_000))
    expect((await works.decide(learner(profileId), profileId, work, 'edit')).status).toBe('allowed')
    at(new Date(R.getTime() + 30 * DAY))
    expect((await works.decide(learner(profileId), profileId, work, 'edit')).status).toBe('denied')
  }, 30_000)

  test('renovação que chega depois do fim, com lacuna: a lacuna gera continuidade', async () => {
    at(T0)
    const profileId = randomUUID()
    const first = profileSource(profileId, 'purchase', [studio], T1)
    await rights.applySource(first, T0)
    const work = await creation(profileId)
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    // O worker atrasou: a renovação chega dois dias depois do fim, começando só agora.
    const late = new Date(T1.getTime() + 2 * DAY)
    at(late)
    await rights.applySource(
      {
        ...first,
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...first.source, version: 2 },
        grants: [
          grant(
            { ...first.source, version: 2 },
            first.beneficiary,
            studio,
            new Date(late.getTime() + 30 * DAY),
            undefined,
            late,
          ),
        ],
      },
      late,
    )
    at(new Date(late.getTime() + 60_000))
    expect(await continuity.runCycle()).toBe(1)
    const state = await operations.profileState(profileId)
    expect(state.works[0]?.continuity[0]).toMatchObject({ cause: 'period_ended' })
    expect(state.works[0]?.continuity[0]?.coveredUntil).toBe(T1.toISOString())
  }, 30_000)

  test('concessão manual com motivo; revogação comercial gera continuidade, a de segurança não', async () => {
    at(T0)
    const actorUserId = randomUUID()
    const profileId = randomUUID()
    const operationId = randomUUID()
    const input = {
      operationId,
      profileId,
      resource: studio,
      actions: ['start', 'edit', 'execute', 'read', 'export'] as AccessAction[],
      endsAt: T1.toISOString(),
      reason: 'Homologação do Estúdio livre',
    }
    const granted = await ops.grantManual(teamActor(actorUserId), input)
    // Retry depois de resposta perdida, com o relógio já adiante: o mesmo recibo, sem conflito.
    at(new Date(T0.getTime() + 5_000))
    expect(await ops.grantManual(teamActor(actorUserId), input)).toEqual(granted)
    at(T0)
    expect(
      await failure(ops.grantManual(teamActor(actorUserId), { ...input, reason: 'Outro motivo' })),
    ).toBe('Esta operação já foi usada com outro comando.')
    expect(
      await failure(
        ops.grantManual(teamActor(actorUserId), {
          ...input,
          operationId: randomUUID(),
          endsAt: new Date(T0.getTime() + 400 * DAY).toISOString(),
        }),
      ),
    ).toContain('até um ano')
    const work = await creation(profileId)
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    at(new Date(T0.getTime() + 2 * DAY))
    const revoke = {
      operationId: randomUUID(),
      reason: 'Fim da homologação',
      cause: 'commercial_end' as const,
    }
    await ops.revokeManual(teamActor(actorUserId), granted.sourceId, revoke)
    expect(await ops.revokeManual(teamActor(actorUserId), granted.sourceId, revoke)).toMatchObject({
      operationId: revoke.operationId,
    })
    expect(
      await failure(
        ops.revokeManual(teamActor(actorUserId), granted.sourceId, { ...revoke, reason: 'Outro' }),
      ),
    ).toBe('Esta operação já foi usada com outro comando.')
    // Mudar a causa exige uma nova operação, nunca reutilizar a anterior.
    expect(
      await failure(
        ops.revokeManual(teamActor(actorUserId), granted.sourceId, {
          ...revoke,
          cause: 'security_revoked',
        }),
      ),
    ).toBe('Esta operação já foi usada com outro comando.')
    const [ending] = await database.connection.db
      .select()
      .from(accessSourceEndings)
      .where(eq(accessSourceEndings.sourceId, granted.sourceId))
    expect(ending).toMatchObject({ cause: 'commercial_end', endedAt: clockNow })
    expect(await decide(profileId, studio, 'start')).toEqual({
      status: 'denied',
      reason: 'revoked',
    })
    at(new Date(clockNow.getTime() + 60_000))
    expect(await continuity.runCycle()).toBe(1)
    expect((await works.decide(learner(profileId), profileId, work, 'edit')).status).toBe('allowed')

    // Segurança: revogar não abre 30/90 automaticamente.
    at(T0)
    const other = randomUUID()
    const secure = await ops.grantManual(teamActor(actorUserId), {
      ...input,
      operationId: randomUUID(),
      profileId: other,
    })
    const otherWork = await creation(other)
    await continuity.recordStart({ profileId: other, work: otherWork, licensedResource: studio })
    at(new Date(T0.getTime() + DAY))
    await ops.revokeManual(teamActor(actorUserId), secure.sourceId, {
      operationId: randomUUID(),
      reason: 'Conta comprometida',
      cause: 'security_revoked',
    })
    at(new Date(clockNow.getTime() + 60_000))
    expect(await continuity.runCycle()).toBe(1)
    expect((await works.decide(learner(other), other, otherWork, 'read')).status).toBe('denied')
    const state = await operations.profileState(other)
    expect(state.works[0]?.continuity[0]).toMatchObject({
      cause: 'security_revoked',
      issuedGrantIds: [],
    })
    expect(state.sources.find((source) => source.kind === 'manual')?.manual?.revokeReason).toBe(
      'Conta comprometida',
    )
  }, 30_000)

  test('emissão confere as concessões nativas e recusa ações alteradas antes de gravar', async () => {
    at(T0)
    const profileId = randomUUID(),
      source = profileSource(profileId, 'purchase', [studio], T1)
    const work = await creation(profileId)
    await rights.applySource(source, T0)
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    at(new Date(T1.getTime() + DAY))
    const candidate = (await operations.continuityCandidates(clockNow, 100)).find(
      (row) => row.profileId === profileId,
    )
    if (!candidate) throw new Error('Candidato nativo ausente.')
    const prepared = projectWorkContinuity(candidate, clockNow)
    await expect(
      operations.issueContinuity(
        {
          ...prepared,
          grants: prepared.grants.map((grant) => ({ ...grant, actions: ['start' as const] })),
        },
        clockNow,
      ),
    ).rejects.toBeInstanceOf(EntitlementConflictError)
    expect(
      (await operations.profileState(profileId)).works.flatMap((entry) => entry.continuity),
    ).toHaveLength(0)
    await operations.issueContinuity(prepared, clockNow)
    expect(
      (await operations.profileState(profileId)).works.flatMap((entry) => entry.continuity),
    ).toHaveLength(1)
  })

  test('fonte familiar: alocação encerrada limita a continuidade ao fim da alocação', async () => {
    at(T0)
    const profileId = randomUUID()
    const familyId = randomUUID()
    const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    const beneficiary = { kind: 'family' as const, familyId }
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: 2,
        state: 'confirmed',
        grants: [grant(source, beneficiary, studio, T1)],
      },
      T0,
    )
    const allocationId = randomUUID()
    await rights.allocate({ operationId: randomUUID(), allocationId, source, profileId }, T0)
    const work = await creation(profileId)
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    const released = new Date(T0.getTime() + 5 * DAY)
    await rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, released)
    at(new Date(released.getTime() + DAY))
    expect(await continuity.runCycle()).toBe(1)
    const state = await operations.profileState(profileId)
    expect(state.works[0]?.continuity[0]?.coveredUntil).toBe(released.toISOString())
    await expectContinuityBoundary(profileId, work, 'edit', released.getTime() + 30 * DAY)
    at(new Date(released.getTime() + 30 * DAY - 60_000))
    expect((await works.decide(learner(profileId), profileId, work, 'edit')).status).toBe('allowed')
    // Realocada e liberada de novo: o novo trecho tem o próprio recibo (não fica bloqueado).
    const again = new Date(T0.getTime() + 10 * DAY)
    const second = randomUUID()
    await rights.allocate(
      { operationId: randomUUID(), allocationId: second, source, profileId },
      again,
    )
    const releasedAgain = new Date(T0.getTime() + 20 * DAY)
    await rights.release(
      { operationId: randomUUID(), allocationId: second, expectedVersion: 1 },
      releasedAgain,
    )
    at(new Date(releasedAgain.getTime() + DAY))
    expect(await continuity.runCycle()).toBe(1)
    const after = await operations.profileState(profileId)
    expect(after.works[0]?.continuity.map((item) => item.coveredUntil).sort()).toEqual(
      [released.toISOString(), releasedAgain.toISOString()].sort(),
    )
  }, 30_000)

  test('cobertura do responsável por perfil, sombra das ferramentas e inventário antigo', async () => {
    at(T0)
    const profileId = randomUUID()
    await rights.applySource(profileSource(profileId, 'purchase', [game], T1), T0)
    const guardian = new GuardianCoverageService({
      guardian: {
        authorize: async (request) => ({
          ...request,
          allowed: request.profileId === profileId,
          authorizationVersion: request.profileId === profileId ? 1 : null,
          validUntil: new Date(clockNow.getTime() + 1_000).toISOString(),
        }),
      },
      rights,
      operations,
      clock,
      logger,
    })
    const stranger = randomUUID()
    const coverage = await guardian.coverage({
      actor: { userId: randomUUID(), sessionId: randomUUID() },
      profileIds: [profileId, stranger],
      resource: game,
      action: 'execute',
    })
    expect(coverage.profiles.map((item) => item.state)).toEqual(['covered', 'not_authorized'])

    const shadow = new AccessShadowService({
      rights,
      operations,
      clock,
      id: () => randomUUID(),
      logger,
      sampleRate: 1,
    })
    shadow.observeTools(profileId, { 'estudio-completo': true, pinta: false, curso: true })
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const summary = (await ops.shadowSummary(teamActor(randomUUID()), 7)) as {
        counts: { outcome: string; total: number }[]
      }
      if (summary.counts.reduce((sum, row) => sum + row.total, 0) >= 2) break
      await Bun.sleep(20)
    }
    const summary = (await ops.shadowSummary(teamActor(randomUUID()), 7)) as {
      counts: { outcome: string; total: number }[]
    }
    expect(Object.fromEntries(summary.counts.map((row) => [row.outcome, row.total]))).toEqual({
      legacy_only: 1,
      agree_denied: 1,
    })

    const account = randomUUID()
    const base = {
      version: 0,
      userId: account,
      productId: randomUUID(),
      productKind: 'course',
      snapshot: {},
      status: 'active' as const,
      sourceKind: 'payment' as const,
      grantedAt: T0,
      createdAt: T0,
      updatedAt: T0,
    }
    await database.connection.db.insert(entitlements).values([
      {
        ...base,
        id: randomUUID(),
        accessType: 'all_kids_courses',
        sourceId: 'p:1',
        idempotencyKey: randomUUID(),
      },
      {
        ...base,
        id: randomUUID(),
        productId: randomUUID(),
        accessType: 'community',
        courseRef: 'estudio-completo',
        sourceId: 'institution:x:seat',
        idempotencyKey: randomUUID(),
      },
    ] as never)
    const inventory = await ops.legacyInventory(teamActor(randomUUID()))
    expect(inventory.totals.kids_journey.rights).toBeGreaterThanOrEqual(1)
    expect(inventory.totals.institution_origin.rights).toBeGreaterThanOrEqual(1)
  }, 30_000)

  for (const scenario of ['antes do worker', 'depois do worker', 'depois da seleção'] as const) {
    test(`segurança encerra continuidade ${scenario}, inclusive após fim natural`, async () => {
      at(T0)
      const profileId = randomUUID(),
        source = profileSource(profileId, 'purchase', [studio], T1),
        work = await creation(profileId)
      await rights.applySource(source, T0)
      await continuity.recordStart({ profileId, work, licensedResource: studio })
      at(new Date(T1.getTime() + DAY))
      const candidates = await operations.continuityCandidates(clockNow, 100)
      const candidate = candidates.find((row) => row.profileId === profileId)
      if (!candidate) throw new Error('Candidato esperado')
      if (scenario === 'depois do worker') {
        await continuity.runCycle()
        expect(await decide(profileId, work, 'edit')).toMatchObject({ status: 'allowed' })
      }
      await rights.applySource(
        {
          ...source,
          operationId: randomUUID(),
          expectedVersion: 1,
          source: { ...source.source, version: 2 },
          state: 'revoked',
          endCause: 'security_revoked',
          grants: [],
        },
        clockNow,
      )
      if (scenario === 'depois da seleção') {
        const delayed = new WorkContinuityService({
          rights,
          ownership,
          clock,
          logger,
          operations: {
            insertWorkStarts: operations.insertWorkStarts.bind(operations),
            continuityCandidates: async () => [candidate],
            issueContinuity: operations.issueContinuity.bind(operations),
          },
        })
        await delayed.runCycle(100, 1)
      } else await continuity.runCycle()
      expect(await decide(profileId, work, 'edit')).toMatchObject({ status: 'denied' })
      expect(await decide(profileId, work, 'export')).toMatchObject({ status: 'denied' })
      const state = await operations.profileState(profileId)
      expect(
        state.grants.filter(
          (row) => row.source.kind === 'work_continuity' && row.status === 'active',
        ),
      ).toHaveLength(0)
      if (scenario !== 'depois do worker')
        expect(state.works[0]?.continuity[0]?.cause).toBe('security_revoked')
      // Uma fonte legítima independente continua válida.
      await rights.applySource(
        profileSource(profileId, 'scholarship', [work], new Date(T1.getTime() + 120 * DAY)),
        clockNow,
      )
      expect(await decide(profileId, work, 'edit')).toMatchObject({
        status: 'allowed',
        authority: 'license',
      })
    }, 30_000)
  }

  test('diretório isola fonte por tipo e UUID mesmo em alocação familiar', async () => {
    at(T0)
    const alice = randomUUID(),
      bob = randomUUID(),
      familyId = randomUUID(),
      shared = randomUUID(),
      source = { kind: 'purchase' as const, id: shared, version: 1 },
      beneficiary = { kind: 'family' as const, familyId },
      otherSource = { kind: 'manual' as const, id: shared, version: 1 },
      otherBeneficiary = { kind: 'profile' as const, profileId: bob }
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: 1,
        state: 'confirmed',
        grants: [grant(source, beneficiary, game, T1)],
      },
      T0,
    )
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source, profileId: alice },
      T0,
    )
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source: otherSource,
        beneficiary: otherBeneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [grant(otherSource, otherBeneficiary, studio, T1)],
      },
      T0,
    )
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...otherSource, version: 2 },
        beneficiary: otherBeneficiary,
        profileCapacity: null,
        state: 'revoked',
        endCause: 'security_revoked',
        grants: [],
      },
      T0,
    )
    const first = await operations.profileState(alice),
      second = await operations.profileState(bob)
    expect(first.sources.map((row) => [row.kind, row.id])).toEqual([['purchase', shared]])
    expect(first.grants.map((row) => row.resource)).toEqual([game])
    expect(first.sources[0]?.ending).toBeNull()
    expect(second.sources.map((row) => [row.kind, row.id])).toEqual([['manual', shared]])
    expect(second.grants.map((row) => row.resource)).toEqual([studio])
    expect(second.sources[0]?.ending?.cause).toBe('security_revoked')
  }, 30_000)

  test('admin pode escalar revogação comercial para segurança e repetir ambos os recibos', async () => {
    at(T0)
    const profileId = randomUUID(),
      actor = randomUUID(),
      work = await creation(profileId),
      granted = await ops.grantManual(teamActor(actor), {
        operationId: randomUUID(),
        profileId,
        resource: studio,
        actions: ['start', 'edit', 'read', 'export'],
        endsAt: T1.toISOString(),
        reason: 'Teste de escalada',
      }),
      commercial = {
        operationId: randomUUID(),
        reason: 'Fim comercial',
        cause: 'commercial_end' as const,
      },
      security = {
        operationId: randomUUID(),
        reason: 'Retirada por segurança',
        cause: 'security_revoked' as const,
      }
    await continuity.recordStart({ profileId, work, licensedResource: studio })
    at(new Date(T0.getTime() + DAY))
    const first = await ops.revokeManual(teamActor(actor), granted.sourceId, commercial)
    await continuity.runCycle()
    expect(await decide(profileId, work, 'edit')).toMatchObject({ status: 'allowed' })
    at(new Date(T0.getTime() + 2 * DAY))
    const second = await ops.revokeManual(teamActor(actor), granted.sourceId, security)
    expect(second.version).toBe(first.version + 1)
    expect(await decide(profileId, work, 'edit')).toMatchObject({ status: 'denied' })
    expect(await ops.revokeManual(teamActor(actor), granted.sourceId, commercial)).toEqual(first)
    expect(await ops.revokeManual(teamActor(actor), granted.sourceId, security)).toEqual(second)
    expect(
      await failure(
        ops.revokeManual(teamActor(actor), granted.sourceId, {
          ...security,
          reason: 'Outro comando',
        }),
      ),
    ).toContain('outro comando')
    expect(
      (await operations.profileState(profileId)).sources.find((row) => row.id === granted.sourceId)
        ?.ending?.cause,
    ).toBe('security_revoked')
  }, 30_000)

  test('concessão manual repete ACK após vigência mas novo comando vencido é recusado', async () => {
    at(T0)
    const actor = randomUUID(),
      input = {
        operationId: randomUUID(),
        profileId: randomUUID(),
        resource: game,
        actions: ['read' as const],
        endsAt: T1.toISOString(),
        reason: 'Concessão de teste',
      }
    const first = await ops.grantManual(teamActor(actor), input)
    at(new Date(T1.getTime() + DAY))
    expect(await ops.grantManual(teamActor(actor), input)).toEqual(first)
    expect(
      await failure(ops.grantManual(teamActor(actor), { ...input, reason: 'Comando diferente' })),
    ).toContain('outro comando')
    expect(
      await failure(ops.grantManual(teamActor(actor), { ...input, operationId: randomUUID() })),
    ).toContain('até um ano')
  }, 30_000)

  test('admissão pendente nega mesmo com fonte; decisão é auditada', async () => {
    at(T0)
    const profileId = randomUUID()
    await rights.applySource(profileSource(profileId, 'purchase', [game], T1), T0)
    const pending = new AccessDecisionService({
      identity: identityDouble('pending'),
      policy: {
        policy: async () => ({
          state: 'available',
          actions: ['execute'],
          validUntil: new Date(clockNow.getTime() + 2_000).toISOString(),
        }),
      },
      rights,
      clock,
      id: () => randomUUID(),
      logger,
    })
    const decision: AccessDecision = await pending.decide(learner(profileId), {
      profileId,
      resource: game,
      action: 'execute',
    })
    expect(decision).toEqual({ status: 'denied', reason: 'admission_pending' })
    const state = await operations.profileState(profileId)
    expect(state.decisions[0]?.decision).toEqual(decision)
  }, 30_000)

  test('CHECK de trabalho recusa objeto sem kind, JSON null e discriminante desconhecido', async () => {
    const profileId = randomUUID(),
      source = profileSource(profileId, 'purchase', [studio], T1)
    await rights.applySource(source, T0)
    const firstGrant = source.grants[0]
    if (!firstGrant) throw new Error('Concessão de teste ausente')
    for (const work of [{}, null, { kind: 'unknown' }]) {
      const denied = await failure(database.connection.sql`
        insert into members.access_work_starts
          (id,profile_id,work,licensed_resource,source_kind,source_id,first_grant_id,started_at,allowed_actions,created_at)
        values (${randomUUID()},${profileId},${JSON.stringify(work)}::jsonb,${JSON.stringify(studio)}::jsonb,
          ${source.source.kind},${source.source.id},${firstGrant.id},${T0.toISOString()},'["read"]'::jsonb,${T0.toISOString()})
      `)
      expect(denied).toMatch(/access_work_starts_(?:work|owner)_check/)
    }
  }, 30_000)

  test('CHECK de revogação manual recusa motivo SQL NULL', async () => {
    at(T0)
    const actor = randomUUID(),
      granted = await ops.grantManual(teamActor(actor), {
        operationId: randomUUID(),
        profileId: randomUUID(),
        resource: game,
        actions: ['read'],
        endsAt: T1.toISOString(),
        reason: 'Teste de integridade',
      })
    expect(
      await failure(database.connection.sql`update members.access_manual_sources
      set revoked_at=${T0.toISOString()},revoked_by=${actor},revoke_reason=null
      where source_id=${granted.sourceId}`),
    ).toContain('access_manual_sources_revocation_check')
  }, 30_000)
})
