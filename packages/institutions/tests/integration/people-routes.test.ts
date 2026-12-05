import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// Rotas do lote 11 por `app.handle` (contrato em docs/familias-e-escolas/contratos/lote-11-api.md).
const TOKEN = 'token-interno-de-teste-123'
const ADMIN_ID = '11111111-1111-4111-8111-111111111111'
const PAULA_ID = '22222222-2222-4222-8222-222222222222'
const DAY = 86_400_000

/** Os eventos de log do serviço, para conferir a trilha (quem fez). */
type Evento = { event: string; meta: Record<string, unknown> | undefined }

async function montar() {
  const eventos: Evento[] = []
  const registrar = (event: string, meta?: Record<string, unknown>) => {
    eventos.push({ event, meta })
  }
  const repo = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(repo)
  const gateway = new FakeInstitutionsGateway()
  const clock = { now: new Date('2026-12-01T12:00:00Z') }
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(repo),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(store, gateway, () => clock.now),
      tenant: (id) => store.tenant(id),
      lookup: store,
      gateway,
      communityUrl: 'https://comunidade.exemplo.com.br',
      logger: { debug: registrar, info: registrar, warn: registrar, error: registrar },
      clock: () => clock.now,
    }),
    enrollments: inMemoryEnrollments(repo, store, gateway).service,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  const escola = await repo.createInstitution({
    kind: 'escola',
    name: 'Colégio Araucária',
    slug: 'colegio-araucaria',
    contractModes: ['grade'],
    document: null,
    createdBy: ADMIN_ID,
  })
  if (!escola) throw new Error('seed')
  return { server, gateway, clock, store, eventos, escola: escola.id }
}

function equipe(role: string): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': ADMIN_ID,
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
  }
}

function paula(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': PAULA_ID,
    'x-auth-user-email': 'paula@exemplo.com.br',
    'x-auth-user-name': encodeURIComponent('Paula Simões'),
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    ...extra,
  }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

