import { describe, expect, test } from 'bun:test'
import { ValidationError } from '@sistemazero/core/errors'
import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { decodeJwt, SignJWT } from 'jose'
import { CreateImpersonationTokenService } from '../../src/application/impersonation/create-impersonation-token.service'
import { InstitutionLinksService } from '../../src/application/institution-links/institution-links.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { InstitutionLinkNotFoundError } from '../../src/domain/institution-links/institution-link'
import { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'
import { ProfileNotFoundError } from '../../src/domain/profile/profile.errors'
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
  let seq = 0
  const service = new InstitutionLinksService(
    links,
    users,
    profiles,
    () => clock,
    () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
    silentLogger,
  )
  return {
    users,
    profiles,
    links,
    service,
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

describe('InstitutionLinksService: gravar', () => {
  test('cria o vínculo da equipe e, no segundo pedido, atualiza o mesmo (sem duplicar)', async () => {
    const { users, links, service } = setup()
    const teacher = makeUser()
    users.seed(teacher)

    const first = await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
    })
    expect(first.created).toBe(true)
    expect(first.link).toMatchObject({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      role: 'professor',
      grade: null,
      status: 'active',
      endsAt: null,
    })

    const again = await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA.toUpperCase(),
      institutionKind: 'escola',
      role: 'professor',
      endsAt: new Date('2027-12-31T00:00:00Z'),
    })
    expect(again.created).toBe(false)
    expect(again.link.id).toBe(first.link.id)
    expect(again.link.endsAt).toBe('2027-12-31T00:00:00.000Z')
    expect(links.rows.size).toBe(1)
  })

  test('o aluno é um perfil, com ano escolar opcional; pendente antes do bilhete', async () => {
    const { users, profiles, service } = setup()
    const parent = makeUser()
    users.seed(parent)
    const child = makeProfile(parent.id)
    profiles.seedReady(child)

    const { link } = await service.save({
      subjectId: child.id,
      subjectKind: 'profile',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'aluno',
      grade: 'ef6',
      status: 'pending',
    })
    expect(link).toMatchObject({ subjectKind: 'profile', role: 'aluno', grade: 'ef6' })
    expect(link.status).toBe('pending')
  })

  test('recusa o sujeito do tipo errado, o papel fora do tipo e o ano fora do aluno', async () => {
    const { users, profiles, service } = setup()
    const parent = makeUser()
    users.seed(parent)
    const child = makeProfile(parent.id)
    profiles.seedReady(child)
    const base = { institutionId: ESCOLA, institutionKind: 'escola' as const }

    // Aluno exige perfil; equipe exige conta.
    await expect(
      service.save({ ...base, subjectId: parent.id, subjectKind: 'account', role: 'aluno' }),
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      service.save({ ...base, subjectId: child.id, subjectKind: 'profile', role: 'professor' }),
    ).rejects.toBeInstanceOf(ValidationError)
    // Professor não existe na clínica (o core decide os papéis por tipo).
    await expect(
      service.save({
        subjectId: parent.id,
        subjectKind: 'account',
        institutionId: CLINICA,
        institutionKind: 'clinica',
        role: 'professor',
      }),
    ).rejects.toBeInstanceOf(ValidationError)
    // Ano escolar só no aluno.
    await expect(
      service.save({
        ...base,
        subjectId: parent.id,
        subjectKind: 'account',
        role: 'gestao',
        grade: 'ef6',
      }),
    ).rejects.toBeInstanceOf(ValidationError)
    // Fim no passado não é gravar: é encerrar.
    await expect(
      service.save({
        ...base,
        subjectId: parent.id,
        subjectKind: 'account',
        role: 'gestao',
        endsAt: new Date('2026-01-01T00:00:00Z'),
      }),
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test('regravar conserva o que não veio (estado, ano e fim); null apaga o ano e o fim', async () => {
    const { users, profiles, service } = setup()
    const parent = makeUser()
    users.seed(parent)
    const child = makeProfile(parent.id)
    profiles.seedReady(child)
    const fim = new Date('2027-06-30T00:00:00Z')
    const base = {
      subjectId: child.id,
      subjectKind: 'profile' as const,
      institutionId: ESCOLA,
      institutionKind: 'escola' as const,
      role: 'aluno' as const,
    }
    await service.save({ ...base, grade: 'ef5', status: 'pending', endsAt: fim })

    // Regravar só para corrigir o tipo não ativa o aluno pendente nem tira o ano ou o fim.
    const kept = (await service.save(base)).link
    expect(kept).toMatchObject({ status: 'pending', grade: 'ef5', endsAt: fim.toISOString() })

    const cleared = (await service.save({ ...base, grade: null, endsAt: null })).link
    expect(cleared).toMatchObject({ status: 'pending', grade: null, endsAt: null })

    const activated = (await service.save({ ...base, status: 'active' })).link
    expect(activated.status).toBe('active')
  })

  test('o fim antes do início gravado (pedido sem início) é recusado', async () => {
    const { users, service } = setup()
    const pessoa = makeUser()
    users.seed(pessoa)
    const base = {
      subjectId: pessoa.id,
      subjectKind: 'account' as const,
      institutionId: CLINICA,
      institutionKind: 'clinica' as const,
      role: 'profissional' as const,
    }
    await service.save({ ...base, startsAt: new Date('2027-02-01T00:00:00Z') })
    await expect(
      service.save({ ...base, endsAt: new Date('2027-01-15T00:00:00Z') }),
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test('conta ou perfil inexistente → 404; perfil arquivado também', async () => {
    const { users, profiles, service } = setup()
    const base = { institutionId: ESCOLA, institutionKind: 'escola' as const }
    await expect(
      service.save({
        ...base,
        subjectId: crypto.randomUUID(),
        subjectKind: 'account',
        role: 'gestao',
      }),
    ).rejects.toBeInstanceOf(UserNotFoundError)
    await expect(
      service.save({
        ...base,
        subjectId: crypto.randomUUID(),
        subjectKind: 'profile',
        role: 'aluno',
      }),
    ).rejects.toBeInstanceOf(ProfileNotFoundError)

    const parent = makeUser()
    users.seed(parent)
    const archived = makeProfile(parent.id)
    archived.archive()
    profiles.seed(archived)
    await expect(
      service.save({ ...base, subjectId: archived.id, subjectKind: 'profile', role: 'aluno' }),
    ).rejects.toBeInstanceOf(ProfileNotFoundError)
  })
})

describe('InstitutionLinksService: encerrar e checar', () => {
  test('checar não vale para perfil arquivado nem para conta suspensa', async () => {
    const { users, profiles, service } = setup()
    const parent = makeUser()
    users.seed(parent)
    const child = makeProfile(parent.id)
    profiles.seedReady(child)
    await service.save({
      subjectId: child.id,
      subjectKind: 'profile',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'aluno',
    })
    const professora = makeUser()
    users.seed(professora)
    await service.save({
      subjectId: professora.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
    })
    expect((await service.check({ subjectId: child.id, institutionId: ESCOLA })).active).toBe(true)
    expect((await service.check({ subjectId: professora.id, institutionId: ESCOLA })).active).toBe(
      true,
    )

    child.archive()
    profiles.seed(child)
    professora.changeStatus('suspended')
    users.seed(professora)
    expect(await service.check({ subjectId: child.id, institutionId: ESCOLA })).toEqual({
      active: false,
      links: [],
    })
    expect((await service.check({ subjectId: professora.id, institutionId: ESCOLA })).active).toBe(
      false,
    )
  })

  test('encerrar é idempotente e abre espaço para um vínculo novo', async () => {
    const { users, service, setClock } = setup()
    const teacher = makeUser()
    users.seed(teacher)
    const cmd = {
      subjectId: teacher.id,
      subjectKind: 'account' as const,
      institutionId: ESCOLA,
      institutionKind: 'escola' as const,
      role: 'professor' as const,
    }
    const { link } = await service.save(cmd)

    setClock(new Date('2026-11-29T08:00:00Z'))
    const ended = await service.end(link.id)
    expect(ended.status).toBe('ended')
    expect(ended.endsAt).toBe('2026-11-29T08:00:00.000Z')

    setClock(new Date('2026-11-30T08:00:00Z'))
    const repeated = await service.end(link.id.toUpperCase())
    expect(repeated.endsAt).toBe('2026-11-29T08:00:00.000Z')

    const renewed = await service.save(cmd)
    expect(renewed.created).toBe(true)
    expect(renewed.link.id).not.toBe(link.id)

    await expect(service.end(crypto.randomUUID())).rejects.toBeInstanceOf(
      InstitutionLinkNotFoundError,
    )
  })

  test('checar na hora: só o ativo e no prazo, com filtro de papel e de tipo', async () => {
    const { users, profiles, service, setClock } = setup()
    const teacher = makeUser()
    users.seed(teacher)
    // Perfil-padrão legado: o MESMO id da conta.
    const legacy = makeProfile(teacher.id, teacher.id)
    profiles.seedReady(legacy)

    await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
    })
    await service.save({
      subjectId: teacher.id,
      subjectKind: 'profile',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'aluno',
      status: 'pending',
    })
    await service.save({
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'coordenacao',
      // Começa amanhã: ainda não vale.
      startsAt: new Date('2026-11-29T12:00:00Z'),
    })

    const now = await service.check({ subjectId: teacher.id, institutionId: ESCOLA })
    expect(now.active).toBe(true)
    expect(now.links.map((l) => l.role)).toEqual(['professor'])
    expect(
      (await service.check({ subjectId: teacher.id, institutionId: ESCOLA, role: 'aluno' })).active,
    ).toBe(false)
    expect(
      (
        await service.check({
          subjectId: teacher.id,
          institutionId: ESCOLA,
          subjectKind: 'profile',
        })
      ).active,
    ).toBe(false)
    expect((await service.check({ subjectId: teacher.id, institutionId: CLINICA })).active).toBe(
      false,
    )

    setClock(new Date('2026-11-30T12:00:00Z'))
    const later = await service.check({ subjectId: teacher.id, institutionId: ESCOLA })
    expect(later.links.map((l) => l.role).sort()).toEqual(['coordenacao', 'professor'])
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

  test('gravar (201 e depois 200), checar e encerrar', async () => {
    const { server, users } = app()
    const teacher = makeUser()
    users.seed(teacher)
    const body = {
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
    }
    const created = await server.handle(json('POST', '/auth/internal/institution-links', body))
    expect(created.status).toBe(201)
    expect(created.headers.get('cache-control')).toBe('private, no-store')
    const { link } = (await created.json()) as { link: { id: string; status: string } }
    expect(link.status).toBe('active')

    const updated = await server.handle(
      json('POST', '/auth/internal/institution-links', { ...body, endsAt: '2030-01-01T00:00:00Z' }),
    )
    expect(updated.status).toBe(200)

    const check = await server.handle(
      json(
        'GET',
        `/auth/internal/institution-links/check?subjectId=${teacher.id}&institutionId=${ESCOLA}&role=professor`,
      ),
    )
    expect(check.status).toBe(200)
    expect(((await check.json()) as { active: boolean }).active).toBe(true)

    const ended = await server.handle(
      json('POST', `/auth/internal/institution-links/${link.id}/end`),
    )
    expect(ended.status).toBe(200)
    expect(((await ended.json()) as { link: { status: string } }).link.status).toBe('ended')
    const again = await server.handle(
      json('POST', `/auth/internal/institution-links/${link.id}/end`),
    )
    expect(again.status).toBe(200)

    const after = await server.handle(
      json(
        'GET',
        `/auth/internal/institution-links/check?subjectId=${teacher.id}&institutionId=${ESCOLA}`,
      ),
    )
    expect(((await after.json()) as { active: boolean }).active).toBe(false)
  })

  test('valida na borda: uuid, vocabulário do core e papel do tipo errado → 400; inexistente → 404', async () => {
    const { server, users } = app()
    const teacher = makeUser()
    users.seed(teacher)
    const body = {
      subjectId: teacher.id,
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
    }
    for (const bad of [
      { ...body, subjectId: 'nao-e-uuid' },
      { ...body, institutionKind: 'faculdade' },
      { ...body, role: 'diretor' },
      { ...body, grade: 'ef10' },
      { ...body, status: 'ended' },
      { ...body, subjectKind: 'conta' },
      { ...body, role: 'aluno' },
    ]) {
      const res = await server.handle(json('POST', '/auth/internal/institution-links', bad))
      expect(res.status).toBe(400)
    }
    const missing = await server.handle(
      json('POST', '/auth/internal/institution-links', { ...body, subjectId: crypto.randomUUID() }),
    )
    expect(missing.status).toBe(404)
    expect(
      (
        await server.handle(
          json('POST', `/auth/internal/institution-links/${crypto.randomUUID()}/end`),
        )
      ).status,
    ).toBe(404)
    expect(
      (await server.handle(json('POST', '/auth/internal/institution-links/nao-uuid/end'))).status,
    ).toBe(400)
    expect(
      (
        await server.handle(
          json(
            'GET',
            `/auth/internal/institution-links/check?subjectId=${teacher.id}&institutionId=x`,
          ),
        )
      ).status,
    ).toBe(400)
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
