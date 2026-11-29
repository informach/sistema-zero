import { describe, expect, test } from 'bun:test'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

// Rotas do lote 14 por `app.handle` (contrato em docs/familias-e-escolas/contratos/lote-14-codigo.md).
const TOKEN = 'token-interno-de-teste-123'
const ACTOR = '11111111-1111-4111-8111-111111111111'
const FAMILIA = '22222222-2222-4222-8222-222222222222'
const OUTRA = '33333333-3333-4333-8333-333333333333'
const LEAD = '44444444-4444-4444-8444-444444444444'

async function montar(opts: { internalToken?: string } = { internalToken: TOKEN }) {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const store = new InMemoryEnrollmentStore(staff, invitations)
  const clock = () => new Date('2026-12-01T15:00:00Z')
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(invitations, gateway, clock),
      tenant: (id) => invitations.tenant(id),
      lookup: invitations,
      gateway,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: new InstitutionEnrollmentService({
      identity: inMemoryIdentity(store, gateway, clock),
      repo: store,
      tenant: (id) => store.tenant(id),
      gateway,
      logger: silentLogger,
      clock,
    }),
    requireAdminEnabled: true,
    internalToken: opts.internalToken,
    readiness: async () => {},
  })
  const clinica = await staff.createInstitution({
    kind: 'clinica',
    name: 'Clínica Girassol',
    slug: 'clinica-girassol',
    contractModes: ['codigo'],
    document: null,
    createdBy: ACTOR,
  })
  if (!clinica) throw new Error('seed')
  await staff.updateInstitution(clinica.id, { status: 'em_uso' })
  await staff.createCode(clinica.id, 'GIRASSOL-CRIAR', ACTOR)
  return { server, gateway, store, staff, clinica: clinica.id }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

/** O responsável do Kids (o mais comum na inscrição). */
function familia(extra: Record<string, string> = {}, userId = FAMILIA): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'parent',
    ...extra,
  }
}

function funil(consumer = 'funnel'): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-consumer-id': consumer,
  }
}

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

const inscricao = {
  code: 'GIRASSOL-CRIAR',
  child: { name: 'Theo Lima', birthDate: '2017-04-10' },
  professionalRef: null,
  authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
  responsible: true,
}

async function codigo(res: Response): Promise<string | undefined> {
  return ((await res.json()) as { error?: { code?: string } }).error?.code
}

describe('a consulta do código', () => {
  test('pública: só o token interno, sem identidade; private, no-store', async () => {
    const { server } = await montar()
    const res = await call(
      server,
      'POST',
      '/institutions/codes/lookup',
      {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
      },
      { code: 'girassol-criar' },
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await res.json()).toEqual({
      code: {
        kind: 'instituicao',
        code: 'GIRASSOL-CRIAR',
        institutionName: 'Clínica Girassol',
        institutionKind: 'clinica',
        state: 'disponivel',
      },
    })
    const sem = await call(
      server,
      'POST',
      '/institutions/codes/lookup',
      {
        'content-type': 'application/json',
      },
      { code: 'GIRASSOL-CRIAR' },
    )
    expect(sem.status).toBe(401)
    const nao = await call(server, 'POST', '/institutions/codes/lookup', funil(), {
      code: 'NAO-EXISTE',
    })
    expect(nao.status).toBe(404)
    expect(await codigo(nao)).toBe('INSTITUTION_CODE_NOT_FOUND')
  })

  test('a interna é só do consumidor funnel', async () => {
    const { server } = await montar()
    const ok = await call(server, 'POST', '/institutions/internal/codes/lookup', funil(), {
      code: 'GIRASSOL-CRIAR',
    })
    expect(ok.status).toBe(200)
    for (const headers of [funil('member-shell'), familia()]) {
      const res = await call(server, 'POST', '/institutions/internal/codes/lookup', headers, {
        code: 'GIRASSOL-CRIAR',
      })
      expect(res.status).toBe(403)
    }
    // Sem o token interno configurado, nenhum consumidor passa nas internas.
    const solto = await montar({ internalToken: undefined })
    const res = await call(solto.server, 'POST', '/institutions/internal/codes/lookup', funil(), {
      code: 'GIRASSOL-CRIAR',
    })
    expect(res.status).toBe(403)
  })
})

