/** Auth HTTP, Members composition and PostgreSQL are real. No Gateway/JWT/browser/email-provider claim. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import {
  canonicalParentReportAuthorization,
  ParentReportAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery'
import {
  canonicalParentReportCommand,
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  ParentReportAcceptanceAuthorityRequestSchema,
  ParentReportAcceptanceAuthoritySchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { SESSION_EXPIRATION_HEADER, sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { buildParentReportCommand } from '../../../members/src/application/parent-report/parent-report-command'
import { ParentReportSnapshotReader } from '../../../members/src/application/parent-report/parent-report-snapshot.reader'
import { localDateSaoPaulo } from '../../../members/src/domain/gamification/gamification'
import { weeklyPeriodKey } from '../../../members/src/domain/gamification/missions'
import { CurrentParentReportDelivery } from '../../../members/src/domain/guardians/parent-report-delivery-context'
import { createParentReportGamesGateway } from '../../../members/src/infrastructure/gateways/parent-report-games.gateway'
import { DrizzleParentReportFactsReader } from '../../../members/src/infrastructure/persistence/drizzle/parent-report-facts.reader'
import { schema as membersSchema } from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  profileGuardians,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 relatório periódico — fonte de aceite atual real', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('B recebe fatos de P com A removido/C=P; opt-out, conteúdo divergente e guarda revogada recusam', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      clock = () => new Date(),
      home = await s.household(),
      admission = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, admission)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress'])
    const [parentSession] = await s.db
      .select({ expiresAt: refreshTokenFamilies.expiresAt })
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, guest.session.sessionId))
    if (!parentSession) throw new Error('RF parental factual ausente.')
    const parentHeaders = {
      ...guest.session.headers,
      [SESSION_EXPIRATION_HEADER]: parentSession.expiresAt.toISOString(),
    }
    await s.db.insert(users).values({
      id: profileId,
      email: `${profileId}@example.invalid`,
      firstName: 'Adulto distinto',
      lastName: 'QA',
      passwordHash: 'synthetic-no-login',
      status: 'active',
      role: 'customer',
      createdAt: clock(),
      updatedAt: clock(),
    })
    await s.db
      .update(familyAccounts)
      .set({
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
        updatedAt: clock(),
      })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    await s.membersSql`insert into members.account_deletion_fences(account_id,created_at) values(${home.principalId}::uuid,clock_timestamp()),(${profileId}::uuid,clock_timestamp())`
    const checkedAt = clock().toISOString(),
      request = {
        purpose: 'weekly_parent_report_v1' as const,
        operationId: crypto.randomUUID(),
        guardianId: guest.guestId,
        profileIds: [profileId],
        window: { checkedAt, validUntil: new Date(Date.parse(checkedAt) + 2000).toISOString() },
      }
    const authResponse = await s.authPost('/auth/internal/parent-report-authorization', request, {
      'x-consumer-id': 'members',
    })
    expect(authResponse.status).toBe(200)
    const frame = ParentReportAuthorizationSchema.parse(await authResponse.json())
    expect(frame.snapshotHash).toBe(sha256Hex(canonicalParentReportAuthorization(frame)))
    const scope = CurrentParentReportDelivery.capture({
        frame,
        request,
        started: Date.parse(checkedAt),
        clock,
      }),
      snapshot = await new ParentReportSnapshotReader(
        new DrizzleParentReportFactsReader(drizzle(s.membersSql, { schema: membersSchema })),
        createParentReportGamesGateway({
          hubUrl: s.hub.url,
          hmacSecret: s.testServiceTokens.parentReportHmac,
          clock,
        }),
      ).read(scope, { observedAt: checkedAt }),
      command = buildParentReportCommand({
        weekKey: weeklyPeriodKey(localDateSaoPaulo(new Date(checkedAt))),
        observedAt: checkedAt,
        recipient: scope.recipient,
        children: scope.children,
        facts: snapshot.facts,
        games: snapshot.games,
        kidsUrl: 'https://kids.p102.invalid',
      })
    expect(command.guardian.accountId).toBe(guest.guestId)
    expect(command.children[0]?.identity).toEqual({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    const authorize = async (candidate = command) => {
      const started = clock().getTime(),
        input = ParentReportAcceptanceAuthorityRequestSchema.parse({
          purpose: 'weekly_parent_report_acceptance_authorization_v1',
          operationId: crypto.randomUUID(),
          window: {
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(started + 2000).toISOString(),
          },
          command: candidate,
          fingerprint: sha256Hex(canonicalParentReportCommand(candidate)),
        })
      const response = await s.membersRequest(PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH, {
        method: 'POST',
        body: input,
        headers: { 'x-consumer-id': 'messaging' },
      })
      return { response, body: await response.json() }
    }
    const positive = await authorize()
    expect(positive.response.status).toBe(200)
    expect(ParentReportAcceptanceAuthoritySchema.parse(positive.body).result.state).toBe(
      'authorized',
    )
    const tampered = await authorize({
      ...command,
      variables: { ...command.variables, resumo: 'Resumo inventado' },
    })
    expect(ParentReportAcceptanceAuthoritySchema.parse(tampered.body).result.state).toBe('denied')
    const opt = (disabled: boolean) =>
      s.membersRequest('/members/parents/report-prefs', {
        method: 'PUT',
        headers: parentHeaders,
        body: { disabled },
      })
    expect((await opt(true)).status).toBe(200)
    expect(ParentReportAcceptanceAuthoritySchema.parse((await authorize()).body).result.state).toBe(
      'denied',
    )
    expect((await opt(false)).status).toBe(200)
    await s.db
      .update(profileGuardians)
      .set({
        state: 'revoked',
        endsAt: clock(),
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(
        and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, guest.guestId)),
      )
    expect(ParentReportAcceptanceAuthoritySchema.parse((await authorize()).body).result.state).toBe(
      'denied',
    )
    await s.stopAuthority()
    const unavailable = await authorize()
    expect(unavailable.response.status).toBe(503)
    expect(unavailable.body).toMatchObject({
      error: { code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' },
    })
    expect(JSON.stringify(unavailable.body)).not.toMatch(/select|password|params|x-internal-token/)
  }, 30_000)
})
