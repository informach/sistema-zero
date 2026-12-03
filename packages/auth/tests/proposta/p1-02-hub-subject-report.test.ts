/** Auth + Members + Hub reais; metadata de vitrine é fixture, não prova publicação/R2. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import { SubjectToolUsageSchema } from '@sistemazero/core/learning-identity/tool-usage'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  createDbConnection,
  type DbConnection,
} from '../../../hub/src/infrastructure/persistence/drizzle/db'
import {
  channels,
  generalContentSubjects,
  spaces,
  threads,
} from '../../../hub/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 agregados privados: Auth/Members/Hub reais', () => {
  let stack: P102Stack | undefined, hub: DbConnection | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente')
    stack = await startP102Stack(configured)
    hub = createDbConnection(stack.hub.databaseUrl, { max: 2 })
  }, 240000)
  afterAll(async () => {
    try {
      await hub?.close()
    } finally {
      await stack?.stop()
    }
  }, 60000)
  test('B sem compra lê jogo deP apósA removido; staff lê só uso e revogações atuais fecham as leituras', async () => {
    if (!stack || !hub) throw new Error('Stack ausente')
    const s = stack,
      db = hub.db,
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1)
    const profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      staff = await s.superadmin('staff')
    const spaceId = randomUUID(),
      channelId = randomUUID(),
      now = new Date()
    await db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Relatórios SZ',
      audience: 'kids',
      requiresApproval: false,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Construções',
      createdAt: now,
      updatedAt: now,
    })
    const created = await fetch(`${s.hub.url}/hub/channels/${channelId}/threads`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
      },
      body: JSON.stringify({ title: 'Construção da criança', body: 'Projeto da semana' }),
    })
    const createdBody: unknown = await created.json()
    expect({ status: created.status, body: createdBody }).toMatchObject({ status: 201 })
    const post = z.object({ id: z.string().uuid() }).parse(createdBody),
      playId = randomUUID()
    // Seletor/autor vem da escrita real qualificada acima. Só metadata da vitrine é preparada.
    await db
      .update(threads)
      .set({ isShowcase: true, playId, status: 'visible', playsCount: 5 })
      .where(eq(threads.id, post.id))
    expect(
      (
        await db
          .select()
          .from(generalContentSubjects)
          .where(eq(generalContentSubjects.targetId, post.id))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(home.principalId)
    await s.db
      .update(familyAccounts)
      .set({ principalUserId: null, state: 'recovery_pending' })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    await db.execute(
      sql`insert into hub.account_deletion_fences(account_id) values(${home.principalId}::uuid)`,
    )
    await s.membersSql`insert into members.account_deletion_fences(account_id,created_at) values(${home.principalId}::uuid,now())`
    const parental = await s.membersRequest(`/members/parents/children/${profileId}/games`, {
      headers: guest.session.headers,
    })
    const parentBody: unknown = await parental.json()
    expect({ status: parental.status, body: parentBody }).toMatchObject({ status: 200 })
    const page = ParentGamesSchema.parse(parentBody)
    expect(page.state).toBe('available')
    expect(page.games?.map((game) => game.playId)).toEqual([playId])
    expect(JSON.stringify(page)).not.toContain(home.principalId)
    expect(JSON.stringify(page)).not.toContain(guest.session.sessionId)
    const headers = {
      'x-auth-user-id': staff.userId,
      'x-auth-user-role': 'staff',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: staff.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
    }
    const usage = await s.membersRequest(
      `/members/admin/learners/learner_profile/${profileId}/tool-usage`,
      { headers },
    )
    const usageBody: unknown = await usage.json()
    expect({ status: usage.status, body: usageBody }).toMatchObject({ status: 200 })
    const view = SubjectToolUsageSchema.parse(usageBody)
    expect(view.mural).toMatchObject({ published: 1, plays: 5 })
    expect(view.subject).toEqual({ kind: 'learner_profile', profileId })
    expect(JSON.stringify(view)).not.toContain(home.principalId)
    // Alegar superadmin na borda não muda o papel staff atual atestado pelo Auth.
    for (const kind of ['certificates', 'ratings'])
      expect(
        (
          await s.membersRequest(`/members/admin/learners/learner_profile/${profileId}/${kind}`, {
            headers: { ...headers, 'x-auth-user-role': 'superadmin' },
          })
        ).status,
      ).toBe(403)
    const outsider = await s.parentSession(await s.user())
    expect(
      (
        await s.membersRequest(`/members/parents/children/${profileId}/games`, {
          headers: outsider.headers,
        })
      ).status,
    ).toBe(404)
    await s.db
      .update(profileGuardians)
      .set({
        state: 'revoked',
        endsAt: new Date(),
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(
        and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, guest.guestId)),
      )
    expect(
      (
        await s.membersRequest(`/members/parents/children/${profileId}/games`, {
          headers: guest.session.headers,
        })
      ).status,
    ).toBe(404)
    await s.db
      .update(users)
      .set({ role: 'customer', version: sql`${users.version}+1` })
      .where(eq(users.id, staff.userId))
    expect(
      (
        await s.membersRequest(`/members/admin/learners/learner_profile/${profileId}/tool-usage`, {
          headers,
        })
      ).status,
    ).toBe(403)
    // As rotas por UUID cru foram retiradas; não existe recuo produtivo para seus agregados.
    expect(
      (
        await s.membersRequest(
          `/members/admin/members/${profileId}/tool-usage?profileIds=${profileId}`,
          { headers },
        )
      ).status,
    ).toBe(404)
  })
  test('ponte parental privada V1 real preserva jogos sem custódia e fecha após remover o criador', async () => {
    if (!stack || !hub) throw new Error('Stack ausente')
    const s = stack,
      db = hub.db,
      creator = await s.user(),
      profileId = randomUUID(),
      now = new Date(),
      birth = new Date()
    birth.setUTCFullYear(birth.getUTCFullYear() - 9)
    // Registro privado histórico explícito: nenhuma guarda/custódia ou família é fabricada.
    await s.db.insert(profiles).values({
      id: profileId,
      accountUserId: creator,
      name: 'Perfil privado sintético',
      birthDate: birth.toISOString().slice(0, 10),
      status: 'active',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    const study = await s.studySession(creator, profileId),
      parent = await s.parentSession(creator),
      spaceId = randomUUID(),
      channelId = randomUUID()
    await db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Jogos privados históricos',
      audience: 'kids',
      requiresApproval: false,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Construções privadas',
      createdAt: now,
      updatedAt: now,
    })
    const created = await fetch(`${s.hub.url}/hub/channels/${channelId}/threads`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
        'x-auth-user-id': profileId,
        'x-auth-account-id': creator,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
      },
      body: JSON.stringify({ title: 'Criação privada preservada', body: 'Projeto da criança' }),
    })
    const body: unknown = await created.json()
    expect({ status: created.status, body }).toMatchObject({ status: 201 })
    const post = z.object({ id: z.string().uuid() }).parse(body),
      playId = randomUUID()
    // Apenas metadata de vitrine; autoria vem da escrita real e binding qualificado.
    await db
      .update(threads)
      .set({ isShowcase: true, playId, status: 'visible', playsCount: 2 })
      .where(eq(threads.id, post.id))
    const response = await s.membersRequest(`/members/parents/children/${profileId}/games`, {
        headers: parent.headers,
      }),
      result: unknown = await response.json()
    expect({ status: response.status, body: result }).toMatchObject({ status: 200 })
    const page = ParentGamesSchema.parse(result)
    expect(page.state).toBe('available')
    expect(page.games?.map((game) => game.playId)).toEqual([playId])
    expect(JSON.stringify(page)).not.toContain(creator)
    expect(JSON.stringify(page)).not.toContain(parent.sessionId)
    const outsider = await s.parentSession(await s.user())
    expect(
      (
        await s.membersRequest(`/members/parents/children/${profileId}/games`, {
          headers: outsider.headers,
        })
      ).status,
    ).toBe(404)
    await s.db.delete(users).where(eq(users.id, creator))
    expect(
      (
        await s.membersRequest(`/members/parents/children/${profileId}/games`, {
          headers: parent.headers,
        })
      ).status,
    ).toBe(404)
  })
})