describe('a família', () => {
  test('cria (201), atualiza a pendente (200), lê, lista e vê as opções', async () => {
    const { server } = await montar()
    const criada = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    expect(criada.status).toBe(201)
    expect(criada.headers.get('cache-control')).toBe('private, no-store')
    const { enrollment } = (await criada.json()) as { enrollment: { id: string; status: string } }
    expect(enrollment.status).toBe('aguardando_pagamento')
    const de_novo = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    expect(de_novo.status).toBe(200)
    const lida = await call(server, 'GET', `/institutions/enrollments/${enrollment.id}`, familia())
    expect(((await lida.json()) as { enrollment: { id: string } }).enrollment.id).toBe(
      enrollment.id,
    )
    const lista = await call(server, 'GET', '/institutions/enrollments', familia())
    expect(((await lista.json()) as { enrollments: unknown[] }).enrollments).toHaveLength(1)
    const opcoes = await call(
      server,
      'GET',
      '/institutions/enrollments/options?code=GIRASSOL-CRIAR',
      familia(),
    )
    expect(opcoes.status).toBe(200)
    expect(await opcoes.json()).toMatchObject({
      code: { code: 'GIRASSOL-CRIAR' },
      professionals: [],
      asksGrade: false,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
    })
    const outra = await call(
      server,
      'GET',
      `/institutions/enrollments/${enrollment.id}`,
      familia({}, OUTRA),
    )
    expect(outra.status).toBe(404)
    expect(await codigo(outra)).toBe('ENROLLMENT_NOT_FOUND')
  })

  test('a conta adulta também passa; perfil, aluno, computador e sem identidade não', async () => {
    const { server } = await montar()
    const adulta = familia()
    delete adulta['x-auth-kids-context']
    expect((await call(server, 'GET', '/institutions/enrollments', adulta)).status).toBe(200)
    const restrictedHeaders: Record<string, string>[] = [
      { 'x-auth-account-id': FAMILIA },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-desktop-device-id': 'pc-1' },
      { 'x-auth-user-status': 'blocked' },
    ]
    for (const extra of restrictedHeaders) {
      const res = await call(server, 'GET', '/institutions/enrollments', familia(extra))
      expect(res.status).toBe(403)
    }
    const anonima = await call(server, 'GET', '/institutions/enrollments', {
      'x-internal-token': TOKEN,
    })
    expect(anonima.status).toBe(401)
    expect(
      (
        await call(server, 'GET', '/institutions/enrollments', {
          ...familia(),
          'x-internal-token': 'x',
        })
      ).status,
    ).toBe(401)
  })

  test('a sessão de suporte lê, mas não escreve', async () => {
    const { server } = await montar()
    const suporte = familia({ 'x-auth-impersonator-id': ACTOR })
    expect((await call(server, 'GET', '/institutions/enrollments', suporte)).status).toBe(200)
    const escrita = await call(server, 'POST', '/institutions/enrollments', suporte, inscricao)
    expect(escrita.status).toBe(403)
    expect(await codigo(escrita)).toBe('FORBIDDEN')
  })

  test('os erros do contrato no envelope', async () => {
    const { server, staff, clinica } = await montar()
    const versao = await call(server, 'POST', '/institutions/enrollments', familia(), {
      ...inscricao,
      authorizationVersion: 'velha',
    })
    expect([versao.status, await codigo(versao)]).toEqual([409, 'AUTHORIZATION_CHANGED'])
    const responsavel = await call(server, 'POST', '/institutions/enrollments', familia(), {
      ...inscricao,
      responsible: false,
    })
    expect([responsavel.status, await codigo(responsavel)]).toEqual([400, 'ENROLLMENT_INVALID'])
    const corpo = await call(server, 'POST', '/institutions/enrollments', familia(), { code: 1 })
    expect([corpo.status, await codigo(corpo)]).toEqual([400, 'VALIDATION_ERROR'])
    await staff.updateInstitution(clinica, { status: 'preparando' })
    const fechado = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    expect([fechado.status, await codigo(fechado)]).toEqual([409, 'INSTITUTION_CODE_UNAVAILABLE'])
  })

  test('escolher a criança fora de aguardando_crianca → 409; encerrar a pendente cancela', async () => {
    const { server, gateway } = await montar()
    const criada = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    const { enrollment } = (await criada.json()) as { enrollment: { id: string } }
    const maya = gateway.addProfile(FAMILIA, 'Maya')
    const escolha = await call(
      server,
      'POST',
      `/institutions/enrollments/${enrollment.id}/child`,
      familia(),
      {
        profileId: maya,
        responsible: true,
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        authorizationContext: 'a'.repeat(64),
      },
    )
    expect([escolha.status, await codigo(escolha)]).toEqual([409, 'ENROLLMENT_UNAVAILABLE'])
    const fim = await call(
      server,
      'POST',
      `/institutions/enrollments/${enrollment.id}/end`,
      familia(),
      {},
    )
    expect(fim.status).toBe(200)
    expect(((await fim.json()) as { enrollment: { status: string } }).enrollment.status).toBe(
      'cancelada',
    )
  })
})

