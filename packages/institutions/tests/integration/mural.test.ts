import { describe, expect, test } from 'bun:test'
import type {
  EnrollmentMuralView,
  InstitutionMuralView,
  InstitutionWallSyncInput,
} from '@sistemazero/core/institutions'
import {
  InstitutionAdminService,
  slugFromName,
} from '../../src/application/institution-admin.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import { InstitutionMuralService } from '../../src/application/institution-mural.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { startMuralSyncCycle } from '../../src/application/mural-sync-cycle'
import { MuralNotClinicError } from '../../src/domain/mural'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeCycleLock,
  FakeInstitutionsGateway,
  InMemoryEnrollmentStore,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  RecordingLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'
import { InMemoryMuralStore } from '../fakes/in-memory-mural'

// O mural de cada instituição pelo lado do `institutions` (lote 17; contrato em
// docs/familias-e-escolas/contratos/lote-17-mural.md, seções 2.4, 9.2, 10.3 e 16.3): o padrão por
// tipo, o interruptor (equipe e espaço), a autorização da família, o empurrão depois de cada
// mudança e o ciclo da sincronização, por `app.handle` e pelo serviço.
const TOKEN = 'token-interno-de-teste-123'
const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }
const COORDENADORA = '55555555-5555-4555-8555-555555555555'
const FAMILIA = '22222222-2222-4222-8222-222222222222'
const OUTRA_FAMILIA = '33333333-3333-4333-8333-333333333333'
const MOTIVO = 'A clínica pediu por e-mail para ligar o mural.'

async function montar() {
  const staff = new InMemoryStaffRepository()
  const invitations = new InMemoryInvitationStore(staff)
  const gateway = new FakeInstitutionsGateway()
  const enrollmentStore = new InMemoryEnrollmentStore(staff, invitations)
  const muralStore = new InMemoryMuralStore(staff, enrollmentStore)
  const logger = new RecordingLogger()
  const lock = new FakeCycleLock()
  const murals = new InstitutionMuralService({
    repo: muralStore,
    tenant: (id) => muralStore.tenant(id),
    enrollmentRepo: enrollmentStore,
    enrollmentTenant: (id) => enrollmentStore.tenant(id),
    staff,
    gateway,
    lock: lock.lock,
    logger,
  })
  const syncMural = (id: string) => murals.syncNow(id)
  const admin = new InstitutionAdminService(staff, { syncMural })
  const enrollments = new InstitutionEnrollmentService({
    identity: inMemoryIdentity(enrollmentStore, gateway),
    repo: enrollmentStore,
    tenant: (id) => enrollmentStore.tenant(id),
    gateway,
    logger,
    syncMural,
  })
  const server = createServer({
    logger,
    service: admin,
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(invitations, gateway),
      tenant: (id) => invitations.tenant(id),
      lookup: invitations,
      gateway,
      communityUrl: null,
      logger,
    }),
    enrollments,
    murals,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  /** O "código" que os casos usam para achar a instituição da inscrição semeada. */
  const byCode = new Map<string, string>()
  /**
   * Cria direto no repositório da equipe (E1: o Admin só cria escola; a clínica e a parceira são
   * histórico, e o mural antigo delas continua) com o padrão do mural pelo tipo e, com `status`,
   * põe em uso pelo Admin.
   */
  const criar = async (
    kind: 'escola' | 'clinica' | 'parceira',
    name: string,
    opts: { status?: 'em_uso' | 'pausada'; code?: string } = {},
  ) => {
    const made = await staff.createInstitution({
      kind,
      name,
      slug: slugFromName(name),
      contractModes: kind === 'escola' ? ['grade'] : kind === 'parceira' ? ['vagas'] : ['codigo'],
      document: null,
      createdBy: ACTOR.id,
    })
    if (!made) throw new Error('semente')
    if (opts.status) await admin.update(made.id, { status: opts.status })
    if (opts.code) byCode.set(opts.code, made.id)
    return made.id
  }
  /** Uma inscrição esperando o pagamento, semeada na loja (E1: a inscrição pelo código saiu). */
  const inscrever = async (code: string, opts: { account?: string; grade?: 'ef6' } = {}) => {
    const institutionId = byCode.get(code)
    if (!institutionId) throw new Error(`instituição do código ${code}`)
    return enrollmentStore.seed({
      institutionId,
      accountId: opts.account ?? FAMILIA,
      status: 'aguardando_pagamento',
      grade: opts.grade ?? null,
    }).id
  }
  /** A inscrição semeada vira confirmada, com o perfil novo no auth de mentira. */
  const confirmar = async (enrollmentId: string, account = FAMILIA) => {
    const row = enrollmentStore.rows.find((r) => r.id === enrollmentId && r.accountId === account)
    if (!row) throw new Error('inscrição semeada')
    const profileId = gateway.addProfile(account, row.childName)
    enrollmentStore.write(row, {
      status: 'confirmada',
      profileId,
      childRef: `profile:${profileId}`,
      childBirthDate: null,
      authLinkId: 'bbbbbbbb-0000-4000-8000-00000000c0de',
      confirmedAt: new Date().toISOString(),
    })
    return profileId
  }
  return {
    staff,
    gateway,
    enrollmentStore,
    muralStore,
    logger,
    lock,
    murals,
    admin,
    enrollments,
    server,
    criar,
    inscrever,
    confirmar,
  }
}

