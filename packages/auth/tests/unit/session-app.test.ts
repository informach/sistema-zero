import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { decodeJwt, SignJWT } from 'jose'
import { ImpersonationSessionValidator } from '../../src/application/impersonation/impersonation-session-validator'
import { RefreshService } from '../../src/application/refresh/refresh.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import type { InstitutionLinkRecord } from '../../src/domain/institution-links/institution-link'
import { SchoolStaffRequiredError } from '../../src/domain/session/session-app.errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import {
  InMemoryProfileRepository,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  silentLogger,
} from '../fakes/in-memory'
import { InMemoryInstitutionLinkRepository } from '../fakes/institution-links'
import { hs256Signing, testTokenIssuer } from '../helpers'

/**
 * Jornada única (J4b): o Auth atesta o app em que a sessão foi aberta (claim `app`). O Família é o
 * padrão; o Escola exige vínculo de equipe ativo; Kids e perfil são sempre do Kids.
 */
function fixture() {
  const issuer = testTokenIssuer(),
    refresh = new InMemoryRefreshTokenRepository(),
    links = new InMemoryInstitutionLinkRepository(),
    tokens = new AuthTokenService(issuer, refresh, {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
      institutionLinks: links,
    }),
    user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create('professora@example.test'),
      passwordHash: 'fixture',
      firstName: 'Ana',
      lastName: 'Lima',
      role: 'customer',
    })
  return { issuer, refresh, links, tokens, user }
}

function link(
  subjectId: string,
  overrides: Partial<InstitutionLinkRecord> = {},
): InstitutionLinkRecord {
  const now = new Date()
  return {
    id: randomUUID(),
    subjectId,
    subjectKind: 'account',
    institutionId: randomUUID(),
    institutionKind: 'escola',
    role: 'professor',
    grade: null,
    status: 'active',
    startsAt: new Date(now.getTime() - 60_000),
    endsAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('app da sessão (J4b)', () => {
  test('a sessão regular sem app é do Família, na claim e na família', async () => {
    const f = fixture()
    const issued = await f.tokens.issueForUser(f.user, { authenticatedAt: new Date() })
    expect(decodeJwt(issued.accessToken).app).toBe('familia')
    expect([...f.refresh.families.values()][0]?.app).toBe('familia')
    expect((await f.issuer.verifyAccessToken(issued.accessToken))?.app).toBe('familia')
  })

  test('o Escola abre só com vínculo de equipe ativo e o app segue na renovação', async () => {
    const f = fixture()
    await expect(f.tokens.issueForUser(f.user, { app: 'escola' })).rejects.toBeInstanceOf(
      SchoolStaffRequiredError,
    )
    // Aluno, vínculo encerrado ou vínculo com outro tipo de instituição não abrem o Escola.
    for (const row of [
      link(f.user.id, { role: 'aluno' }),
      link(f.user.id, { status: 'ended' }),
      link(f.user.id, { endsAt: new Date(Date.now() - 1000) }),
    ])
      f.links.rows.set(row.id, row)
    await expect(f.tokens.issueForUser(f.user, { app: 'escola' })).rejects.toBeInstanceOf(
      SchoolStaffRequiredError,
    )
    expect(f.refresh.families.size).toBe(0)

    const staff = link(f.user.id, { role: 'gestao' })
    f.links.rows.set(staff.id, staff)
    const issued = await f.tokens.issueForUser(f.user, { app: 'escola' })
    expect(decodeJwt(issued.accessToken).app).toBe('escola')
    const [familyId, family] = [...f.refresh.families.entries()][0]!
    expect(family.app).toBe('escola')
    const record = await f.refresh.findByHash(
      [...f.refresh.byId.values()][0]?.tokenHash ?? 'nenhum',
    )
    expect(record?.familyApp).toBe('escola')
    const rotated = await f.tokens.rotate(f.user, familyId, { app: record?.familyApp ?? undefined })
    expect(decodeJwt(rotated.accessToken).app).toBe('escola')
  })

  test('o vínculo de equipe é achado mesmo depois de dez vínculos mais antigos', async () => {
    const f = fixture()
    for (let i = 0; i < 10; i++) {
      const row = link(f.user.id, {
        institutionKind: 'clinica',
        role: 'profissional',
        startsAt: new Date(Date.now() - 86_400_000 + i),
      })
      f.links.rows.set(row.id, row)
    }
    const staff = link(f.user.id, { role: 'professor' })
    f.links.rows.set(staff.id, staff)
    const issued = await f.tokens.issueForUser(f.user, { app: 'escola' })
    expect(decodeJwt(issued.accessToken).app).toBe('escola')
  })

  test('a renovação do Escola sem o vínculo encerra a sessão sem gastar o token antes', async () => {
    const f = fixture()
    const users = new InMemoryUserRepository()
    users.seed(f.user)
    const refresh = new RefreshService(
      users,
      f.refresh,
      f.tokens,
      new InMemoryProfileRepository(),
      new ImpersonationSessionValidator(users),
      silentLogger,
    )
    const staff = link(f.user.id)
    f.links.rows.set(staff.id, staff)
    const issued = await f.tokens.issueForUser(f.user, { app: 'escola' })
    const renewed = await refresh.execute({ refreshToken: issued.refreshToken })
    expect(decodeJwt(renewed.accessToken).app).toBe('escola')

    // Leitura do vínculo fora do ar: erro, e o token continua valendo para a próxima tentativa.
    f.links.failReads = true
    await expect(refresh.execute({ refreshToken: renewed.refreshToken })).rejects.toThrow(
      'banco fora do ar',
    )
    f.links.failReads = false
    const again = await refresh.execute({ refreshToken: renewed.refreshToken })
    expect(decodeJwt(again.accessToken).app).toBe('escola')
    f.links.rows.set(staff.id, { ...staff, status: 'ended' })
    await expect(refresh.execute({ refreshToken: again.refreshToken })).rejects.toThrow()
    const [family] = [...f.refresh.families.values()]
    expect(family?.revokedAt).not.toBeNull()
  })

  test('Kids e perfil são do Kids e o suporte é do Família, seja qual for o app pedido', async () => {
    const f = fixture()
    f.links.rows.set('staff', link(f.user.id))
    const profile = await f.tokens.issueForUser(f.user, {
      app: 'escola',
      profile: { profileId: randomUUID(), claim: { accountId: f.user.id } },
    })
    expect(decodeJwt(profile.accessToken).app).toBe('kids')
    const actorId = randomUUID()
    const support = await f.tokens.issueForUser(f.user, {
      app: 'escola',
      impersonation: { actorId, act: { sub: actorId, mode: 'readonly' } },
    })
    expect(decodeJwt(support.accessToken).app).toBe('familia')
    for (const family of f.refresh.families.values()) expect(family.app).toBeNull()
  })

  test('o emissor recusa app incoerente com o contexto e o verificador ignora app inválido', async () => {
    const f = fixture()
    await expect(f.issuer.issueAccessToken(f.user, { app: 'kids' })).rejects.toThrow()
    await expect(
      f.issuer.issueAccessToken(f.user, {
        app: 'escola',
        profile: { profileId: randomUUID(), accountId: f.user.id },
      }),
    ).rejects.toThrow()
    const base = decodeJwt((await f.tokens.issueForUser(f.user)).accessToken)
    const signed = await new SignJWT({ ...base, app: 'outro' })
      .setProtectedHeader({ alg: 'HS256' })
      .sign(hs256Signing().signKey)
    const claims = await f.issuer.verifyAccessToken(signed)
    expect(claims?.sub).toBe(f.user.id)
    expect(claims?.app).toBeUndefined()
  })
})
