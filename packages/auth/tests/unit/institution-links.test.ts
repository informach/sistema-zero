import { describe, expect, test } from 'bun:test'
import { ValidationError } from '@sistemazero/core/errors'
import type {
  InstitutionIdentityCommand,
  InstitutionLinkClaim,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { decodeJwt, SignJWT } from 'jose'
import { CreateImpersonationTokenService } from '../../src/application/impersonation/create-impersonation-token.service'
import {
  InstitutionLinksService,
  toInstitutionLinkView,
} from '../../src/application/institution-links/institution-links.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { UserNotFoundError } from '../../src/domain/user/user.errors'
import { Email } from '../../src/domain/value-objects/email'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { institutionLinksRoutes } from '../../src/interfaces/http/routes/institution-links.routes'
import {
  InMemoryImpersonationTokenRepository,
  InMemoryProfileRepository,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  silentLogger,
} from '../fakes/in-memory'
import { InMemoryInstitutionLinkRepository } from '../fakes/institution-links'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER, testTokenIssuer } from '../helpers'

const ESCOLA = '11111111-1111-4111-8111-111111111111'
const CLINICA = '22222222-2222-4222-8222-222222222222'
const INTERNAL_TOKEN = 'token-interno-de-teste'

function makeUser(role: 'customer' | 'staff' | 'admin' | 'superadmin' = 'customer') {
  const user = UserAggregate.register({
    id: crypto.randomUUID(),
    email: Email.create(`pessoa-${crypto.randomUUID().slice(0, 8)}@example.com`),
    passwordHash: 'hashed:x',
    firstName: 'Ana',
    lastName: 'Souza',
    role,
  })
  user.pullEvents()
  return user
}

function makeProfile(accountUserId: string, id: string = crypto.randomUUID()) {
  return ProfileAggregate.create({
    id,
    accountUserId,
    name: 'Bia Souza',
    publicNickname: 'Bia',
    birthDate: '2016-03-10',
  })
}

function setup(now = new Date('2026-11-28T12:00:00Z')) {
  const users = new InMemoryUserRepository()
  const profiles = new InMemoryProfileRepository(users)
  const links = new InMemoryInstitutionLinkRepository()
  let clock = now
  const service = new InstitutionLinksService(links, users, profiles, () => clock, silentLogger)
  return {
    users,
    profiles,
    links,
    service: Object.assign(service, {
      // Semente da projeção para as provas de JWT; não é endpoint nem método de produção.
      async save(
        input: Omit<
          import('../fakes/institution-link-projection').SaveInstitutionLinkInput,
          'id' | 'now'
        >,
      ) {
        const result = await links.save({ ...input, id: crypto.randomUUID(), now: clock })
        return { link: toInstitutionLinkView(result.link), created: result.created }
      },
      async end(id: string) {
        const row = await links.end(id, clock)
        if (!row) throw new Error('semente ausente')
        return toInstitutionLinkView(row)
      },
    }),
    setClock: (next: Date) => {
      clock = next
    },
  }
}

function capturingLogger() {
  const errors: { event: string; data?: Record<string, unknown> }[] = []
  const infos: { event: string; data?: Record<string, unknown> }[] = []
  const logger: Logger = {
    debug() {},
    info(event: string, data?: Record<string, unknown>) {
      infos.push({ event, data })
    },
    warn() {},
    error(event: string, data?: Record<string, unknown>) {
      errors.push({ event, data })
    },
  } as Logger
  return { logger, errors, infos }
}