describe('o funil', () => {
  test('confere e confirma; outro consumidor e a família não passam', async () => {
    const { server, store } = await montar()
    const criada = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    const { enrollment } = (await criada.json()) as { enrollment: { id: string } }
    const check = await call(server, 'POST', '/institutions/internal/enrollments/check', funil(), {
      enrollmentId: enrollment.id,
      accountId: FAMILIA,
    })
    expect(check.status).toBe(200)
    expect(await check.json()).toMatchObject({ payable: true, reason: null })
    const deOutra = await call(
      server,
      'POST',
      '/institutions/internal/enrollments/check',
      funil(),
      {
        enrollmentId: enrollment.id,
        accountId: OUTRA,
      },
    )
    expect([deOutra.status, await codigo(deOutra)]).toEqual([404, 'ENROLLMENT_NOT_FOUND'])
    const corpo = {
      enrollmentId: enrollment.id,
      accountId: FAMILIA,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-mensal',
      leadId: LEAD,
    }
    for (const headers of [funil('outro'), familia()]) {
      const res = await call(
        server,
        'POST',
        '/institutions/internal/enrollments/confirm',
        headers,
        corpo,
      )
      expect(res.status).toBe(403)
    }
    const confirm = await call(
      server,
      'POST',
      '/institutions/internal/enrollments/confirm',
      funil(),
      corpo,
    )
    expect(confirm.status).toBe(200)
    expect(((await confirm.json()) as { outcome: string }).outcome).toBe('confirmada')
    expect(store.plans).toHaveLength(1)
    const invalido = await call(
      server,
      'POST',
      '/institutions/internal/enrollments/confirm',
      funil(),
      { ...corpo, planSku: 'perfil-extra' },
    )
    expect([invalido.status, await codigo(invalido)]).toEqual([400, 'VALIDATION_ERROR'])
  })

  test('lote 15: a elegibilidade ao código é só do funnel e só da conta pedida', async () => {
    const { server, clinica } = await montar()
    const criada = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    const { enrollment } = (await criada.json()) as { enrollment: { id: string } }
    const caminho = '/institutions/internal/families/code-plan-eligibility'
    const antes = await call(server, 'POST', caminho, funil(), { accountId: FAMILIA })
    expect(antes.status).toBe(200)
    expect(antes.headers.get('cache-control')).toBe('private, no-store')
    expect(await antes.json()).toEqual({ eligible: false, institutions: [], enrollments: [] })
    await call(server, 'POST', '/institutions/internal/enrollments/confirm', funil(), {
      enrollmentId: enrollment.id,
      accountId: FAMILIA,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-mensal',
      leadId: LEAD,
    })
    const depois = await call(server, 'POST', caminho, funil(), { accountId: FAMILIA })
    expect(await depois.json()).toMatchObject({
      eligible: true,
      institutions: [{ id: clinica, name: 'Clínica Girassol', kind: 'clinica' }],
      enrollments: [{ id: enrollment.id, institutionId: clinica, status: 'confirmada' }],
    })
    const outra = await call(server, 'POST', caminho, funil(), { accountId: OUTRA })
    expect(((await outra.json()) as { eligible: boolean }).eligible).toBe(false)
    // A família lê o próprio estado pela view da inscrição, nunca por esta rota.
    const lida = await call(server, 'GET', `/institutions/enrollments/${enrollment.id}`, familia())
    expect(
      ((await lida.json()) as { enrollment: { institutionSellsCodePlan: boolean } }).enrollment
        .institutionSellsCodePlan,
    ).toBe(true)
    for (const headers of [funil('member-shell'), familia()]) {
      const res = await call(server, 'POST', caminho, headers, { accountId: FAMILIA })
      expect(res.status).toBe(403)
    }
    const semToken = await call(
      server,
      'POST',
      caminho,
      { 'content-type': 'application/json', 'x-consumer-id': 'funnel' },
      { accountId: FAMILIA },
    )
    expect(semToken.status).toBe(401)
    for (const corpo of [{ accountId: 'nao-e-uuid' }, {}, { accountId: 7 }]) {
      const res = await call(server, 'POST', caminho, funil(), corpo)
      expect([res.status, await codigo(res)]).toEqual([400, 'VALIDATION_ERROR'])
    }
  })

  test('auth fora na confirmação → 502 UPSTREAM_ERROR; plano existente com a instituição pausada → 409', async () => {
    const { server, gateway, staff, clinica } = await montar()
    const criada = await call(server, 'POST', '/institutions/enrollments', familia(), inscricao)
    const { enrollment } = (await criada.json()) as { enrollment: { id: string } }
    gateway.down = true
    const corpo = {
      enrollmentId: enrollment.id,
      accountId: FAMILIA,
      planSource: 'plano-existente',
      planSku: 'comunidade-dos-criadores',
      offerSlug: null,
      leadId: null,
    }
    const fora = await call(
      server,
      'POST',
      '/institutions/internal/enrollments/confirm',
      funil(),
      corpo,
    )
    expect([fora.status, await codigo(fora)]).toEqual([502, 'UPSTREAM_ERROR'])
    gateway.down = false
    await staff.updateInstitution(clinica, { status: 'pausada' })
    const pausada = await call(
      server,
      'POST',
      '/institutions/internal/enrollments/confirm',
      funil(),
      corpo,
    )
    expect([pausada.status, await codigo(pausada)]).toEqual([409, 'INSTITUTION_CODE_UNAVAILABLE'])
  })
})
