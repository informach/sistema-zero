/** Auth RF/OwnParent and Members HTTP/SQL real; trusted header fixture, not a JWT/browser proof. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { refreshTokenFamilies, users } from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 preferências de relatório — conta parental atual', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('URL local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('Study P não configura adulto C=P; Parent atual sem filho próprio pode optar e revogação/cerca recusam', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      home = await s.household(),
      admission = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, admission)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const study = await s.studySession(home.principalId, profileId),
      at = new Date()
    const [studyFamily] = await s.db
      .select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    if (!studyFamily) throw new Error('RF Study real ausente.')
    const studyHeaders = {
      'x-auth-user-id': profileId,
      'x-auth-account-id': home.principalId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-kids-session-id': study.sessionId,
      [SESSION_EXPIRATION_HEADER]: studyFamily.expiresAt.toISOString(),
    }
    await s.db.insert(users).values({
      id: profileId,
      email: `${profileId}-adult@example.invalid`,
      firstName: 'Outra conta',
      lastName: 'QA',
      passwordHash: 'fixture-sem-credencial',
      status: 'active',
      createdAt: at,
      updatedAt: at,
    })
    const path = '/members/parents/report-prefs',
      send = (headers: Record<string, string>, disabled: boolean) =>
        s.membersRequest(path, { method: 'PUT', headers, body: { disabled } })
    const refused = await send(studyHeaders, true)
    expect(refused.status).toBe(403)
    expect(refused.headers.get('cache-control')).toBe('private, no-store')
    expect(
      await s.membersSql`select 1 from members.parent_report_prefs where account_id=${profileId}::uuid`,
    ).toHaveLength(0)
    const parent = await s.parentSession(profileId)
    const [rf] = await s.db
      .select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, parent.sessionId))
    if (!rf) throw new Error('RF real ausente.')
    const headers = { ...parent.headers, [SESSION_EXPIRATION_HEADER]: rf.expiresAt.toISOString() }
    const initial = await s.membersRequest(path, { headers })
    expect(initial.status).toBe(200)
    // A pilha local não configura o envio. Ao desligar o resumo também não há próxima data.
    expect(await initial.json()).toEqual({ disabled: false, nextSendAt: null })
    const saved = await send(headers, true)
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({ disabled: true, nextSendAt: null })
    expect(
      await s.membersSql`select disabled from members.parent_report_prefs where account_id=${profileId}::uuid`,
    ).toMatchObject([{ disabled: true }])
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, parent.sessionId))
    expect((await send(headers, false)).status).toBe(403)
    expect(
      await s.membersSql`select disabled from members.parent_report_prefs where account_id=${profileId}::uuid`,
    ).toMatchObject([{ disabled: true }])
    const renewed = await s.parentSession(profileId)
    const [next] = await s.db
      .select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, renewed.sessionId))
    if (!next) throw new Error('RF atual ausente.')
    await s.membersSql`insert into members.account_deletion_fences(account_id,created_at) values(${profileId}::uuid,now())`
    const fenced = await send(
      { ...renewed.headers, [SESSION_EXPIRATION_HEADER]: next.expiresAt.toISOString() },
      false,
    )
    expect(fenced.status).toBeGreaterThanOrEqual(400)
    expect(
      await s.membersSql`select disabled from members.parent_report_prefs where account_id=${profileId}::uuid`,
    ).toMatchObject([{ disabled: true }])
  }, 60_000)
})