describe('origem institucional versionada', () => {
  test('preparo não autoriza, ativação autoriza e tombstone impede replay', async () => {
    const { users, service } = setup()
    const teacher = makeUser()
    users.seed(teacher)
    const command: InstitutionIdentityCommand = {
      sourceRef: `invitation:${crypto.randomUUID()}:${teacher.id}`,
      version: 1,
      state: 'prepared',
      scope: {
        subjectId: teacher.id,
        subjectKind: 'account',
        institutionId: ESCOLA,
        institutionKind: 'escola',
        role: 'professor',
        grade: null,
      },
    }
    expect((await service.applySource(command)).active).toBe(false)
    expect((await service.check({ subjectId: teacher.id, institutionId: ESCOLA })).active).toBe(
      false,
    )
    expect((await service.applySource({ ...command, version: 2, state: 'active' })).active).toBe(
      true,
    )
    await service.applySource({ ...command, version: 3, state: 'ended' })
    expect((await service.applySource({ ...command, version: 2, state: 'active' })).state).toBe(
      'ended',
    )
    expect((await service.check({ subjectId: teacher.id, institutionId: ESCOLA })).active).toBe(
      false,
    )
  })
  test('rejeita sujeito/papel incompatíveis, contexto divergente e conta ausente', async () => {
    const { service, users } = setup()
    const teacher = makeUser()
    users.seed(teacher)
    const command: InstitutionIdentityCommand = {
      sourceRef: `invitation:${crypto.randomUUID()}:${teacher.id}`,
      version: 1,
      state: 'prepared',
      scope: {
        subjectId: teacher.id,
        subjectKind: 'account',
        institutionId: ESCOLA,
        institutionKind: 'escola',
        role: 'professor',
        grade: null,
      },
    }
    await expect(
      service.applySource({ ...command, scope: { ...command.scope, role: 'aluno' } }),
    ).rejects.toBeInstanceOf(ValidationError)
    await service.applySource(command)
    await expect(
      service.applySource({
        ...command,
        version: 2,
        scope: { ...command.scope, institutionId: CLINICA },
      }),
    ).rejects.toBeInstanceOf(ValidationError)
    const absent = crypto.randomUUID()
    await expect(
      service.applySource({
        ...command,
        sourceRef: `invitation:${crypto.randomUUID()}:${absent}`,
        scope: { ...command.scope, subjectId: absent },
      }),
    ).rejects.toBeInstanceOf(UserNotFoundError)
  })
})

