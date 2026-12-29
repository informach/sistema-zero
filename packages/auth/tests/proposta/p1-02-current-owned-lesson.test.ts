/** Real Login/JWT/SID/Auth HTTP + composed Members HTTP/PG. Gateway HMAC hop is declared, not instantiated. No R2/provider. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CurrentOwnedLessonActorSchema,
  currentOwnedLessonPath,
  currentOwnedLessonReplySchema,
} from '@sistemazero/core/creations/current-owned-lesson'
import { decodeJwt } from 'jose'
import { LoginService } from '../../src/application/login/login.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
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
      ).execute({ email: user.email, password: 'synthetic-fam115' }),
      claims = await issuer.verifyAccessToken(tokens.accessToken),
      exp = decodeJwt(tokens.accessToken).exp
    if (!claims?.sid || !exp) throw new Error('Real regular session absent.')
    const actor = CurrentOwnedLessonActorSchema.parse({
      kind: 'adult_account',
      accountId: user.id,
      sessionId: claims.sid,
      sessionExpiresAt: new Date(exp * 1000).toISOString(),
    })
    return { actor, tokens, issuer }
  }
  async function course(accountId: string) {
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
    await s.membersSql`insert into members.courses(id,slug,title,status,audience,learner,version,created_at,updated_at) values(${courseId},${slug},'Curso parental sintético','published','kids','parents',1,${at},${at})`
    await s.membersSql`insert into members.modules(id,course_id,title,created_at,updated_at) values(${moduleId},${courseId},'Módulo',${at},${at})`
    await s.membersSql`insert into members.lessons(id,course_id,module_id,slug,title,is_published,created_at,updated_at) values(${lessonId},${courseId},${moduleId},'aula','Modelo',true,${at},${at})`
    await s.membersSql`insert into members.lesson_blocks(id,lesson_id,kind,content_revision,content) values(${itemId},${lessonId},'molda','v1',${s.membersSql.json({ kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' })})`
    await s.membersSql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,course_ref,source_kind,source_id,idempotency_key,snapshot,granted_at,created_at,updated_at)
      values(${id},${accountId},${productId},'course','course',${slug},'manual',${id},${id},${s.membersSql.json(snapshot)},${at},${at},${at})`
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
