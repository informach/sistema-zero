import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { FAMILY_PARTICIPATION_TERMS_VERSION } from '@sistemazero/core/family-membership'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { decodeJwt } from 'jose'
import postgres from 'postgres'
import { FamilyMembershipService } from '../../src/application/family/family-membership.service'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { LoginService } from '../../src/application/login/login.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import type { UserRole } from '../../src/domain/user/user.role'
import { Email } from '../../src/domain/value-objects/email'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyMembershipRepository } from '../../src/infrastructure/persistence/drizzle/family-membership.repository'
import { DrizzleGuardianAuthorizationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleGuardianInvitationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import {
  familyAdultInvitations,
  familyMemberExits,
  familyMembers,
  profileGuardians,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSupportChildViewRepository } from '../../src/infrastructure/persistence/drizzle/support-child-view.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { FakeMessagingClient, fakeHasher } from '../fakes/in-memory'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'

/**
 * Prova SQL da pertença ADULTA à família (proposta Família, 1.5): convite nominal com validade,
 * aceite só na conta do e-mail convidado e com os Termos, nenhum dado infantil antes da guarda,
 * capacidade de dois adultos, saída registrada com a espera de 30 dias e o apelido como fonte
 * única. Banco descartável próprio e migrations oficiais.
 */
const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória nesta bateria SQL.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('A prova da pertença familiar exige PostgreSQL local descartável identificado.')
}

const databaseName = `family_membership_auth_${randomUUID().replaceAll('-', '')}`
const PASSWORD = 'senha-correta-do-adulto'
const DAY = 86_400_000
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let databaseCreated = false

function current() {
  if (!connection) throw new Error('Banco da prova não foi preparado.')
  return connection
}

async function rejectionOf(action: () => Promise<unknown>): Promise<{ code?: string }> {
  try {
    await action()
  } catch (error) {
    return error as { code?: string }
  }
  throw new Error('A operação deveria ter sido recusada.')
}