describe('claim inst no token', () => {
  function tokens(
    links: InMemoryInstitutionLinkRepository,
    logger: Logger = silentLogger,
  ): AuthTokenService {
    return new AuthTokenService(testTokenIssuer(), new InMemoryRefreshTokenRepository(), {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
      institutionLinks: links,
      logger,
    })
  }

  test('quem tem vínculo recebe a claim; quem não tem, não; encerrar some na emissão seguinte', async () => {
    const { users, links, service } = setup(new Date(Date.now() - 60_000))
    const teacher = makeUser()
    const other = makeUser()
    users.seed(teacher)
    users.seed(other)
    const { link } = await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
    })
    const issuer = tokens(links)

    const issued = await issuer.issueForUser(teacher)
    expect(decodeJwt(issued.accessToken).inst).toEqual([{ i: ESCOLA, k: 'escola', r: 'professor' }])
    expect(decodeJwt((await issuer.issueForUser(other)).accessToken).inst).toBeUndefined()

    await service.end(link.id)
    const renewed = await issuer.issueAccessForUser(teacher)
    expect(decodeJwt(renewed.accessToken).inst).toBeUndefined()
  })

  test('na sessão de perfil vale o PERFIL (o aluno), nunca a conta, nem com o id legado igual', async () => {
    const { users, profiles, links, service } = setup(new Date(Date.now() - 60_000))
    const parent = makeUser()
    users.seed(parent)
    // Perfil-padrão legado: o mesmo id da conta. A conta trabalha na escola; o perfil estuda lá.
    const legacy = makeProfile(parent.id, parent.id)
    profiles.seedReady(legacy)
    await service.save({
      subjectId: parent.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'gestao',
    })
    await service.save({
      subjectId: parent.id,
      subjectKind: 'profile',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'aluno',
      grade: 'ef3',
    })
    const issuer = tokens(links)

    const account = await issuer.issueAccessForUser(parent)
    expect(decodeJwt(account.accessToken).inst).toEqual([{ i: ESCOLA, k: 'escola', r: 'gestao' }])

    const student = await issuer.issueAccessForUser(parent, {
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
      profile: { profileId: parent.id, claim: { accountId: parent.id, nickname: 'Bia' } },
    })
    const claims = decodeJwt(student.accessToken)
    // O token mínimo do aluno continua sem e-mail e nome, e leva o vínculo da criança.
    expect(claims.email).toBeUndefined()
    expect(claims.inst).toEqual([{ i: ESCOLA, k: 'escola', r: 'aluno', g: 'ef3' }])
  })

  test('pendente e com início no futuro ficam fora; no máximo 10', async () => {
    const { users, links, service, setClock } = setup(new Date(Date.now() - 60_000))
    const teacher = makeUser()
    users.seed(teacher)
    for (let n = 0; n < 12; n++) {
      await service.save({
        subjectId: teacher.id,
        subjectKind: 'account',
        institutionId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
        institutionKind: 'parceira',
        role: 'profissional',
      })
    }
    await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: CLINICA,
      institutionKind: 'clinica',
      role: 'coordenacao',
      status: 'pending',
    })
    setClock(new Date(Date.now() - 120_000))
    await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'gestao',
      startsAt: new Date(Date.now() + 3_600_000),
    })

    const inst = decodeJwt((await tokens(links).issueAccessForUser(teacher)).accessToken)
      .inst as InstitutionLinkClaim[]
    expect(inst).toHaveLength(10)
    expect(inst.every((c) => c.k === 'parceira')).toBe(true)
  })

  test('falha ao ler os vínculos não derruba o login: sai sem a claim e registra o erro', async () => {
    const links = new InMemoryInstitutionLinkRepository()
    links.failReads = true
    const { logger, errors } = capturingLogger()
    const user = makeUser()
    const issued = await tokens(links, logger).issueForUser(user)
    expect(issued.accessToken).toBeTruthy()
    expect(decodeJwt(issued.accessToken).inst).toBeUndefined()
    expect(errors.map((e) => e.event)).toEqual(['auth.institution_links.read_failed'])
    expect(errors[0]?.data).toMatchObject({ subjectId: user.id, subjectKind: 'account' })
  })

  test('sessão de suporte NÃO leva os vínculos do alvo (nem os do ator), em nenhum modo', async () => {
    const { users, links, service } = setup(new Date(Date.now() - 60_000))
    const target = makeUser()
    const admin = makeUser('admin')
    users.seed(target)
    users.seed(admin)
    await service.save({
      subjectId: target.id,
      subjectKind: 'account',
      institutionId: CLINICA,
      institutionKind: 'clinica',
      role: 'profissional',
    })
    await service.save({
      subjectId: admin.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'gestao',
    })
    for (const mode of ['readonly', 'write'] as const) {
      const issued = await tokens(links).issueForUser(target, {
        impersonation: { actorId: admin.id, act: { sub: admin.id, mode } },
      })
      const claims = decodeJwt(issued.accessToken)
      expect(claims.sub).toBe(target.id)
      expect(claims.inst).toBeUndefined()
    }
    // Fora do suporte, o alvo continua recebendo os dele.
    const own = decodeJwt((await tokens(links).issueForUser(target)).accessToken)
    expect(own.inst).toEqual([{ i: CLINICA, k: 'clinica', r: 'profissional' }])
  })

  test('toClaims devolve a claim (a verificação do Auth enxerga o vínculo) e descarta o malformado', async () => {
    const issuer = testTokenIssuer()
    const user = makeUser()
    const { token } = await issuer.issueAccessToken(user, {
      institutions: [{ i: ESCOLA, k: 'escola', r: 'professor' }],
    })
    expect((await issuer.verifyAccessToken(token))?.inst).toEqual([
      { i: ESCOLA, k: 'escola', r: 'professor' },
    ])
    const plain = await issuer.issueAccessToken(user)
    const verified = await issuer.verifyAccessToken(plain.token)
    expect(verified?.sub).toBe(user.id)
    expect(verified?.inst).toBeUndefined()

    // Claim fora do formato: a entrada some e o token continua valendo.
    const now = Math.floor(Date.now() / 1000)
    const forged = await new SignJWT({
      typ: 'access',
      email: 'a@example.com',
      firstName: 'A',
      lastName: 'B',
      role: 'customer',
      status: 'active',
      inst: [
        { i: 'x', k: 'escola', r: 'aluno' },
        { i: CLINICA, k: 'clinica', r: 'coordenacao' },
      ],
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuer(TEST_ISSUER)
      .setAudience(TEST_AUDIENCE)
      .setIssuedAt(now)
      .setExpirationTime(now + 60)
      .sign(hs256Signing().signKey)
    const tolerant = await issuer.verifyAccessToken(forged)
    expect(tolerant?.sub).toBe(user.id)
    expect(tolerant?.inst).toEqual([{ i: CLINICA, k: 'clinica', r: 'coordenacao' }])
  })
})

