import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { decodeJwt } from 'jose'
import postgres from 'postgres'
import { LoginService } from '../../src/application/login/login.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import type { UserRole } from '../../src/domain/user/user.role'
import { Email } from '../../src/domain/value-objects/email'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import {
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { fakeHasher } from '../fakes/in-memory'

/** Auth real: banco GUID, migrations oficiais, emissão e verificação de JWT/sessão. */
export async function familyShowcaseAuthFixture(baseUrl: string) {
  const base = new URL(baseUrl)
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname))
    throw new Error('Apenas banco local descartável.')
  base.pathname = '/postgres'
  const admin = postgres(base.toString(), { max: 1, onnotice: () => {} }),
    name = `fam_roster_${randomUUID().replaceAll('-', '')}`
  await admin.unsafe(`create database "${name}"`)
  base.pathname = `/${name}`
  const connection = createDbConnection(base.toString(), { max: 5 })
  try {
    await migrate(connection.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
  } catch (error) {
    await connection.close()
    await admin.unsafe(`drop database "${name}"`)
    await admin.end()
    throw error
  }
  const people = new DrizzleUserRepository(connection.db),
    secret = new TextEncoder().encode('segredo-sintetico-fam05-sem-producao')
  const issuer = createJoseTokenIssuer({
    signing: { alg: 'HS256', signKey: secret, verifyKey: secret, jwks: { keys: [] } },
    issuer: 'fam05-test',
    audience: 'fam05-test',
    accessTtlSeconds: 900,
  })
  const login = new LoginService(
    people,
    fakeHasher,
    new AuthTokenService(issuer, new DrizzleRefreshTokenRepository(connection.db), {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
    }),
  )
  const account = async (role: UserRole = 'customer') => {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`${randomUUID()}@example.invalid`),
      passwordHash: await fakeHasher.hash('senha-sintetica-fam05'),
      firstName: 'Pessoa',
      lastName: 'Sintética',
      role,
      passwordSet: true,
    })
    await people.create(user)
    return user
  }
  const session = async (role: UserRole = 'customer') => {
    const user = await account(role),
      { tokens } = await login.execute({ email: user.email, password: 'senha-sintetica-fam05' }),
      claims = await issuer.verifyAccessToken(tokens.accessToken),
      exp = decodeJwt(tokens.accessToken).exp
    if (!claims?.sid || !exp) throw new Error('Sessão real ausente.')
    return {
      user,
      userId: user.id,
      sessionId: claims.sid,
      sessionExpiresAt: new Date(exp * 1000).toISOString(),
      tokens,
    }
  }
  const guardian = async (
    profileId: string,
    userId: string,
    permissions: (typeof profileGuardians.$inferInsert)['permissions'] = ['read_progress'],
    role: 'principal' | 'companion' = 'companion',
    at = new Date(),
  ) => {
    const proof = randomUUID(),
      db = connection.db
    await db.insert(guardianAuthorities).values({
      id: proof,
      profileId,
      userId,
      method: 'manual_review',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      policyVersion: 'fixture-fam05',
      evidenceRef: randomUUID(),
      verifiedBy: userId,
      assessedAt: at,
    })
    await db.insert(profileGuardians).values({
      profileId,
      userId,
      role,
      state: 'active',
      permissions,
      authorityDecisionRef: proof,
      activationBasis: 'verified_transfer',
      startsAt: at,
    })
    return proof
  }
  const guarded = async (viewerId: string) => {
    const creator = await account(),
      familyId = randomUUID(),
      id = randomUUID(),
      at = new Date(),
      db = connection.db
    await db.insert(familyAccounts).values({
      id: familyId,
      state: 'active',
      principalUserId: viewerId,
      createdAt: at,
      updatedAt: at,
    })
    await db.insert(profiles).values({
      id,
      accountUserId: creator.id,
      familyId,
      custodyKind: 'family_account',
      name: 'Criança Sintética',
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    const proof = await guardian(id, viewerId, ['read_progress'], 'principal', at)
    await connection.sql`update auth.profiles set created_at='2026-01-01T00:00:00.654321Z' where id=${id}`
    return {
      creator,
      id,
      proof,
      subject: {
        subjectKind: 'learner_profile' as const,
        subjectId: id,
        creatorAccountSnapshotId: creator.id,
        subjectCreatedAt: '2026-01-01T00:00:00.654321Z',
      },
    }
  }
  return {
    connection,
    url: base.toString(),
    tokenIssuer: issuer,
    account,
    session,
    guarded,
    guardian,
    async close() {
      await connection.close()
      await admin.unsafe(`drop database "${name}"`)
      await admin.end({ timeout: 2 })
    },
  }
}
