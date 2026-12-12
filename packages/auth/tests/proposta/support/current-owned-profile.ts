import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CurrentOwnedLessonActorSchema } from '@sistemazero/core/creations/current-owned-lesson'
import { FAMILY_CONTINUITY_POLICY_VERSION } from '@sistemazero/core/family-continuity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { decodeJwt } from 'jose'
import { LoginService } from '../../../src/application/login/login.service'
import { codeMatchesHash } from '../../../src/application/otp/otp-code'
import { AuthTokenService } from '../../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../../src/domain/user/user.aggregate'
import { Email } from '../../../src/domain/value-objects/email'
import { DrizzleFamilyContinuityRepository } from '../../../src/infrastructure/persistence/drizzle/family-continuity.repository'
import { DrizzleRefreshTokenRepository } from '../../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import { otpCodes, profiles } from '../../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../../src/infrastructure/security/jose-token-issuer'
import { fakeHasher } from '../../fakes/in-memory'
import type { P102Stack } from './p102-stack'

export async function createCurrentRegularOwner(s: P102Stack, ttl = 900) {
  const repo = new DrizzleUserRepository(s.db),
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

export async function claimCurrentHistoricalProfile(
  s: P102Stack,
  f: Awaited<ReturnType<typeof createCurrentRegularOwner>>,
) {
  const home = await s.household(),
    profileId = await s.prepareHistoricalChild(home),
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
  return { home, profileId }
}