describe('rotas internas /auth/internal/institution-links', () => {
  function app() {
    const ctx = setup(new Date(Date.now() - 60_000))
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const { status, body } = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = status
        return body
      })
      .use(institutionLinksRoutes({ service: ctx.service, internalToken: INTERNAL_TOKEN }))
    return { ...ctx, server }
  }
  const json = (method: string, path: string, body?: unknown, token = INTERNAL_TOKEN) =>
    new Request(`http://localhost${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { 'x-internal-token': token } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })

  test('sem o token interno → 401', async () => {
    const { server } = app()
    const res = await server.handle(
      json(
        'GET',
        `/auth/internal/institution-links/check?subjectId=${ESCOLA}&institutionId=${ESCOLA}`,
        undefined,
        '',
      ),
    )
    expect(res.status).toBe(401)
  })

  test('somente a mutação versionada existe; preparo é privado e não autoriza', async () => {
    const { server, users } = app()
    const teacher = makeUser()
    users.seed(teacher)
    const command: InstitutionIdentityCommand = {
      sourceRef: `invitation:${crypto.randomUUID()}:${teacher.id}`,
      version: 1,
      state: 'prepared',
      scope: {
        subjectId: teacher.id,
        subjectKind: 'account',
        institutionId: ESCOLA,
        institutionKind: 'escola',
        role: 'professor',
        grade: null,
      },
    }
    const prepared = await server.handle(
      json('POST', '/auth/internal/institution-link-sources/apply', command),
    )
    expect(prepared.status).toBe(200)
    expect(prepared.headers.get('cache-control')).toBe('private, no-store')
    expect(((await prepared.json()) as { active: boolean }).active).toBe(false)
    expect((await server.handle(json('POST', '/auth/internal/institution-links', {}))).status).toBe(
      404,
    )
    expect(
      (
        await server.handle(
          json('POST', `/auth/internal/institution-links/${crypto.randomUUID()}/end`, {}),
        )
      ).status,
    ).toBe(404)
    const bad = await server.handle(
      json('POST', '/auth/internal/institution-link-sources/apply', { ...command, version: 0 }),
    )
    expect(bad.status).toBe(400)
  })
})

describe('"entrar como" com motivo', () => {
  function impersonation() {
    const users = new InMemoryUserRepository()
    const target = makeUser()
    users.seed(target)
    const { logger, infos } = capturingLogger()
    const service = new CreateImpersonationTokenService(
      users,
      new InMemoryImpersonationTokenRepository(),
      { ttlSeconds: 60 },
      logger,
    )
    return { service, target, infos }
  }

  test('o motivo não vai ao log (pode citar a família): só o tamanho do texto aparado', async () => {
    const { service, target, infos } = impersonation()
    await service.execute({
      actorId: crypto.randomUUID(),
      actorRole: 'admin',
      targetUserId: target.id,
      reason: '  Ajudar a família   com o acesso da criança  ',
    })
    const logged = infos.find((i) => i.event === 'auth.impersonation.requested')?.data
    expect(logged).toMatchObject({
      targetUserId: target.id,
      reasonLength: 'Ajudar a família com o acesso da criança'.length,
    })
    expect(JSON.stringify(logged)).not.toContain('família')
  })

  test('sem motivo segue igual (opcional por enquanto)', async () => {
    const { service, target, infos } = impersonation()
    const issued = await service.execute({
      actorId: crypto.randomUUID(),
      actorRole: 'admin',
      targetUserId: target.id,
    })
    expect(issued.token).toBeTruthy()
    const logged = infos.find((i) => i.event === 'auth.impersonation.requested')?.data
    expect(logged && 'reasonLength' in logged).toBe(false)
    // Em branco vale como não enviado (o formulário do Admin manda o campo vazio).
    for (const reason of ['', '     ']) {
      const blank = await service.execute({
        actorId: crypto.randomUUID(),
        actorRole: 'admin',
        targetUserId: target.id,
        reason,
      })
      expect(blank.token).toBeTruthy()
    }
  })

  test('motivo fora de 10 a 500 caracteres → 400, sem emitir o bilhete', async () => {
    const { service, target, infos } = impersonation()
    for (const reason of ['curto', '  curto  ', 'x'.repeat(501)]) {
      await expect(
        service.execute({
          actorId: crypto.randomUUID(),
          actorRole: 'admin',
          targetUserId: target.id,
          reason,
        }),
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(infos).toEqual([])
  })
})