describe.skipIf(!configuredUrl)('pertença adulta à família no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const base = new URL(configuredUrl)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^family_membership_auth_[0-9a-f]{32}$/.test(databaseName))
      throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    databaseCreated = true
    base.pathname = `/${databaseName}`
    connection = createDbConnection(base.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
  }, 30_000)

  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (databaseCreated) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })

  function stack() {
    const db = current().db
    const people = new DrizzleUserRepository(db)
    const issuer = createJoseTokenIssuer({
      signing: hs256Signing(),
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 900,
      validateKidsSession: () => Promise.resolve(false),
    })
    const tokens = new AuthTokenService(issuer, new DrizzleRefreshTokenRepository(db), {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
    })
    const messaging = new FakeMessagingClient()
    return {
      issuer,
      messaging,
      login: new LoginService(people, fakeHasher, tokens, {}),
      guardians: new GuardianService(new DrizzleFamilyRepository(db, randomUUID), () => new Date()),
      invitations: new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(db, randomUUID),
        () => new Date(),
        randomUUID,
      ),
      membership: new FamilyMembershipService(
        new DrizzleFamilyMembershipRepository(db, randomUUID),
        messaging,
        { familiaUrl: 'https://familia.example.invalid', newId: randomUUID },
      ),
      authority: new DrizzleGuardianAuthorizationRepository(db),
    }
  }

  async function adult(firstName = 'Responsável', lastName = 'Teste', role: UserRole = 'customer') {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`familia-${randomUUID()}@example.invalid`),
      passwordHash: await fakeHasher.hash(PASSWORD),
      firstName,
      lastName,
      role,
      passwordSet: true,
    })
    await new DrizzleUserRepository(current().db).create(user)
    return { id: user.id, email: user.email }
  }

  /** Perfil legado do adulto, já com família, guarda principal e prova confirmada. */
  async function household(ownerId: string) {
    const at = new Date()
    const profileId = randomUUID()
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: ownerId,
      name: 'Criança Teste',
      admissionState: 'ready',
      birthDate: '2018-01-10',
      createdAt: at,
      updatedAt: at,
    })
    const family = await new DrizzleFamilyRepository(current().db, randomUUID).preserveLegacyOwner(
      ownerId,
      profileId,
      at,
    )
    if (!family) throw new Error('Família não preservada.')
    return { profileId, familyId: family.id }
  }

  /** Login REAL no produto adulto e o ator verificado da sessão regular. */
  async function session(s: ReturnType<typeof stack>, person: { id: string; email: string }) {
    const { tokens } = await s.login.execute({ email: person.email, password: PASSWORD })
    const claims = await s.issuer.verifyAccessToken(tokens.accessToken)
    if (!claims?.sid) throw new Error('Sessão regular sem SID.')
    return s.guardians.resolveParentSession(person.id, claims.sid)
  }

  async function staffSession(s: ReturnType<typeof stack>, person: { id: string; email: string }) {
    const { tokens } = await s.login.execute({ email: person.email, password: PASSWORD })
    const claims = await s.issuer.verifyAccessToken(tokens.accessToken)
    const exp = decodeJwt(tokens.accessToken).exp
    if (!claims?.sid || typeof exp !== 'number')
      throw new Error('Sessão administrativa sem prazo/SID.')
    return {
      userId: person.id,
      sessionId: claims.sid,
      sessionExpiresAt: new Date(exp * 1000).toISOString(),
    }
  }

  function tokenFrom(messaging: FakeMessagingClient) {
    const link = messaging.sent.at(-1)?.variables.link
    if (!link) throw new Error('Convite sem e-mail.')
    return new URL(link).hash.slice(1)
  }

  test('apelido: régua com os dados privados, versão, repetição e moderação', async () => {
    const s = stack()
    const person = await adult('Mariana', 'Souza')
    const me = await session(s, person)
    expect(await s.membership.readPublicIdentity(me.actor)).toEqual({
      nickname: null,
      welcomeAudience: null,
      nicknameModerated: false,
      version: 0,
    })
    const fullName = await rejectionOf(() =>
      s.membership.savePublicIdentity(me.actor, {
        nickname: 'Mariana Souza',
        expectedVersion: 0,
        requestId: randomUUID(),
      }),
    )
    expect(fullName.code).toBe('ADULT_NICKNAME_REFUSED')
    const requestId = randomUUID()
    const saved = await s.membership.savePublicIdentity(me.actor, {
      nickname: '  Mari  Criadora ',
      welcomeAudience: 'me_and_child_now',
      expectedVersion: 0,
      requestId,
    })
    expect(saved).toMatchObject({ nickname: 'Mari Criadora', version: 1 })
    // Repetir o mesmo pedido devolve o mesmo resultado; versão velha com outro pedido conflita.
    expect(
      await s.membership.savePublicIdentity(me.actor, {
        nickname: 'Mari Criadora',
        expectedVersion: 0,
        requestId,
      }),
    ).toMatchObject({ version: 1 })
    expect(
      (
        await rejectionOf(() =>
          s.membership.savePublicIdentity(me.actor, {
            welcomeAudience: 'just_me',
            expectedVersion: 0,
            requestId: randomUUID(),
          }),
        )
      ).code,
    ).toBe('ADULT_PUBLIC_IDENTITY_CONFLICT')
    expect(await s.membership.listPublicIdentities({ userIds: [person.id] })).toEqual({
      identities: [{ userId: person.id, nickname: 'Mari Criadora', moderated: false }],
    })

    const staff = await adult('Equipe', 'Moderação', 'admin')
    await s.membership.moderateNickname(await staffSession(s, staff), person.id, {
      note: 'Apelido fora das regras da comunidade.',
      requestId: randomUUID(),
    })
    expect(await s.membership.readPublicIdentity(me.actor)).toMatchObject({
      nickname: null,
      nicknameModerated: true,
      welcomeAudience: 'me_and_child_now',
    })
    // Sem apelido o Hub não publica, e o apelido moderado não volta nem nos posts antigos.
    expect(await s.membership.listPublicIdentities({ userIds: [person.id] })).toEqual({
      identities: [{ userId: person.id, nickname: null, moderated: true }],
    })
  })

  test('adiar a inclusão preserva a ordem das escolhas e pode ser desfeito', async () => {
    const s = stack()
    const me = await session(s, await adult('Luna', 'Rosa'))
    for (const [expectedVersion, welcomeAudience] of (
      ['child_later', 'me_and_child_now'] as const
    ).entries()) {
      const input = { welcomeAudience, welcomePurposes: ['criar', 'acompanhar'] as const }
      await s.membership.savePublicIdentity(me.actor, {
        ...input,
        expectedVersion,
        requestId: randomUUID(),
      })
      expect(await s.membership.readPublicIdentity(me.actor)).toMatchObject(input)
    }
  })

  test('Mesa da família, lote 6: marcações das boas-vindas em ordem, sem apagar com a resposta antiga', async () => {
    const s = stack()
    const person = await adult('Joana', 'Prado')
    const me = await session(s, person)
    const first = await s.membership.savePublicIdentity(me.actor, {
      welcomePurposes: ['criar', 'acompanhar'],
      expectedVersion: 0,
      requestId: randomUUID(),
    })
    expect(first).toEqual({
      nickname: null,
      welcomeAudience: 'me_and_child_now',
      welcomePurposes: ['criar', 'acompanhar'],
      nicknameModerated: false,
      version: 1,
    })
    // Só a resposta (o Família de antes): muda a resposta e as marcações ficam.
    const legacy = await s.membership.savePublicIdentity(me.actor, {
      welcomeAudience: 'just_me',
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(legacy).toMatchObject({
      welcomeAudience: 'just_me',
      welcomePurposes: ['criar', 'acompanhar'],
      version: 2,
    })
    const again = await s.membership.savePublicIdentity(me.actor, {
      nickname: 'Jo Criadora',
      welcomePurposes: ['aprender'],
      expectedVersion: 2,
      requestId: randomUUID(),
    })
    expect(again).toMatchObject({
      nickname: 'Jo Criadora',
      welcomeAudience: 'just_me',
      welcomePurposes: ['aprender'],
    })
    expect(await s.membership.readPublicIdentity(me.actor)).toEqual(again)
    // Quem nunca mandou marcações não recebe o campo (o Família de antes confere estrito).
    const other = await adult('Sem', 'Marcacoes')
    const otherSession = await session(s, other)
    await s.membership.savePublicIdentity(otherSession.actor, {
      welcomeAudience: 'me_and_child_now',
      expectedVersion: 0,
      requestId: randomUUID(),
    })
    expect(await s.membership.readPublicIdentity(otherSession.actor)).not.toHaveProperty(
      'welcomePurposes',
    )
    // O banco recusa marcação desconhecida e lista vazia.
    for (const value of ["array['jogar']::text[]", 'array[]::text[]'])
      await expect(
        (async () =>
          current().db.execute(
            sql.raw(
              `update auth.adult_public_identities set welcome_purposes = ${value} where user_id = '${person.id}'`,
            ),
          ))(),
      ).rejects.toThrow()
  })

  test('Mesa da família, lote 6: as últimas 5 entradas da equipe na área da criança, só com a guarda', async () => {
    const s = stack()
    const principal = await adult('Paula', 'Visitas')
    const home = await household(principal.id)
    const me = await session(s, principal)
    // A outra sessão pode nascer no segundo seguinte. O repositório deve usar
    // o relógio corrente, como a emissão de ambas as sessões.
    const repo = new DrizzleSupportChildViewRepository(current().db, {
      current: async () => ({ state: 'allowed' }) as never,
    })
    const staff = randomUUID()
    const base = Date.now() - 10 * 3_600_000
    for (let i = 0; i < 6; i += 1)
      await repo.record({
        id: randomUUID(),
        profileId: home.profileId,
        accountUserId: principal.id,
        staffUserId: staff,
        staffName: i === 5 ? null : `Pessoa ${i}`,
        enteredAt: new Date(base + i * 3_600_000),
        expiresAt: new Date(base + i * 3_600_000 + 30 * 60_000),
      })
    const views = await repo.recentForParent(me.actor, home.profileId, 5)
    expect(views.profileId).toBe(home.profileId)
    expect(views.views.map((view) => view.staffName)).toEqual([
      null,
      'Pessoa 4',
      'Pessoa 3',
      'Pessoa 2',
      'Pessoa 1',
    ])
    expect(views.views[0]).toEqual({
      at: new Date(base + 5 * 3_600_000).toISOString(),
      until: new Date(base + 5 * 3_600_000 + 30 * 60_000).toISOString(),
      staffName: null,
    })
    expect(JSON.stringify(views)).not.toContain(staff)
    // Outra conta, sem guarda da criança: não vê nada.
    const stranger = await adult('Outra', 'Conta')
    const strangerSession = await session(s, stranger)
    expect(
      (await rejectionOf(() => repo.recentForParent(strangerSession.actor, home.profileId, 5)))
        .code,
    ).toBe('PROFILE_NOT_FOUND')
    // Fim depois do começo, no banco também.
    await expect(
      repo.record({
        id: randomUUID(),
        profileId: home.profileId,
        accountUserId: principal.id,
        staffUserId: staff,
        staffName: 'Ana',
        enteredAt: new Date(),
        expiresAt: new Date(Date.now() - 1000),
      }),
    ).rejects.toThrow()
  })

  test('convite nominal: só a conta convidada vê, aceita com os Termos e não ganha guarda', async () => {
    const s = stack()
    const principal = await adult('Paula', 'Lima')
    const home = await household(principal.id)
    const invited = await adult('Rafael', 'Costa')
    const stranger = await adult('Outra', 'Pessoa')
    const principalSession = await session(s, principal)
    await s.membership.savePublicIdentity(principalSession.actor, {
      nickname: 'Paula Mãe',
      expectedVersion: 0,
      requestId: randomUUID(),
    })

    const invitation = await s.membership.issueInvitation(
      principalSession.actor,
      home.familyId,
      { recipientEmail: invited.email.toUpperCase(), requestId: randomUUID() },
      principalSession.recentAuthentication,
    )
    expect(invitation.version).toBe(1)
    const email = s.messaging.sent.at(-1)
    expect(email).toMatchObject({
      templateKey: 'family-adult-invitation',
      recipient: { email: invited.email },
      variables: { quem_convida: 'Paula Mãe' },
    })
    const token = tokenFrom(s.messaging)
    expect(new URL(email?.variables.link ?? '').search).toBe('')

    // A visão do principal mostra só a dica do e-mail.
    const pending = await s.membership.readMembership(principalSession.actor, home.familyId)
    expect(pending.invitation?.recipientEmailHint).toMatch(/^fa\*\*\*@example\.invalid$/)
    expect(pending.canInvite).toBe(false)

    const strangerSession = await session(s, stranger)
    expect(
      (await rejectionOf(() => s.membership.previewInvitation(strangerSession.actor, token))).code,
    ).toBe('FAMILY_INVITATION_UNAVAILABLE')
    expect(
      (
        await rejectionOf(() =>
          s.membership.acceptInvitation(
            strangerSession.actor,
            {
              token,
              requestId: randomUUID(),
              termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
              acceptTerms: true,
            },
            true,
          ),
        )
      ).code,
    ).toBe('FAMILY_INVITATION_UNAVAILABLE')

    const invitedSession = await session(s, invited)
    expect(await s.membership.previewInvitation(invitedSession.actor, token)).toMatchObject({
      familyId: home.familyId,
      inviterNickname: 'Paula Mãe',
      needsNickname: true,
    })
    // Sem os Termos, nada acontece.
    await rejectionOf(() =>
      s.membership.acceptInvitation(
        invitedSession.actor,
        { token, requestId: randomUUID(), termsVersion: 'outra', acceptTerms: true },
        true,
      ),
    )
    const accepted = await s.membership.acceptInvitation(
      invitedSession.actor,
      {
        token,
        requestId: randomUUID(),
        termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
        acceptTerms: true,
      },
      invitedSession.recentAuthentication,
    )
    expect(accepted).toEqual({
      familyId: home.familyId,
      guardianshipPending: true,
      needsNickname: true,
    })

    // Aceitar a família não dá guarda: nenhuma criança listada, nenhuma permissão.
    expect((await s.guardians.listGuardedProfiles(invitedSession.actor)).profiles).toEqual([])
    const read = await s.authority.authorize(
      {
        actor: { userId: invited.id, sessionId: invitedSession.actor.sessionId },
        profileId: home.profileId,
        permission: 'read_progress',
      },
      new Date(),
    )
    expect(read.allowed).toBe(false)

    const view = await s.membership.readMembership(invitedSession.actor, home.familyId)
    expect(view.viewerRole).toBe('adult')
    expect(view.adults.map((a) => [a.role, a.nickname, a.isViewer])).toEqual([
      ['principal', 'Paula Mãe', false],
      ['adult', null, true],
    ])
    // Só o principal vê o convite; o segundo adulto não convida.
    expect(view.invitation).toBeNull()
    expect(view.canInvite).toBe(false)

    // Capacidade: a família já tem os dois adultos.
    const third = await adult('Terceira', 'Pessoa')
    const full = await rejectionOf(() =>
      s.membership.issueInvitation(
        principalSession.actor,
        home.familyId,
        { recipientEmail: third.email, requestId: randomUUID() },
        true,
      ),
    )
    expect(full).toMatchObject({ code: 'FAMILY_INVITATION_REFUSED', reason: 'capacity' })
    // O link usado de novo pela mesma pessoa não duplica a conta nem a pertença.
    expect(
      await s.membership.acceptInvitation(
        invitedSession.actor,
        {
          token,
          requestId: randomUUID(),
          termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
          acceptTerms: true,
        },
        true,
      ),
    ).toMatchObject({ familyId: home.familyId })
    const memberships = await current()
      .db.select()
      .from(familyMembers)
      .where(eq(familyMembers.familyId, home.familyId))
    expect(memberships).toHaveLength(2)
    const [row] = await current()
      .db.select()
      .from(familyAdultInvitations)
      .where(eq(familyAdultInvitations.id, invitation.invitationId))
    expect(row).toMatchObject({
      state: 'accepted',
      acceptedBy: invited.id,
      termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
    })
  })

  test('saída: registra quem saiu e as guardas que terminaram, com espera de 30 dias', async () => {
    const s = stack()
    const principal = await adult('Ana', 'Prado')
    const home = await household(principal.id)
    const partner = await adult('Bruno', 'Prado')
    const principalSession = await session(s, principal)
    await s.membership.issueInvitation(
      principalSession.actor,
      home.familyId,
      { recipientEmail: partner.email, requestId: randomUUID() },
      true,
    )
    const partnerSession = await session(s, partner)
    await s.membership.acceptInvitation(
      partnerSession.actor,
      {
        token: tokenFrom(s.messaging),
        requestId: randomUUID(),
        termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
        acceptTerms: true,
      },
      true,
    )
    // A guarda é confirmada por criança, pelo convite de responsável que já existia.
    const childInvite = await s.invitations.issue(
      principalSession.actor,
      {
        profileId: home.profileId,
        recipientEmail: partner.email,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!childInvite.delivery) throw new Error('Convite sem segredo.')
    await s.invitations.accept(partnerSession.actor, childInvite.delivery.token, randomUUID(), true)
    expect((await s.guardians.listGuardedProfiles(partnerSession.actor)).profiles).toHaveLength(1)

    // O principal não sai por aqui.
    expect(
      (
        await rejectionOf(() =>
          s.membership.leave(
            principalSession.actor,
            home.familyId,
            { requestId: randomUUID() },
            true,
          ),
        )
      ).code,
    ).toBe('FAMILY_PRINCIPAL_EXIT')
    // Sair exige login recente.
    expect(
      (
        await rejectionOf(() =>
          s.membership.leave(
            partnerSession.actor,
            home.familyId,
            { requestId: randomUUID() },
            false,
          ),
        )
      ).code,
    ).toBe('PARENT_REAUTH_REQUIRED')

    const requestId = randomUUID()
    const exit = await s.membership.leave(partnerSession.actor, home.familyId, { requestId }, true)
    expect(exit.endedGuardianships).toEqual([home.profileId])
    // Repetir o pedido devolve a mesma saída.
    expect(
      await s.membership.leave(partnerSession.actor, home.familyId, { requestId }, true),
    ).toEqual(exit)
    const [guardian] = await current()
      .db.select()
      .from(profileGuardians)
      .where(eq(profileGuardians.userId, partner.id))
    expect(guardian?.state).toBe('revoked')
    expect((await s.guardians.listGuardedProfiles(partnerSession.actor)).profiles).toEqual([])
    // Quem sai conserva a conta: a sessão continua válida, só sem a família.
    expect(
      (await rejectionOf(() => s.membership.readMembership(partnerSession.actor, home.familyId)))
        .code,
    ).toBe('FAMILY_MEMBERSHIP_NOT_FOUND')

    const view = await s.membership.readMembership(principalSession.actor, home.familyId)
    expect(view.adults).toHaveLength(1)
    expect(view.canInvite).toBe(false)
    expect(Date.parse(view.nextInvitationFrom ?? '')).toBeGreaterThan(Date.now() + 29 * DAY)
    const replacement = await adult('Carla', 'Nova')
    const waiting = await rejectionOf(() =>
      s.membership.issueInvitation(
        principalSession.actor,
        home.familyId,
        { recipientEmail: replacement.email, requestId: randomUUID() },
        true,
      ),
    )
    expect(waiting).toMatchObject({ code: 'FAMILY_INVITATION_REFUSED', reason: 'cooldown' })

    // Caso analisado pela equipe (ex.: segurança): sem espera artificial.
    const staff = await adult('Equipe', 'Atendimento', 'admin')
    await s.membership.reviewExit(await staffSession(s, staff), home.familyId, exit.exitId, {
      reason: 'security',
      note: 'Situação de segurança relatada e conferida.',
      requestId: randomUUID(),
    })
    expect(
      (await s.membership.readMembership(principalSession.actor, home.familyId)).canInvite,
    ).toBe(true)
    await s.membership.issueInvitation(
      principalSession.actor,
      home.familyId,
      { recipientEmail: replacement.email, requestId: randomUUID() },
      true,
    )
  })

  test('espera comum termina em 30 dias; convite vencido não vale e libera um novo', async () => {
    const s = stack()
    const principal = await adult('Dora', 'Alves')
    const home = await household(principal.id)
    const principalSession = await session(s, principal)
    const partner = await adult('Edu', 'Alves')
    const first = await s.membership.issueInvitation(
      principalSession.actor,
      home.familyId,
      { recipientEmail: partner.email, requestId: randomUUID() },
      true,
    )
    const staleToken = tokenFrom(s.messaging)
    // Venceu (o banco exige prazo depois da criação: recua a criação junto).
    await current()
      .db.update(familyAdultInvitations)
      .set({ createdAt: new Date(Date.now() - 9 * DAY), expiresAt: new Date(Date.now() - DAY) })
      .where(eq(familyAdultInvitations.id, first.invitationId))
    const partnerSession = await session(s, partner)
    expect(
      (await rejectionOf(() => s.membership.previewInvitation(partnerSession.actor, staleToken)))
        .code,
    ).toBe('FAMILY_INVITATION_UNAVAILABLE')
    // O vencido não segura a vaga: um novo convite sai e o antigo vira "expired".
    await s.membership.issueInvitation(
      principalSession.actor,
      home.familyId,
      { recipientEmail: partner.email, requestId: randomUUID() },
      true,
    )
    const [stale] = await current()
      .db.select({ state: familyAdultInvitations.state })
      .from(familyAdultInvitations)
      .where(eq(familyAdultInvitations.id, first.invitationId))
    expect(stale?.state).toBe('expired')
    await s.membership.acceptInvitation(
      partnerSession.actor,
      {
        token: tokenFrom(s.messaging),
        requestId: randomUUID(),
        termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
        acceptTerms: true,
      },
      true,
    )
    // O principal tira o segundo adulto; a espera conta 30 dias a partir da saída.
    const exit = await s.membership.removeAdult(
      principalSession.actor,
      home.familyId,
      partner.id,
      { requestId: randomUUID() },
      true,
    )
    const [recorded] = await current()
      .db.select()
      .from(familyMemberExits)
      .where(eq(familyMemberExits.id, exit.exitId))
    expect(recorded).toMatchObject({
      kind: 'removed',
      recordedBy: principal.id,
      userId: partner.id,
    })
    await current()
      .db.update(familyMemberExits)
      .set({ exitedAt: new Date(Date.now() - 31 * DAY) })
      .where(eq(familyMemberExits.id, exit.exitId))
    expect(
      (await s.membership.readMembership(principalSession.actor, home.familyId)).canInvite,
    ).toBe(true)
    // De volta à família: a pertença antiga encerrada volta como nova.
    await s.membership.issueInvitation(
      principalSession.actor,
      home.familyId,
      { recipientEmail: partner.email, requestId: randomUUID() },
      true,
    )
    await s.membership.acceptInvitation(
      partnerSession.actor,
      {
        token: tokenFrom(s.messaging),
        requestId: randomUUID(),
        termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
        acceptTerms: true,
      },
      true,
    )
    expect(
      (await s.membership.readMembership(principalSession.actor, home.familyId)).adults,
    ).toHaveLength(2)
  })
})