type Montado = Awaited<ReturnType<typeof montar>>

function equipe(role = 'admin'): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': ACTOR.id,
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
    'x-auth-user-name': 'Equipe%20Zero',
  }
}

/** Quem trabalha na instituição: o vínculo vem no cabeçalho que a borda injeta. */
function espaco(
  institutionId: string,
  link = 'clinica:coordenacao',
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': COORDENADORA,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': `${institutionId}:${link}`,
    ...extra,
  }
}

function familia(account = FAMILIA, extra: Record<string, string> = {}): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': account,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'parent',
    ...extra,
  }
}

function call(
  t: Montado,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  return t.server.handle(
    new Request(`http://local${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  )
}

async function codigo(res: Response): Promise<string | undefined> {
  return ((await res.json()) as { error?: { code?: string } }).error?.code
}

function ultimoEmpurrao(t: Montado, institutionId: string): InstitutionWallSyncInput | undefined {
  return t.gateway.wallSyncs.filter((s) => s.institutionId === institutionId).at(-1)?.input
}

function empurroes(t: Montado, institutionId: string): number {
  return t.gateway.wallSyncs.filter((s) => s.institutionId === institutionId).length
}

function falhasDoMural(t: Montado, institutionId: string): number {
  return t.logger.entries.filter(
    (e) =>
      e.event === 'institutions.mural.sync_failed' &&
      (e.data as { institutionId?: string } | undefined)?.institutionId === institutionId,
  ).length
}

describe('lote 17: o mural no serviço institutions', () => {
  test('o padrão por tipo na criação: escola e parceira ligadas, clínica desligada', async () => {
    const t = await montar()
    const escola = await t.criar('escola', 'Colégio Araucária')
    const parceira = await t.criar('parceira', 'Projeto Semear')
    const clinica = await t.criar('clinica', 'Clínica Girassol')
    expect([escola, parceira, clinica].map((id) => t.staff.mural.get(id)?.on)).toEqual([
      true,
      true,
      false,
    ])
    const vista = async (id: string) => {
      const res = await call(
        t,
        'GET',
        `/institutions/admin/institutions/${id}/mural`,
        equipe('staff'),
      )
      expect(res.status).toBe(200)
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      return (await res.json()) as InstitutionMuralView
    }
    // Em preparação o mural ainda não existe no hub: fica pendente e nada é empurrado.
    expect(await vista(escola)).toEqual({
      kind: 'escola',
      toggleable: false,
      on: true,
      consents: null,
      syncedAt: null,
      pendingSync: true,
    })
    expect(await vista(clinica)).toEqual({
      kind: 'clinica',
      toggleable: true,
      on: false,
      consents: 0,
      syncedAt: null,
      pendingSync: true,
    })
    expect(t.gateway.wallSyncs).toHaveLength(0)
    // Sem o token interno, nada.
    const { 'x-internal-token': _, ...semToken } = equipe()
    expect(
      (await call(t, 'GET', `/institutions/admin/institutions/${escola}/mural`, semToken)).status,
    ).toBe(401)
    const fantasma = '99999999-9999-4999-8999-999999999999'
    expect(
      await codigo(
        await call(t, 'GET', `/institutions/admin/institutions/${fantasma}/mural`, equipe()),
      ),
    ).toBe('INSTITUTION_NOT_FOUND')
  })

  test('mudar o nome ou a situação marca a sincronização e empurra depois do commit', async () => {
    const t = await montar()
    const escola = await t.criar('escola', 'Colégio Araucária')
    // Em preparação: o nome muda, a sincronização fica pendente e nada vai ao hub.
    await t.admin.update(escola, { name: 'Colégio Araucária do Sul' })
    expect(t.gateway.wallSyncs).toHaveLength(0)
    await t.admin.update(escola, { status: 'em_uso' })
    const primeiro = ultimoEmpurrao(t, escola)
    expect(primeiro).toMatchObject({
      kind: 'escola',
      name: 'Colégio Araucária do Sul',
      status: 'em_uso',
      muralOn: true,
      participants: [],
    })
    expect((await t.murals.adminView(escola)).pendingSync).toBe(false)
    // Mudar só os modos não mexe no mural.
    await t.admin.update(escola, { contractModes: ['grade'] })
    expect(empurroes(t, escola)).toBe(1)
    // A pausa vai ao hub com uma versão maior.
    await t.admin.update(escola, { status: 'pausada' })
    const segundo = ultimoEmpurrao(t, escola)
    expect(segundo?.status).toBe('pausada')
    expect((segundo?.version ?? 0) > (primeiro?.version ?? 0)).toBe(true)
  })

  test('a equipe liga o mural da clínica com o motivo, que vira entrada da equipe', async () => {
    const t = await montar()
    const clinica = await t.criar('clinica', 'Clínica Girassol', { status: 'em_uso' })
    const base = `/institutions/admin/institutions/${clinica}/mural`
    expect(ultimoEmpurrao(t, clinica)?.muralOn).toBe(false)
    // Ler é da equipe; ligar, só do admin.
    expect(
      (await call(t, 'POST', base, equipe('staff'), { on: true, reason: MOTIVO })).status,
    ).toBe(403)
    // O motivo segue a régua da entrada no espaço (10 a 500).
    const curto = await call(t, 'POST', base, equipe(), { on: true, reason: 'curto' })
    expect(curto.status).toBe(400)
    expect(await codigo(curto)).toBe('INSTITUTION_INVALID')
    const ligou = await call(t, 'POST', base, equipe(), { on: true, reason: MOTIVO })
    expect(ligou.status).toBe(200)
    expect((await ligou.json()) as InstitutionMuralView).toMatchObject({
      on: true,
      pendingSync: false,
      consents: 0,
    })
    expect(t.staff.entries.map((e) => [e.reason, e.actorName])).toEqual([[MOTIVO, 'Equipe Zero']])
    expect(ultimoEmpurrao(t, clinica)?.muralOn).toBe(true)
    // O mesmo pedido de novo: nada grava, nada é empurrado, nenhuma entrada nova.
    const antes = empurroes(t, clinica)
    expect((await call(t, 'POST', base, equipe(), { on: true, reason: MOTIVO })).status).toBe(200)
    expect(empurroes(t, clinica)).toBe(antes)
    expect(t.staff.entries).toHaveLength(1)
    // Desligar também empurra.
    const desligou = await call(t, 'POST', base, equipe(), { on: false, reason: MOTIVO })
    expect(((await desligou.json()) as InstitutionMuralView).on).toBe(false)
    expect(ultimoEmpurrao(t, clinica)?.muralOn).toBe(false)
    expect(t.staff.entries).toHaveLength(2)
  })

  test('escola e parceira não ligam nem desligam (MURAL_NOT_CLINIC)', async () => {
    const t = await montar()
    const escola = await t.criar('escola', 'Colégio Araucária', { status: 'em_uso' })
    const parceira = await t.criar('parceira', 'Projeto Semear', { status: 'em_uso' })
    for (const id of [escola, parceira]) {
      const res = await call(t, 'POST', `/institutions/admin/institutions/${id}/mural`, equipe(), {
        on: false,
        reason: MOTIVO,
      })
      expect(res.status).toBe(409)
      expect(await codigo(res)).toBe('MURAL_NOT_CLINIC')
      expect(t.staff.mural.get(id)?.on).toBe(true)
    }
    expect(t.staff.entries).toHaveLength(0)
    // Pelo espaço, a coordenação da escola nem é quem cuida do interruptor (403)...
    const pelaEscola = await call(
      t,
      'POST',
      `/institutions/space/${escola}/mural`,
      espaco(escola, 'escola:coordenacao'),
      { on: false },
    )
    expect(pelaEscola.status).toBe(403)
    // ...e o serviço recusa de novo, se chegasse.
    let recusa: unknown = null
    try {
      await t.murals.spaceSet(
        escola,
        { on: false },
        { userId: COORDENADORA, name: null, role: 'coordenacao' },
      )
    } catch (error) {
      recusa = error
    }
    expect(recusa).toBeInstanceOf(MuralNotClinicError)
  })

  test('a coordenação liga pelo espaço com o vínculo conferido na hora', async () => {
    const t = await montar()
    const clinica = await t.criar('clinica', 'Clínica Girassol', { status: 'em_uso' })
    const outra = await t.criar('clinica', 'Clínica Sol', { status: 'em_uso' })
    const base = `/institutions/space/${clinica}/mural`
    const lido = await call(t, 'GET', base, espaco(clinica))
    expect(lido.status).toBe(200)
    expect(lido.headers.get('cache-control')).toBe('private, no-store')
    expect(((await lido.json()) as InstitutionMuralView).on).toBe(false)
    // Quem não é da coordenação da clínica, ou é de outra, ou vem numa sessão que não serve: 403.
    for (const headers of [
      espaco(clinica, 'clinica:profissional'),
      espaco(outra),
      espaco(clinica, 'clinica:coordenacao', { 'x-auth-account-id': FAMILIA }),
      espaco(clinica, 'clinica:coordenacao', { 'x-auth-kids-context': 'parent' }),
    ]) {
      expect((await call(t, 'GET', base, headers)).status).toBe(403)
      expect((await call(t, 'POST', base, headers, { on: true })).status).toBe(403)
    }
    // A sessão de suporte lê, mas não muda.
    const suporte = espaco(clinica, 'clinica:coordenacao', { 'x-auth-impersonator-id': ACTOR.id })
    expect((await call(t, 'GET', base, suporte)).status).toBe(200)
    expect((await call(t, 'POST', base, suporte, { on: true })).status).toBe(403)
    expect(t.gateway.linkChecks).toHaveLength(0)
    // O vínculo encerrado no auth vale na hora para escrever.
    t.gateway.linkActive = false
    expect((await call(t, 'POST', base, espaco(clinica), { on: true })).status).toBe(403)
    // O auth fora do ar: 502 e nada muda.
    t.gateway.linkActive = true
    t.gateway.down = true
    const fora = await call(t, 'POST', base, espaco(clinica), { on: true })
    expect(fora.status).toBe(502)
    expect(await codigo(fora)).toBe('UPSTREAM_ERROR')
    expect(t.staff.mural.get(clinica)?.on).toBe(false)
    t.gateway.down = false
    const ligou = await call(t, 'POST', base, espaco(clinica), { on: true })
    expect(ligou.status).toBe(200)
    expect((await ligou.json()) as InstitutionMuralView).toMatchObject({
      on: true,
      pendingSync: false,
    })
    expect(t.gateway.linkChecks.at(-1)).toEqual({
      userId: COORDENADORA,
      institutionId: clinica,
      role: 'coordenacao',
    })
    expect(ultimoEmpurrao(t, clinica)?.muralOn).toBe(true)
    // A outra clínica não mudou.
    expect(t.staff.mural.get(outra)?.on).toBe(false)
  })

  test('a família autoriza só na inscrição confirmada da clínica; idempotente; outra conta: 404', async () => {
    const t = await montar()
    const clinica = await t.criar('clinica', 'Clínica Girassol', {
      status: 'em_uso',
      code: 'GIRASSOL-2026',
    })
    const inscricao = await t.inscrever('GIRASSOL-2026')
    const rota = `/institutions/enrollments/${inscricao}/mural`
    // Ainda esperando o pagamento: não autoriza.
    const cedo = await call(t, 'POST', rota, familia(), { consent: true })
    expect(cedo.status).toBe(409)
    expect(await codigo(cedo)).toBe('MURAL_CONSENT_NOT_ALLOWED')
    const perfil = await t.confirmar(inscricao)
    // A inscrição confirmada da clínica traz o bloco do mural (desligado, sem autorização).
    const lida = await call(t, 'GET', `/institutions/enrollments/${inscricao}`, familia())
    expect(
      ((await lida.json()) as { enrollment: { mural: EnrollmentMuralView } }).enrollment.mural,
    ).toEqual({ on: false, consent: false, consentAt: null })
    // Outra conta não acha; a sessão de suporte não escreve; a sessão de perfil não entra.
    expect(
      await codigo(await call(t, 'POST', rota, familia(OUTRA_FAMILIA), { consent: true })),
    ).toBe('ENROLLMENT_NOT_FOUND')
    expect(
      (
        await call(t, 'POST', rota, familia(FAMILIA, { 'x-auth-impersonator-id': ACTOR.id }), {
          consent: true,
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await call(t, 'POST', rota, familia(FAMILIA, { 'x-auth-account-id': FAMILIA }), {
          consent: true,
        })
      ).status,
    ).toBe(403)
    const antes = empurroes(t, clinica)
    // A autorização vale com o mural desligado (espera ele ligar) e vai ao hub.
    const autorizou = await call(t, 'POST', rota, familia(), { consent: true })
    expect(autorizou.status).toBe(200)
    const { enrollment } = (await autorizou.json()) as {
      enrollment: { status: string; mural: EnrollmentMuralView }
    }
    expect(enrollment.mural.on).toBe(false)
    expect(enrollment.mural.consent).toBe(true)
    expect(typeof enrollment.mural.consentAt).toBe('string')
    expect(ultimoEmpurrao(t, clinica)).toMatchObject({ muralOn: false, participants: [perfil] })
    expect(empurroes(t, clinica)).toBe(antes + 1)
    // Repetir: a data da primeira autorização fica, nada é empurrado.
    const repetiu = await call(t, 'POST', rota, familia(), { consent: true })
    const igual = (await repetiu.json()) as { enrollment: { mural: EnrollmentMuralView } }
    expect(igual.enrollment.mural.consentAt).toBe(enrollment.mural.consentAt)
    expect(empurroes(t, clinica)).toBe(antes + 1)
    // A equipe conta a família que autorizou.
    expect((await t.murals.adminView(clinica)).consents).toBe(1)
    // Tirar a autorização tira a criança da lista do hub.
    const tirou = await call(t, 'POST', rota, familia(), { consent: false })
    expect(
      ((await tirou.json()) as { enrollment: { mural: EnrollmentMuralView } }).enrollment.mural,
    ).toEqual({ on: false, consent: false, consentAt: null })
    expect(ultimoEmpurrao(t, clinica)?.participants).toEqual([])
    expect((await t.murals.adminView(clinica)).consents).toBe(0)
  })

  test('a escola não tem autorização de mural: a inscrição vem sem o bloco e o pedido é recusado', async () => {
    const t = await montar()
    await t.criar('escola', 'Colégio Araucária', { status: 'em_uso', code: 'ARAUCARIA-2026' })
    const inscricao = await t.inscrever('ARAUCARIA-2026', { grade: 'ef6' })
    await t.confirmar(inscricao)
    const lida = await call(t, 'GET', `/institutions/enrollments/${inscricao}`, familia())
    expect(((await lida.json()) as { enrollment: { mural: unknown } }).enrollment.mural).toBeNull()
    const res = await call(t, 'POST', `/institutions/enrollments/${inscricao}/mural`, familia(), {
      consent: true,
    })
    expect(res.status).toBe(409)
    expect(await codigo(res)).toBe('MURAL_CONSENT_NOT_ALLOWED')
  })

  test('encerrar a inscrição zera a autorização e tira a criança do mural da clínica', async () => {
    const t = await montar()
    const clinica = await t.criar('clinica', 'Clínica Girassol', {
      status: 'em_uso',
      code: 'GIRASSOL-2026',
    })
    const inscricao = await t.inscrever('GIRASSOL-2026')
    const perfil = await t.confirmar(inscricao)
    await t.murals.familySetConsent(inscricao, { consent: true }, { userId: FAMILIA })
    expect(ultimoEmpurrao(t, clinica)?.participants).toEqual([perfil])
    const versaoAntes = ultimoEmpurrao(t, clinica)?.version ?? 0
    const fim = await call(t, 'POST', `/institutions/enrollments/${inscricao}/end`, familia(), {})
    expect(fim.status).toBe(200)
    const { enrollment } = (await fim.json()) as { enrollment: { status: string; mural: unknown } }
    expect(enrollment).toMatchObject({ status: 'encerrada', mural: null })
    expect(t.enrollmentStore.rows.find((r) => r.id === inscricao)?.muralConsentAt).toBeNull()
    const depois = ultimoEmpurrao(t, clinica)
    expect(depois?.participants).toEqual([])
    expect((depois?.version ?? 0) > versaoAntes).toBe(true)
  })

  test('o ciclo empurra só o pendente e fora de preparando', async () => {
    const t = await montar()
    // O hub fora na criação: a escola em uso fica pendente.
    t.gateway.hubDown = true
    const escola = await t.criar('escola', 'Colégio Araucária', { status: 'em_uso' })
    t.gateway.hubDown = false
    const preparando = await t.criar('clinica', 'Clínica Nova')
    const emDia = await t.criar('parceira', 'Projeto Semear', { status: 'em_uso' })
    expect((await t.murals.adminView(emDia)).pendingSync).toBe(false)
    const antes = t.gateway.wallSyncs.length
    expect(await t.murals.runCycle()).toBe('ran')
    expect(t.gateway.wallSyncs.slice(antes).map((s) => s.institutionId)).toEqual([escola])
    expect((await t.murals.adminView(escola)).pendingSync).toBe(false)
    expect((await t.murals.adminView(preparando)).pendingSync).toBe(true)
    // Nada pendente: a volta seguinte não chama o hub.
    const depois = t.gateway.wallSyncs.length
    await t.murals.runCycle()
    expect(t.gateway.wallSyncs.length).toBe(depois)
    // Outra réplica com a trava: a volta não roda.
    t.lock.held = true
    expect(await t.murals.runCycle()).toBe('busy')
  })

  test('marca sincronizado com greatest e não perde o pedido mais novo', async () => {
    const t = await montar()
    t.gateway.hubDown = true
    const clinica = await t.criar('clinica', 'Clínica Girassol', { status: 'em_uso' })
    t.gateway.hubDown = false
    // Um pedido novo chega no meio do empurrão (a coordenação mexeu enquanto o hub respondia).
    t.gateway.beforeWallSync = async () => {
      t.staff.markMuralSync(clinica)
    }
    expect(await t.murals.syncNow(clinica)).toBe('synced')
    const estado = t.staff.mural.get(clinica)
    expect(estado?.syncedAt).not.toBeNull()
    expect((await t.murals.adminView(clinica)).pendingSync).toBe(true)
    // A volta seguinte manda a versão nova.
    const primeira = ultimoEmpurrao(t, clinica)?.version ?? 0
    await t.murals.runCycle()
    expect((ultimoEmpurrao(t, clinica)?.version ?? 0) > primeira).toBe(true)
    expect((await t.murals.adminView(clinica)).pendingSync).toBe(false)
    // Marcar com um pedido antigo nunca volta para trás.
    const sincronizado = t.staff.mural.get(clinica)?.syncedAt ?? 0
    await t.muralStore.markMuralSynced(clinica, String(primeira))
    expect(t.staff.mural.get(clinica)?.syncedAt).toBe(sincronizado)
  })

  test('o hub com a versão igual ou mais nova (applied: false) também conta como sincronizado', async () => {
    const t = await montar()
    t.gateway.hubDown = true
    const escola = await t.criar('escola', 'Colégio Araucária', { status: 'em_uso' })
    t.gateway.hubDown = false
    t.gateway.hubVersions.set(escola, Number.MAX_SAFE_INTEGER)
    expect(await t.murals.syncNow(escola)).toBe('synced')
    expect((await t.murals.adminView(escola)).pendingSync).toBe(false)
  })

  test('o hub fora deixa pendente e registra uma vez por instituição em cada volta', async () => {
    const t = await montar()
    t.gateway.hubDown = true
    const clinica = await t.criar('clinica', 'Clínica Girassol', { status: 'em_uso' })
    const escola = await t.criar('escola', 'Colégio Araucária', { status: 'em_uso' })
    // A mudança pelo espaço fica gravada e pendente; a resposta diz que ainda está sendo preparado.
    const ligou = await call(t, 'POST', `/institutions/space/${clinica}/mural`, espaco(clinica), {
      on: true,
    })
    expect(ligou.status).toBe(200)
    expect((await ligou.json()) as InstitutionMuralView).toMatchObject({
      on: true,
      pendingSync: true,
    })
    const falhasClinica = falhasDoMural(t, clinica)
    const falhasEscola = falhasDoMural(t, escola)
    await t.murals.runCycle()
    expect(falhasDoMural(t, clinica)).toBe(falhasClinica + 1)
    expect(falhasDoMural(t, escola)).toBe(falhasEscola + 1)
    // O hub antigo (sem a rota): 404, continua pendente.
    t.gateway.hubDown = false
    t.gateway.hubStatus = 404
    await t.murals.runCycle()
    expect((await t.murals.adminView(clinica)).pendingSync).toBe(true)
    expect(
      t.logger.entries.filter(
        (e) =>
          e.event === 'institutions.mural.sync_failed' &&
          (e.data as { status?: number } | undefined)?.status === 404,
      ),
    ).toHaveLength(2)
    // O hub de volta: o ciclo entrega as duas, com o estado de agora.
    t.gateway.hubStatus = null
    await t.murals.runCycle()
    expect((await t.murals.adminView(clinica)).pendingSync).toBe(false)
    expect((await t.murals.adminView(escola)).pendingSync).toBe(false)
    expect(ultimoEmpurrao(t, clinica)?.muralOn).toBe(true)
  })

  test('o ciclo: 0 desliga; ligado roda uma volta por vez e o stop espera a volta em voo', async () => {
    const logger = new RecordingLogger()
    const desligado = startMuralSyncCycle({ run: async () => {}, intervalMs: 0, logger })
    await desligado.stop()
    expect(logger.entries.map((e) => e.event)).toEqual(['institutions.mural.cycle_disabled'])
    let voltas = 0
    let terminou = false
    let soltar: () => void = () => {}
    const segura = new Promise<void>((resolve) => {
      soltar = resolve
    })
    const ciclo = startMuralSyncCycle({
      run: async () => {
        voltas += 1
        await segura
        terminou = true
      },
      intervalMs: 5,
      firstDelayMs: 1,
      logger,
    })
    await new Promise((resolve) => setTimeout(resolve, 30))
    // A primeira volta ainda segura: o temporizador não abre outra.
    expect(voltas).toBe(1)
    const parando = ciclo.stop()
    soltar()
    await parando
    expect(terminou).toBe(true)
    expect(voltas).toBe(1)
  })
})
