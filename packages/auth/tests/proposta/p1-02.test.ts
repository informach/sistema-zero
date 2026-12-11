/**
 * Prova de aceite da P1-02 (plano da fase 1): família durável, responsáveis e admissão por fonte.
 *
 * Conector real: Auth composto neste processo com repositórios Drizzle e as rotas de produção,
 * Members e Hub completos em processos próprios (`tests/support/serve-*-for-p102.ts` de cada
 * pacote), três bancos PostgreSQL descartáveis com as migrations oficiais e HTTP entre os serviços.
 * Cada cenário confere o estado persistido, não só a resposta.
 *
 * Cobertura do plano: R19 · R20 · R23 · R28 · R31 · R55 · R59 · R77 · R80 · R95;
 * T01 (dois responsáveis e revogação com sessão aberta) · T02 (remoção do comprador preserva a
 * criança) · T03 (última vaga disputada) · T04 (ingresso oficial sem plano) · T27 (suporte não
 * liga a fala) · T36 (dependência indisponível não concede: as recusas são conferidas sem atalho).
 *
 * Execução: `P102_TEST_DATABASE_URL` aponta para um servidor local (caminho `/fase1_auth` ou
 * `/marketing_review_tests`); com `P102_TEST_REQUIRED=1` a ausência da variável reprova.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultRemovalPreflightRequestSchema } from '@sistemazero/core/account-removal'
import { CaptureAdultRemovalCaseRequestSchema } from '@sistemazero/core/account-removal/case'
import { ConfirmAdultRemovalRequestSchema } from '@sistemazero/core/account-removal/confirmation'
import { eq } from 'drizzle-orm'
import {
  familyAccounts,
  profileConsentDecisions,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversations } from './support/activate-empty-conversations'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

/** Contrato de aceite da P1-02: o resultado observável de cada cenário obrigatório. */
export type ProbeP102 = {
  revokeGuardianWithOpenSession(): Promise<{ readAllowed: boolean; profilePreserved: boolean }>
  removeBuyerWithSecondGuardian(): Promise<{
    buyerRemoved: boolean
    familyState: string | null
    familyPrincipal: string | null
    childActive: boolean
    secondGuardianActive: boolean
    learnerMaterialized: boolean
  }>
  raceLastCapacity(): Promise<{
    ready: number
    refused: { attempt: string | null; failure: string | null }[]
    activeAllocations: number
  }>
  officialTicketWithoutFamilyPlan(): Promise<{
    admission: string
    allocationSources: string[]
    ticketSource: string
  }>
  supportCannotEnableVoice(): Promise<{
    allowStatus: number
    allowCode: string | null
    decisionsAfterAllow: number
    denyStatus: number
    denySupportActor: string | null
    supportOperator: string
    effective: string | null
  }>
}

export async function assertP102(sut: ProbeP102) {
  const r = await sut.revokeGuardianWithOpenSession()
  expect(r.readAllowed).toBe(false)
  expect(r.profilePreserved).toBe(true)

  const removal = await sut.removeBuyerWithSecondGuardian()
  expect(removal).toEqual({
    buyerRemoved: true,
    familyState: 'recovery_pending',
    familyPrincipal: null,
    childActive: true,
    secondGuardianActive: true,
    learnerMaterialized: true,
  })

  const race = await sut.raceLastCapacity()
  expect(race.ready).toBe(1)
  expect(race.refused).toHaveLength(1)
  expect(race.refused[0]?.failure).toBe('PROFILE_CAPACITY_FULL')
  expect(race.activeAllocations).toBe(1)

  const ticket = await sut.officialTicketWithoutFamilyPlan()
  expect(ticket.admission).toBe('ready')
  expect(ticket.allocationSources).toEqual([ticket.ticketSource])

  const voice = await sut.supportCannotEnableVoice()
  expect(voice.allowStatus).toBe(403)
  expect(voice.allowCode).toBe('CONSENT_SUPPORT_ALLOW_FORBIDDEN')
  expect(voice.decisionsAfterAllow).toBe(0)
  expect(voice.denyStatus).toBe(201)
  expect(voice.denySupportActor).toBe(voice.supportOperator)
  expect(voice.effective).toBe('denied')
}

const journey = { kind: 'journey', audience: 'kids' } as const