function call(
  server: Server,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  return server.handle(
    new Request(`http://local${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
}

function tokenDoEmail(gateway: FakeInstitutionsGateway): string {
  const link = gateway.emails.at(-1)?.input.variables.link ?? 'http://x/'
  return new URL(link).searchParams.get('token') ?? ''
}

const base = (id: string) => `/institutions/admin/institutions/${id}`

describe('pessoas da instituição (equipe)', () => {
  test('a lista é da equipe; convidar, reenviar e cancelar são só do admin', async () => {
    const { server, escola } = await montar()
    const lista = await call(server, 'GET', `${base(escola)}/people`, equipe('staff'))
    expect(lista.status).toBe(200)
    expect(await lista.json()).toEqual({ people: [] })
    expect((await call(server, 'GET', `${base(escola)}/people`, equipe('member'))).status).toBe(403)
    const semToken = await call(server, 'GET', `${base(escola)}/people`, {
      ...equipe('admin'),
      'x-internal-token': 'errado-errado-errado',
    })
    expect(semToken.status).toBe(401)

    const convite = { email: 'paula@exemplo.com.br', role: 'professor' }
    expect(
      (await call(server, 'POST', `${base(escola)}/invitations`, equipe('staff'), convite)).status,
    ).toBe(403)
    const criado = await call(
      server,
      'POST',
      `${base(escola)}/invitations`,
      equipe('admin'),
      convite,
    )
    expect(criado.status).toBe(201)
    const { person, emailSent } = (await criado.json()) as {
      person: { invitationId: string; status: string; email: string }
      emailSent: boolean
    }
    expect(emailSent).toBe(true)
    expect(person).toMatchObject({ status: 'pending', email: 'paula@exemplo.com.br' })

    const id = person.invitationId
    for (const acao of ['resend', 'revoke']) {
      const negado = await call(
        server,
        'POST',
        `${base(escola)}/invitations/${id}/${acao}`,
        equipe('staff'),
      )
      expect(negado.status).toBe(403)
    }
    const reenviado = await call(
      server,
      'POST',
      `${base(escola)}/invitations/${id}/resend`,
      equipe('admin'),
    )
    expect(reenviado.status).toBe(200)
    expect(await reenviado.json()).toMatchObject({ person: { status: 'pending' }, emailSent: true })
    const cancelado = await call(
      server,
      'POST',
      `${base(escola)}/invitations/${id}/revoke`,
      equipe('admin'),
    )
    expect(cancelado.status).toBe(200)
    expect(await cancelado.json()).toMatchObject({ person: { status: 'revoked' } })
  })

  test('erros no envelope do contrato', async () => {
    const { server, escola } = await montar()
    const convite = { email: 'paula@exemplo.com.br', role: 'professor' }
    await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), convite)
    const repetido = await call(
      server,
      'POST',
      `${base(escola)}/invitations`,
      equipe('admin'),
      convite,
    )
    expect(repetido.status).toBe(409)
    expect(((await repetido.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_EXISTS',
    )

    const papel = await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'outra@exemplo.com.br',
      role: 'profissional',
    })
    expect(papel.status).toBe(400)
    expect(await papel.json()).toEqual({
      error: {
        code: 'INSTITUTION_INVALID',
        message: 'Este papel não existe neste tipo de instituição.',
      },
    })

    const semCorpo = await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {})
    expect(await semCorpo.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Requisição inválida' },
    })

    const outra = '00000000-0000-4000-8000-999999999999'
    const instituicao = await call(server, 'GET', `${base(outra)}/people`, equipe('admin'))
    expect(instituicao.status).toBe(404)
    expect(((await instituicao.json()) as { error: { code: string } }).error.code).toBe(
      'INSTITUTION_NOT_FOUND',
    )
    const convitePerdido = await call(
      server,
      'POST',
      `${base(escola)}/invitations/${outra}/revoke`,
      equipe('admin'),
    )
    expect(convitePerdido.status).toBe(404)
    expect(((await convitePerdido.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_NOT_FOUND',
    )
    expect(
      (await call(server, 'POST', `${base(escola)}/invitations/nao-e-uuid/revoke`, equipe('admin')))
        .status,
    ).toBe(400)
  })
})

describe('convite pelo link', () => {
  test('a consulta pública (POST, token no corpo) não mostra e-mail inteiro nem ids', async () => {
    const { server, gateway, escola } = await montar()
    await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'paula@exemplo.com.br',
      role: 'professor',
    })
    const token = tokenDoEmail(gateway)
    const json = { 'content-type': 'application/json' }
    const semToken = await call(server, 'POST', '/institutions/invitations/lookup', json, { token })
    expect(semToken.status).toBe(401)
    const res = await call(
      server,
      'POST',
      '/institutions/invitations/lookup',
      { ...json, 'x-internal-token': TOKEN },
      { token },
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const texto = await res.text()
    expect(JSON.parse(texto)).toEqual({
      invitation: {
        institutionName: 'Colégio Araucária',
        institutionKind: 'escola',
        role: 'professor',
        emailHint: 'pa***@exemplo.com.br',
        state: 'valid',
        unitName: null,
        expiresAt: expect.any(String),
      },
    })
    expect(texto).not.toContain('paula@')
    expect(texto).not.toContain(escola)

    const desconhecido = await call(
      server,
      'POST',
      '/institutions/invitations/lookup',
      { ...json, 'x-internal-token': TOKEN },
      { token: 'x'.repeat(43) },
    )
    expect(desconhecido.status).toBe(404)
    expect(((await desconhecido.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_NOT_FOUND',
    )
    // A consulta pelo caminho deixou de existir (o token não vai mais na URL).
    const antiga = await call(server, 'GET', `/institutions/invitations/${token}`, {
      'x-internal-token': TOKEN,
    })
    expect(antiga.status).toBe(404)
    expect(((await antiga.json()) as { error: { code: string } }).error.code).toBe('NOT_FOUND')
  })

  test('o aceite exige a conta, recusa perfil, Kids, suporte e conta inativa', async () => {
    const { server, gateway, escola } = await montar()
    await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'paula@exemplo.com.br',
      role: 'professor',
    })
    const corpo = { token: tokenDoEmail(gateway) }
    const aceitar = (headers: Record<string, string>) =>
      call(server, 'POST', '/institutions/invitations/accept', headers, corpo)

    expect(
      (await aceitar({ 'content-type': 'application/json', 'x-internal-token': TOKEN })).status,
    ).toBe(401)
    const sessoes: Record<string, string>[] = [
      { 'x-auth-account-id': PAULA_ID },
      { 'x-auth-kids-context': 'parent' },
      { 'x-auth-impersonator-id': ADMIN_ID },
      { 'x-auth-desktop-device-id': 'pc-1' },
      { 'x-auth-user-status': 'suspended' },
    ]
    for (const sessao of sessoes) {
      expect((await aceitar(paula(sessao))).status).toBe(403)
    }
    expect(gateway.saves).toHaveLength(0)

    const outro = await aceitar(paula({ 'x-auth-user-email': 'outra@exemplo.com.br' }))
    expect(outro.status).toBe(409)
    expect(await outro.json()).toEqual({
      error: {
        code: 'INVITATION_EMAIL_MISMATCH',
        message:
          'Este convite foi enviado para pa***@exemplo.com.br. Entre com esse e-mail para aceitar.',
      },
    })

    gateway.down = true
    const fora = await aceitar(paula())
    expect(fora.status).toBe(502)
    expect(((await fora.json()) as { error: { code: string } }).error.code).toBe('UPSTREAM_ERROR')

    gateway.down = false
    const ok = await aceitar(paula())
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({
      institutionId: escola,
      institutionName: 'Colégio Araucária',
      institutionKind: 'escola',
      role: 'professor',
    })
    const [pessoa] = (
      (await (await call(server, 'GET', `${base(escola)}/people`, equipe('staff'))).json()) as {
        people: { status: string; name: string; userId: string }[]
      }
    ).people
    expect(pessoa).toMatchObject({ status: 'active', name: 'Paula Simões', userId: PAULA_ID })

    const outraConta = await aceitar(paula({ 'x-auth-user-id': ADMIN_ID }))
    expect(outraConta.status).toBe(409)
    expect(((await outraConta.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_UNAVAILABLE',
    )
  })

  test('vencido dá 410; retirar a pessoa ativa encerra o vínculo (502 se o auth cair)', async () => {
    const { server, gateway, clock, escola } = await montar()
    const criado = await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'paula@exemplo.com.br',
      role: 'gestao',
    })
    const { person } = (await criado.json()) as { person: { invitationId: string } }
    const corpo = { token: tokenDoEmail(gateway) }
    clock.now = new Date(clock.now.getTime() + 15 * DAY)
    const vencido = await call(server, 'POST', '/institutions/invitations/accept', paula(), corpo)
    expect(vencido.status).toBe(410)
    expect(((await vencido.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_EXPIRED',
    )

    await call(
      server,
      'POST',
      `${base(escola)}/invitations/${person.invitationId}/resend`,
      equipe('admin'),
    )
    const novo = { token: tokenDoEmail(gateway) }
    expect(
      (await call(server, 'POST', '/institutions/invitations/accept', paula(), novo)).status,
    ).toBe(200)

    const retirar = () =>
      call(
        server,
        'POST',
        `${base(escola)}/invitations/${person.invitationId}/revoke`,
        equipe('admin'),
      )
    gateway.down = true
    expect((await retirar()).status).toBe(502)
    gateway.down = false
    const retirada = await retirar()
    expect(retirada.status).toBe(200)
    expect(await retirada.json()).toMatchObject({ person: { status: 'ended' } })
    expect([...gateway.links.values()].every((link) => link.ended)).toBe(true)
  })
})

describe('acertos da revisão (28/11/2026)', () => {
  test('instituição pausada: 409 INSTITUTION_UNAVAILABLE e a consulta diz unavailable', async () => {
    const { server, gateway, store, escola } = await montar()
    await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'paula@exemplo.com.br',
      role: 'professor',
    })
    const token = tokenDoEmail(gateway)
    await store.staff.updateInstitution(escola, { status: 'pausada' })

    const convidar = await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'outra@exemplo.com.br',
      role: 'gestao',
    })
    expect(convidar.status).toBe(409)
    expect(await convidar.json()).toEqual({
      error: {
        code: 'INSTITUTION_UNAVAILABLE',
        message: 'Esta instituição não está recebendo pessoas agora.',
      },
    })
    const aceitar = await call(server, 'POST', '/institutions/invitations/accept', paula(), {
      token,
    })
    expect(aceitar.status).toBe(409)
    expect(((await aceitar.json()) as { error: { code: string } }).error.code).toBe(
      'INSTITUTION_UNAVAILABLE',
    )
    const consulta = await call(
      server,
      'POST',
      '/institutions/invitations/lookup',
      { 'content-type': 'application/json', 'x-internal-token': TOKEN },
      { token },
    )
    expect(((await consulta.json()) as { invitation: { state: string } }).invitation.state).toBe(
      'unavailable',
    )
  })

  test('o e-mail da conta chega codificado pela borda e é decodificado antes de comparar', async () => {
    const { server, gateway, escola } = await montar()
    await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'joão@escola.com.br',
      role: 'professor',
    })
    const aceite = await call(
      server,
      'POST',
      '/institutions/invitations/accept',
      // A borda manda `encodeURIComponent` quando há caractere fora do ASCII (headerSafeValue).
      paula({ 'x-auth-user-email': encodeURIComponent('joão@escola.com.br') }),
      { token: tokenDoEmail(gateway) },
    )
    expect(aceite.status).toBe(200)
  })

  test('cancelar e retirar registram quem fez', async () => {
    const { server, gateway, eventos, escola } = await montar()
    const criado = await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'paula@exemplo.com.br',
      role: 'professor',
    })
    const { person } = (await criado.json()) as { person: { invitationId: string } }
    await call(server, 'POST', '/institutions/invitations/accept', paula(), {
      token: tokenDoEmail(gateway),
    })
    const retirar = await call(
      server,
      'POST',
      `${base(escola)}/invitations/${person.invitationId}/revoke`,
      equipe('admin'),
    )
    expect(retirar.status).toBe(200)
    expect(eventos.find((e) => e.event === 'institutions.person.ended')?.meta).toMatchObject({
      invitationId: person.invitationId,
      actorId: ADMIN_ID,
    })

    const outro = await call(server, 'POST', `${base(escola)}/invitations`, equipe('admin'), {
      email: 'outra@exemplo.com.br',
      role: 'gestao',
    })
    const { person: pendente } = (await outro.json()) as { person: { invitationId: string } }
    await call(
      server,
      'POST',
      `${base(escola)}/invitations/${pendente.invitationId}/revoke`,
      equipe('admin'),
    )
    expect(eventos.find((e) => e.event === 'institutions.invitation.revoked')?.meta).toMatchObject({
      invitationId: pendente.invitationId,
      actorId: ADMIN_ID,
    })
  })
})
