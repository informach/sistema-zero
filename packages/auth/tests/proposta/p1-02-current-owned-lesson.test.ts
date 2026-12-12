/** Real Login/JWT/SID/Auth HTTP + composed Members HTTP/PG. Gateway HMAC hop is declared, not instantiated. No R2/provider. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CurrentOwnedLessonActorSchema,
  currentOwnedLessonPath,
  currentOwnedLessonReplySchema,
} from '@sistemazero/core/creations/current-owned-lesson'
import { FAMILY_CONTINUITY_POLICY_VERSION } from '@sistemazero/core/family-continuity'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import {
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
  sha256Hex,
} from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { decodeJwt } from 'jose'
import { z } from 'zod'
import { LoginService } from '../../src/application/login/login.service'
import { codeMatchesHash } from '../../src/application/otp/otp-code'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { DrizzleFamilyContinuityRepository } from '../../src/infrastructure/persistence/drizzle/family-continuity.repository'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import { otpCodes, profiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { fakeHasher } from '../fakes/in-memory'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('FAM115 real current regular session to legacy own lesson SQL', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Local bootstrap absent.')
    stack = await startP102Stack(configured)
  }, 240000)
  afterAll(async () => {
    await stack?.stop()
  }, 60000)
  function real() {
    if (!stack) throw new Error('Real stack absent.')
    return stack
  }
  async function owner(ttl = 900) {
    const s = real(),
      repo = new DrizzleUserRepository(s.db),
      secret = new TextEncoder().encode('synthetic-fam115-jwt-secret-no-production'),
      issuer = createJoseTokenIssuer({
        signing: { alg: 'HS256', signKey: secret, verifyKey: secret, jwks: { keys: [] } },
        issuer: 'fam115',
        audience: 'fam115',
        accessTtlSeconds: ttl,
      }),
      user = UserAggregate.register({
        id: randomUUID(),
        email: Email.create(`${randomUUID()}@example.invalid`),
        passwordHash: await fakeHasher.hash('synthetic-fam115'),
        firstName: 'Pessoa',
        lastName: 'Sintética',
        role: 'customer',
        passwordSet: true,
      })
    await repo.create(user)
    const { tokens } = await new LoginService(
        repo,
        fakeHasher,
        new AuthTokenService(issuer, new DrizzleRefreshTokenRepository(s.db), {
          refreshTtlDays: 30,
          impersonationRefreshTtlSeconds: 7200,
        }),
      ).execute({ email: user.email, password: 'synthetic-fam115', app: 'familia' }),
      claims = await issuer.verifyAccessToken(tokens.accessToken),
      exp = decodeJwt(tokens.accessToken).exp
    if (!claims?.sid || !exp) throw new Error('Real regular session absent.')
    const actor = CurrentOwnedLessonActorSchema.parse({
      kind: 'adult_account',
      accountId: user.id,
      sessionId: claims.sid,
      sessionExpiresAt: new Date(exp * 1000).toISOString(),
    })
    return { actor, tokens, issuer, email: user.email }
  }
  async function course(accountId: string, audience: 'kids' | 'adult' = 'kids') {
    const s = real(),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      itemId = randomUUID(),
      slug = `fam115-${courseId}`,
      id = randomUUID(),
      productId = randomUUID(),
      at = new Date().toISOString(),
      snapshot = {
        offerId: id,
        offerSlug: slug,
        productId,
        sku: slug,
        name: 'Curso parental sintético',
        kind: 'course',
        accessType: 'course',
        courseRef: slug,
        fulfillment: null,
        resolvedAt: at,
        accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
      }
    // Admission also composes Drizzle on this client; its JSON serializers accept encoded text.
    // Explicit jsonb casts preserve the same raw-SQL fixture before and after that composition.
    await s.membersSql`insert into members.courses(id,slug,title,status,audience,learner,version,created_at,updated_at) values(${courseId},${slug},'Curso sintético','published',${audience},${audience === 'adult' ? 'child' : 'parents'},1,${at},${at})`
    await s.membersSql`insert into members.modules(id,course_id,title,created_at,updated_at) values(${moduleId},${courseId},'Módulo',${at},${at})`
    await s.membersSql`insert into members.lessons(id,course_id,module_id,slug,title,is_published,created_at,updated_at) values(${lessonId},${courseId},${moduleId},'aula','Modelo',true,${at},${at})`
    await s.membersSql`insert into members.lesson_blocks(id,lesson_id,kind,content_revision,content) values(${itemId},${lessonId},'molda','v1',${JSON.stringify({ kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' })}::text::jsonb)`
    await s.membersSql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,course_ref,source_kind,source_id,idempotency_key,snapshot,granted_at,created_at,updated_at)
      values(${id},${accountId},${productId},'course','course',${slug},'manual',${id},${id},${JSON.stringify(snapshot)}::text::jsonb,${at},${at},${at})`
    return {
      tool: 'lesson-molda' as const,
      itemId,
      name: 'Modelo próprio',
      kind: 'model',
      itemUpdatedAt: at,
      bytes: 12,
      baseRevision: 0,
    }
  }
  async function post(
    operation: Parameters<typeof currentOwnedLessonPath>[0],
    actor: ReturnType<typeof CurrentOwnedLessonActorSchema.parse>,
    input: unknown,
  ) {
    return real().membersRequest(currentOwnedLessonPath(operation), {
      method: 'POST',
      headers: { 'x-consumer-id': 'member-shell' },
      body: { requestId: randomUUID(), actor, input },
    })
  }
  test('real login SID revoked while JWT still verifies: list/commit/reserve denied and no new SQL effect', async () => {
    const f = await owner(),
      input = await course(f.actor.accountId),
      before = await post('reserve', f.actor, input)
    expect(before.status).toBe(200)
    const accepted = currentOwnedLessonReplySchema('reserve').parse(await before.json())
    expect(accepted.request.actor).toEqual(f.actor)
    expect(
      Date.parse(accepted.receipt.validUntil) - Date.parse(accepted.receipt.checkedAt),
    ).toBeLessThanOrEqual(2000)
    await real()
      .sql`update auth.refresh_token_families set revoked_at=clock_timestamp() where id=${f.actor.sessionId}`
    expect((await f.issuer.verifyAccessToken(f.tokens.accessToken))?.sid).toBe(f.actor.sessionId)
    for (const suffix of ['', '?audience=kids', '?audience=adult']) {
      const legacy = await real().membersRequest(
        `/members/creations/${input.tool}/${input.itemId}/upload${suffix}`,
        {
          method: 'POST',
          body: input,
          // Declared regular Gateway translation: no profile/account header is manufactured.
          headers: {
            'x-auth-user-id': f.actor.accountId,
            'x-auth-regular-session-id': f.actor.sessionId,
          },
        },
      )
      expect(legacy.status).toBe(403)
    }
    for (const [operation, command] of [
      ['list', { tool: input.tool }],
      ['reserve', input],
      ['confirm', { tool: input.tool, itemId: input.itemId, revision: 1 }],
    ] as const) {
      const response = await post(operation, f.actor, command)
      expect(response.status).toBe(403)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    const rows = await real()
      .membersSql`select revision,last_reserved_revision,pending_revision,storage_ref from members.creations where audience='adult' and user_id=${f.actor.accountId} and item_id=${input.itemId}`
    expect(rows).toMatchObject([
      { revision: 0, last_reserved_revision: 1, pending_revision: 1, storage_ref: null },
    ])
  })
  test('original real JWT expiration clips a waiting SQL effect: 503 and no row/binding', async () => {
    const s = real(),
      setup = await owner(),
      input = await course(setup.actor.accountId),
      f = await owner(2)
    // A new real owner gets the same paid course source, never a fabricated child identity.
    await s.membersSql`update members.entitlements set user_id=${f.actor.accountId} where user_id=${setup.actor.accountId}`
    const locker = await s.membersSql.reserve(),
      lockKey = `members-account:${f.actor.accountId}`
    await locker`select pg_advisory_lock(hashtextextended(${lockKey},0))`
    try {
      const pending = post('reserve', f.actor, input),
        started = Date.now()
      let witnessed = false
      while (Date.now() - started < 1500) {
        const rows =
          await s.membersSql`select 1 from pg_locks where locktype='advisory' and granted=false and classid=((hashtextextended(${lockKey},0)>>32)&4294967295)::oid and objid=(hashtextextended(${lockKey},0)&4294967295)::oid`
        if (rows.length) {
          witnessed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(witnessed).toBe(true)
      await Bun.sleep(Math.max(1, Date.parse(f.actor.sessionExpiresAt) - Date.now() + 20))
      await locker`select pg_advisory_unlock(hashtextextended(${lockKey},0))`
      expect((await pending).status).toBe(503)
      expect(
        await s.membersSql`select 1 from members.creations where audience='adult' and user_id=${f.actor.accountId}`,
      ).toHaveLength(0)
      expect(
        await s.membersSql`select 1 from members.creation_subject_bindings where user_id=${f.actor.accountId}`,
      ).toHaveLength(0)
    } finally {
      await locker`select pg_advisory_unlock_all()`
      locker.release()
    }
  }, 10000)
  test('real guardian invitation and own OTP preserve P/creator after25 through regular lesson CRUD; revocation denies', async () => {
    const s = real(),
      home = await s.household(),
      profileId = await s.prepareHistoricalChild(home),
      f = await owner(),
      continuity = new DrizzleFamilyContinuityRepository(s.db, () => new Date(), {
        maxAttempts: 5,
        matches: codeMatchesHash,
      })
    await s.db
      .update(profiles)
      .set({ birthDate: `${new Date().getUTCFullYear() - 26}-01-01`, ageVersion: 2 })
      .where(eq(profiles.id, profileId))
    const invitation = await continuity.invite(
      { userId: home.principalId, sessionId: home.session.sessionId },
      {
        requestId: randomUUID(),
        profileId,
        recipientEmail: f.email,
      },
    )
    if (!invitation.token) throw new Error('Expected the real guardian invitation')
    const code = '123456'
    await s.db.insert(otpCodes).values({
      id: randomUUID(),
      userId: f.actor.accountId,
      purpose: 'step_up',
      codeHash: sha256Hex(code),
      expiresAt: new Date(Date.now() + 600000),
    })
    expect(
      await continuity.claim(
        { userId: f.actor.accountId, sessionId: f.actor.sessionId },
        {
          token: invitation.token,
          code,
          policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
          acknowledgeOwnProfile: true,
        },
      ),
    ).toMatchObject({ kind: 'claimed' })
    const actor = CurrentOwnedLessonActorSchema.parse({
        ...f.actor,
        kind: 'owned_learner_profile',
        profileId,
      }),
      input = await course(f.actor.accountId),
      reservation = await post('reserve', actor, input)
    expect({ status: reservation.status, body: await reservation.clone().json() }).toMatchObject({
      status: 200,
    })
    const reserved = currentOwnedLessonReplySchema('reserve').parse(await reservation.json())
    expect(reserved.identity).toEqual({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(reserved.receipt.authority).toMatchObject({
      actor: { userId: f.actor.accountId, sessionId: f.actor.sessionId },
      subject: { kind: 'learner_profile', profileId },
      sessionKind: 'regular_profile',
    })
    expect(reserved.result.storageKey).toBe(
      `creations/${profileId}/lesson-molda/${input.itemId}/1.json.gz`,
    )
    expect(
      (await post('confirm', actor, { tool: input.tool, itemId: input.itemId, revision: 1 }))
        .status,
    ).toBe(200)
    const download = await post('download', actor, { tool: input.tool, itemId: input.itemId })
    expect(download.status).toBe(200)
    expect(
      currentOwnedLessonReplySchema('download').parse(await download.json()).result.storageKey,
    ).toBe(reserved.result.storageKey)
    const listing = await post('list', actor, { tool: input.tool })
    expect(listing.status).toBe(200)
    expect(
      currentOwnedLessonReplySchema('list').parse(await listing.json()).result.items,
    ).toHaveLength(1)
    expect([
      ...(await s.membersSql`select user_id,account_id,audience,revision from members.creations where user_id=${profileId} and item_id=${input.itemId}`),
    ]).toEqual([
      { user_id: profileId, account_id: home.principalId, audience: 'kids', revision: 1 },
    ])
    expect(
      await s.membersSql`select 1 from members.creations where user_id=${f.actor.accountId} and item_id=${input.itemId}`,
    ).toHaveLength(0)
    expect(
      (await post('remove', actor, { tool: input.tool, itemId: input.itemId, baseRevision: 1 }))
        .status,
    ).toBe(200)
    // The regular public course/lesson routes must resolve the same physical profile too.
    // Trusted Gateway headers are the declared boundary of this stack, not a fabricated Kids JWT.
    const adultCourse = await course(f.actor.accountId, 'adult'),
      [native] = await s.membersSql<{ slug: string; course_id: string; lesson_id: string }[]>`
        select c.id as course_id,c.slug,l.id as lesson_id from members.lesson_blocks b
        join members.lessons l on l.id=b.lesson_id join members.courses c on c.id=l.course_id
        where b.id=${adultCourse.itemId}`
    if (!native) throw new Error('Native course fixture absent.')
    const headers = {
        'x-auth-user-id': f.actor.accountId,
        'x-consumer-id': 'member-shell',
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-app': 'familia',
        [REGULAR_SESSION_HEADER]: f.actor.sessionId,
        [SESSION_EXPIRATION_HEADER]: f.actor.sessionExpiresAt,
        [OWNED_LEARNING_PROFILE_HEADER]: profileId,
      },
      coursePath = `/members/courses/${native.slug}`,
      lessonPath = `${coursePath}/lessons/${native.lesson_id}`
    for (const path of [
      `${coursePath}?audience=adult`,
      `${lessonPath}?audience=adult`,
      `${coursePath}/progress`,
    ]) {
      const reply = await s.membersRequest(path, { headers })
      expect({ path, status: reply.status, body: await reply.json() }).toMatchObject({
        status: 200,
      })
    }
    const positioned = await s.membersRequest(`${lessonPath}/position`, {
      method: 'PUT',
      headers,
      body: { positionSeconds: 12 },
    })
    expect({ status: positioned.status, body: await positioned.json() }).toMatchObject({
      status: 200,
    })
    expect([
      ...(await s.membersSql`select user_id,subject_kind,position_seconds from members.lesson_progress where lesson_id=${native.lesson_id}`),
    ]).toEqual([{ user_id: profileId, subject_kind: 'learner_profile', position_seconds: 12 }])
    // Physical course grants stay with P/kids; neither D/adult nor a band gift is a course gain.
    await s.membersSql`insert into members.studio_block_grants(id,user_id,audience,course_id,blocks,granted_at)
      values(${randomUUID()},${profileId},'kids',${native.course_id},${JSON.stringify(['sz_g2d_create_ship'])}::text::jsonb,now()),
      (${randomUUID()},${f.actor.accountId},'adult',${native.course_id},${JSON.stringify(['other-account-block'])}::text::jsonb,now())`
    await s.membersSql`insert into members.studio_block_grants(id,user_id,audience,source_band,blocks,granted_at)
      values(${randomUUID()},${profileId},'kids','faisca',${JSON.stringify(['band-only-block'])}::text::jsonb,now())`
    const unlocksPath = '/members/studio/unlocks?audience=adult&source=course',
      unlocks = await s.membersRequest(unlocksPath, { headers })
    expect({ status: unlocks.status, body: await unlocks.json() }).toEqual({
      status: 200,
      body: { blocks: ['sz_g2d_create_ship'] },
    })
    const fullUnlocksPath = '/members/studio/unlocks?audience=adult',
      fullUnlocks = await s.membersRequest(fullUnlocksPath, { headers }),
      fullRaw = await fullUnlocks.json()
    expect(fullUnlocks.status, JSON.stringify(fullRaw)).toBe(200)
    const fullBody = z.strictObject({ blocks: z.array(z.string()) }).parse(fullRaw)
    expect(fullBody.blocks).toContain('sz_g2d_create_ship')
    expect(fullBody.blocks).toContain('band-only-block')
    expect(fullBody.blocks).not.toContain('other-account-block')
    const bandGrants = await s.membersSql<
      { user_id: string; audience: string; source_band: string; write_version: string }[]
    >`
      select user_id,audience,source_band,xmin::text as write_version from members.studio_block_grants
      where user_id in (${profileId}::uuid,${f.actor.accountId}::uuid) and source_band='realizador'`
    expect(
      bandGrants.map(({ user_id, audience, source_band }) => ({ user_id, audience, source_band })),
    ).toEqual([{ user_id: profileId, audience: 'kids', source_band: 'realizador' }])
    const unchanged = await s.membersRequest(fullUnlocksPath, { headers })
    expect(unchanged.status).toBe(200)
    expect([
      ...(await s.membersSql`
      select user_id,audience,source_band,xmin::text as write_version from members.studio_block_grants
      where user_id in (${profileId}::uuid,${f.actor.accountId}::uuid) and source_band='realizador'`),
    ]).toEqual([...bandGrants])
    const courseOnly = await s.membersRequest(unlocksPath, { headers })
    expect({ status: courseOnly.status, body: await courseOnly.json() }).toEqual({
      status: 200,
      body: { blocks: ['sz_g2d_create_ship'] },
    })
    expect(
      (
        await s.membersRequest(lessonPath, {
          headers: { ...headers, [OWNED_LEARNING_PROFILE_HEADER]: randomUUID() },
        })
      ).status,
    ).toBe(403)
    await s.sql`update auth.refresh_token_families set revoked_at=now() where id=${f.actor.sessionId}`
    expect((await post('list', actor, { tool: input.tool })).status).toBe(403)
    expect((await post('reserve', actor, input)).status).toBe(403)
    expect((await s.membersRequest(lessonPath, { headers })).status).toBe(403)
    expect((await s.membersRequest(unlocksPath, { headers })).status).toBe(403)
    expect((await s.membersRequest(fullUnlocksPath, { headers })).status).toBe(403)
    expect(
      (
        await s.membersRequest(`${lessonPath}/position`, {
          method: 'PUT',
          headers,
          body: { positionSeconds: 24 },
        })
      ).status,
    ).toBe(403)
    expect([
      ...(await s.membersSql`select user_id,subject_kind,position_seconds from members.lesson_progress where lesson_id=${native.lesson_id}`),
    ]).toEqual([{ user_id: profileId, subject_kind: 'learner_profile', position_seconds: 12 }])
  })
  test('actual Auth outage fails closed without falling back to a signed JWT or legacy write', async () => {
    const f = await owner(),
      input = await course(f.actor.accountId)
    await real().stopAuthority()
    expect((await f.issuer.verifyAccessToken(f.tokens.accessToken))?.sid).toBe(f.actor.sessionId)
    const response = await post('reserve', f.actor, input)
    expect(response.status).toBe(503)
    expect(
      await real()
        .membersSql`select 1 from members.creations where audience='adult' and user_id=${f.actor.accountId}`,
    ).toHaveLength(0)
  })
})