function probe(stack: P102Stack): ProbeP102 {
  /** Família com uma criança admitida até `ready` por uma fonte familiar real do Members. */
  async function admittedChild() {
    const home = await stack.household(),
      source = await stack.familySource(home.familyId, [journey], 2),
      profileId = await stack.prepareChild(home, source)
    const state = await stack.settleAdmission(profileId)
    if (state.profile !== 'ready')
      throw new Error(`Admissão não chegou a ready: ${JSON.stringify(state)}`)
    return { home, source, profileId }
  }
  async function guardianAllowed(userId: string, sessionId: string, profileId: string) {
    const response = await stack.authPost('/auth/internal/guardian-authorization', {
      actor: { userId, sessionId },
      profileId,
      permission: 'read_progress',
    })
    if (response.status !== 200)
      throw new Error(`guardian-authorization ${response.status}: ${await response.text()}`)
    return ((await response.json()) as { allowed: boolean }).allowed
  }
  async function identityAllowed(
    actor: Awaited<ReturnType<P102Stack['parentSession']>>['actor'],
    profileId: string,
  ) {
    const response = await stack.authPost('/auth/internal/access-identity', {
      actor,
      profileId,
      action: 'read',
    })
    if (response.status !== 200)
      throw new Error(`access-identity ${response.status}: ${await response.text()}`)
    return ((await response.json()) as { actorAllowed: boolean }).actorAllowed
  }

  return {
    async revokeGuardianWithOpenSession() {
      const { home, profileId } = await admittedChild()
      const guest = await stack.inviteGuardian(home, profileId, ['read_progress'])
      // Controle positivo: antes da revogação as duas leituras liberam B, com a mesma sessão.
      expect(await guardianAllowed(guest.guestId, guest.session.sessionId, profileId)).toBe(true)
      expect(await identityAllowed(guest.session.actor, profileId)).toBe(true)
      const row = await stack.guardianRow(profileId, guest.guestId)
      if (!row) throw new Error('Guarda de B ausente.')
      const pending = await stack.services.governance.request(
        home.session.actor,
        {
          profileId,
          targetUserId: guest.guestId,
          expectedGuardianVersion: row.authorizationVersion,
          requestId: randomUUID(),
        },
        true,
      )
      await stack.services.governance.respond(
        guest.session.actor,
        {
          changeId: pending.changeId,
          expectedVersion: pending.version,
          decision: 'approve',
          requestId: randomUUID(),
        },
        true,
      )
      // A sessão de B continua aberta: a revogação é que precisa valer.
      const [session] = await stack.sql<{ revoked_at: Date | null }[]>`
        select revoked_at from auth.refresh_token_families where id = ${guest.session.sessionId}`
      expect(session?.revoked_at).toBeNull()
      const readAllowed =
        (await guardianAllowed(guest.guestId, guest.session.sessionId, profileId)) ||
        (await identityAllowed(guest.session.actor, profileId))
      const [profile] = await stack.db.select().from(profiles).where(eq(profiles.id, profileId))
      const profilePreserved =
        profile?.status === 'active' &&
        profile.admissionState === 'ready' &&
        (await guardianAllowed(home.principalId, home.session.sessionId, profileId))
      return { readAllowed, profilePreserved }
    },

    async removeBuyerWithSecondGuardian() {
      const { home, profileId } = await admittedChild()
      const guest = await stack.inviteGuardian(home, profileId, ['read_progress'])
      const operator = await stack.superadmin(),
        actor = { userId: operator.userId, sessionId: operator.sessionId },
        target = { kind: 'adult_account', accountId: home.principalId } as const
      const repos = stack.removalRepositories
      // The peer erases canonical conversations only. Exercise the real cutover rather than
      // retrying an unavailable legacy source or bypassing its operational guard.
      await activateEmptyConversations(stack, operator)
      const inventory = await repos.preflight.read(
        AdultRemovalPreflightRequestSchema.parse({
          purpose: 'adult_removal_preflight',
          actor,
          target,
          limit: 100,
        }),
      )
      const account = inventory.facts.account
      if (!account) throw new Error('Conta do comprador ausente no inventário.')
      const draft = await repos.cases.capture(
        CaptureAdultRemovalCaseRequestSchema.parse({
          actor,
          command: {
            id: randomUUID(),
            target,
            expectedAccountVersion: account.version,
            expectedAccountCreatedAt: account.createdAt,
            reason: 'Pedido de exclusão da conta do comprador, com outro responsável ativo.',
          },
        }),
      )
      const confirmed = await repos.operations.confirm(
        ConfirmAdultRemovalRequestSchema.parse({
          actor,
          command: {
            operationId: randomUUID(),
            caseId: draft.id,
            target: draft.target,
            expectedCaptureHash: draft.captureHash,
            expectedScopeHash: draft.scopeHash,
            reason: 'Confirmo a remoção exclusiva da conta adulta do comprador.',
          },
        }),
      )
      // Os pares podem pedir outra volta enquanto seus jobs duráveis assentam; prazo em segundos.
      let finalized = false
      const deadline = Date.now() + 60_000
      while (!finalized && Date.now() < deadline) {
        try {
          const receipt = await stack.services.removal.advance({
            operationId: confirmed.operationId,
            accountId: home.principalId,
            purposeHash: confirmed.purposeHash,
          })
          finalized = receipt.state === 'finalized'
        } catch (cause) {
          if ((cause as { code?: string }).code !== 'ADULT_REMOVAL_FINALIZATION_PENDING')
            throw cause
        }
        if (!finalized) await Bun.sleep(300)
      }
      if (!finalized) throw new Error('A remoção V2 não finalizou com os pares reais.')
      const buyer = await stack.db.select().from(users).where(eq(users.id, home.principalId))
      const [familyRow] = await stack.db
        .select()
        .from(familyAccounts)
        .where(eq(familyAccounts.id, home.familyId))
      const [child] = await stack.db.select().from(profiles).where(eq(profiles.id, profileId))
      const guardian = await stack.guardianRow(profileId, guest.guestId)
      const materialized = await stack.membersSql<{ profile_id: string }[]>`
        select profile_id from members.canonical_learner_profiles
        where profile_id = ${profileId} and deleted_at is null`
      // A remoção financeira não revoga a leitura do segundo guardião na P1-03.
      expect(await identityAllowed(guest.session.actor, profileId)).toBe(true)
      return {
        buyerRemoved: buyer.length === 0,
        familyState: familyRow?.state ?? null,
        familyPrincipal: familyRow?.principalUserId ?? null,
        childActive: child?.status === 'active',
        secondGuardianActive: guardian?.state === 'active',
        learnerMaterialized: materialized.length === 1,
      }
    },

    async raceLastCapacity() {
      const home = await stack.household(),
        source = await stack.familySource(home.familyId, [journey], 1)
      const first = await stack.prepareChild(home, source, 'Primeira Criança'),
        second = await stack.prepareChild(home, source, 'Segunda Criança')
      const at = new Date(),
        lease = new Date(at.getTime() + 30_000)
      // Os dois workers disputam a mesma última vaga no mesmo instante.
      await Promise.all([
        stack.admission.processNext(at, lease, first),
        stack.admission.processNext(at, lease, second),
      ])
      const states = await Promise.all([
        stack.settleAdmission(first),
        stack.settleAdmission(second),
      ])
      const allocations = await stack.membersSql<{ count: number }[]>`
        select count(*)::int as count from members.profile_allocations
        where source_id = ${source.id} and state = 'active'`
      return {
        ready: states.filter((state) => state.profile === 'ready').length,
        refused: states
          .filter((state) => state.profile !== 'ready')
          .map((state) => ({ attempt: state.attempt, failure: state.failure })),
        activeAllocations: allocations[0]?.count ?? -1,
      }
    },

    async officialTicketWithoutFamilyPlan() {
      const home = await stack.household()
      // Ingresso oficial: compra com só a participação na oficina, sem plano familiar.
      const ticket = await stack.familySource(
        home.familyId,
        [
          {
            kind: 'official_workshop_participation',
            occurrenceId: randomUUID(),
            participantId: randomUUID(),
          },
        ],
        1,
      )
      const profileId = await stack.prepareChild(home, ticket)
      const state = await stack.settleAdmission(profileId)
      const allocations = await stack.membersSql<{ source_id: string }[]>`
        select source_id from members.profile_allocations
        where profile_id = ${profileId} and state = 'active'`
      return {
        admission: state.profile,
        allocationSources: allocations.map((row) => row.source_id),
        ticketSource: ticket.id,
      }
    },

    async supportCannotEnableVoice() {
      const { home, profileId } = await admittedChild()
      const support = await stack.supportSession(home.principalId)
      const decisions = () =>
        stack.db
          .select()
          .from(profileConsentDecisions)
          .where(eq(profileConsentDecisions.profileId, profileId))
      const base = {
        purpose: 'conversational_ai',
        context: { kind: 'platform' },
        expectedSequence: 0,
        replacesDecisionId: null,
        policyId: stack.voicePolicyId,
      }
      const allow = await fetch(`${stack.authUrl}/auth/profiles/${profileId}/consents`, {
        method: 'POST',
        headers: support.headers,
        body: JSON.stringify({ ...base, requestId: randomUUID(), decision: 'allow' }),
      })
      const allowBody = (await allow.json()) as { error?: { code?: string } }
      const decisionsAfterAllow = (await decisions()).length
      const deny = await fetch(`${stack.authUrl}/auth/profiles/${profileId}/consents`, {
        method: 'POST',
        headers: support.headers,
        body: JSON.stringify({ ...base, requestId: randomUUID(), decision: 'deny' }),
      })
      const denied = (await deny.json()) as { id?: string }
      const [row] = (await decisions()).filter((record) => record.id === denied.id)
      const review = await fetch(
        `${stack.authUrl}/auth/profiles/${profileId}/consents/review?purpose=conversational_ai&contextKind=platform`,
        { headers: support.headers },
      )
      const reviewBody = (await review.json()) as { effective?: { state?: string } }
      return {
        allowStatus: allow.status,
        allowCode: allowBody.error?.code ?? null,
        decisionsAfterAllow,
        denyStatus: deny.status,
        denySupportActor: row?.supportActorUserId ?? null,
        supportOperator: support.operator,
        effective: reviewBody.effective?.state ?? null,
      }
    },
  }
}

const configuredUrl = p102DatabaseUrl()

describe.skipIf(!configuredUrl)('P1-02: aceite com Auth, Members e Hub reais', () => {
  let stack: P102Stack | null = null
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    stack = await startP102Stack(configuredUrl)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)

  test('os cinco cenários obrigatórios valem no estado persistido', async () => {
    if (!stack) throw new Error('Montagem ausente.')
    await assertP102(probe(stack))
  }, 240_000)
})
