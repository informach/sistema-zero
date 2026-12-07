import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'
import { acceptedStaff, InMemorySchoolWorld } from '../fakes/in-memory-school'

const TOKEN = 'token-interno-de-teste-123'
const EQUIPE = '11111111-1111-4111-8111-111111111111'
const RENATA = '22222222-2222-4222-8222-000000000001'
const PAULA = '22222222-2222-4222-8222-000000000003'
const MISSING = '99999999-9999-4999-8999-999999999999'

async function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const world = new InMemorySchoolWorld(staff, store)
  const gateway = new FakeInstitutionsGateway()
  const clock = () => new Date('2026-12-04T15:00:00Z')
  const schoolStaff = world.staffRepository()
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(store, gateway),
      tenant: (id) => store.tenant(id),
      lookup: store,
      gateway,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: inMemoryEnrollments(staff, store, gateway).service,
    schools: new InstitutionSchoolService({
      tenant: (id) => world.tenant(id),
      gateway,
      logger: silentLogger,
      clock,
    }),
    schoolAdmin: new InstitutionSchoolAdminService({
      repo: schoolStaff,
      logger: silentLogger,
      clock,
    }),
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  const criar = async (slug: string) => {
    const created = await staff.createInstitution({
      kind: 'escola',
      name: `Escola ${slug}`,
      slug,
      contractModes: ['grade'],
      document: null,
      createdBy: EQUIPE,
    })
    if (!created) throw new Error('seed')
    return created.id
  }
  const A = await criar('escola-a')
  const B = await criar('escola-b')
  acceptedStaff(store, A, {
    userId: RENATA,
    email: 'renata@a.edu.br',
    name: 'Renata',
    role: 'gestao',
  })
  acceptedStaff(store, A, {
    userId: PAULA,
    email: 'paula@a.edu.br',
    name: 'Paula',
    role: 'professor',
  })
  return { server, staff, store, world, gateway, schoolStaff, A, B }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

function equipe(role = 'staff'): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': EQUIPE,
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
  }
}

/** Quem trabalha na escola: o vínculo vem no cabeçalho que a borda injeta. */
function espaco(
  userId: string,
  institutionId: string,
  role: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-institutions': `${institutionId}:escola:${role}`,
    ...extra,
  }
}

async function call(
  server: Server,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const res = await server.handle(
    new Request(`http://local${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )
  const text = await res.text()
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    body: (text ? JSON.parse(text) : null) as Record<string, unknown> | null,
  }
}

const code = (r: { body: Record<string, unknown> | null }) =>
  (r.body?.error as { code?: string } | undefined)?.code

describe('rotas da equipe para a escola (Admin)', () => {
  test('token, papel e envelope: leitura da equipe, escrita só do admin', async () => {
    const { server, A } = await montar()
    const base = `/institutions/admin/institutions/${A}`
    const { 'x-internal-token': _, ...semToken } = equipe('admin')
    expect((await call(server, 'GET', `${base}/school`, semToken)).status).toBe(401)
    expect((await call(server, 'GET', `${base}/school`, equipe('customer'))).status).toBe(403)
    const leitura = await call(server, 'GET', `${base}/school`, equipe('staff'))
    expect([leitura.status, leitura.cache]).toEqual([200, 'private, no-store'])
    expect(leitura.body).toEqual({
      school: {
        unitName: null,
        contracts: [],
        charges: [],
        steps: [],
        seatsUsed: 0,
        teachers: { active: 1, invited: 0 },
        classes: [],
      },
    })
    const contrato = { seats: 88, startsOn: '2027-02-01', endsOn: '2027-12-31' }
    expect(
      (await call(server, 'POST', `${base}/contracts`, equipe('staff'), contrato)).status,
    ).toBe(403)
    const criado = await call(server, 'POST', `${base}/contracts`, equipe('admin'), contrato)
    expect(criado.status).toBe(201)
    const id = (criado.body?.contract as { id: string }).id
    expect(criado.body?.contract).toMatchObject({ status: 'rascunho', seats: 88 })
    const invalido = await call(server, 'POST', `${base}/contracts`, equipe('admin'), {
      ...contrato,
      seats: 10,
    })
    expect([invalido.status, code(invalido)]).toEqual([400, 'SCHOOL_INVALID'])
    expect(
      code(await call(server, 'POST', `${base}/contracts`, equipe('admin'), { seats: 'muitas' })),
    ).toBe('VALIDATION_ERROR')
    const ativo = await call(server, 'POST', `${base}/contracts/${id}/activate`, equipe('admin'))
    expect((ativo.body?.contract as { status: string }).status).toBe('ativo')
    const outro = await call(server, 'POST', `${base}/contracts`, equipe('admin'), contrato)
    const outroId = (outro.body?.contract as { id: string }).id
    const conflito = await call(
      server,
      'POST',
      `${base}/contracts/${outroId}/activate`,
      equipe('admin'),
    )
    expect([conflito.status, code(conflito)]).toEqual([409, 'SCHOOL_CONFLICT'])
    // O rascunho não se encerra: se descarta (só o admin). O ativo não se descarta.
    const encerrarRascunho = await call(
      server,
      'POST',
      `${base}/contracts/${outroId}/end`,
      equipe('admin'),
    )
    expect([encerrarRascunho.status, code(encerrarRascunho)]).toEqual([409, 'SCHOOL_CONFLICT'])
    expect(
      (await call(server, 'DELETE', `${base}/contracts/${outroId}`, equipe('staff'))).status,
    ).toBe(403)
    const descartado = await call(server, 'DELETE', `${base}/contracts/${outroId}`, equipe('admin'))
    expect([descartado.status, descartado.body]).toEqual([200, { deleted: true }])
    const deNovo = await call(server, 'DELETE', `${base}/contracts/${outroId}`, equipe('admin'))
    expect([deNovo.status, code(deNovo)]).toEqual([404, 'SCHOOL_NOT_FOUND'])
    const ativoNao = await call(server, 'DELETE', `${base}/contracts/${id}`, equipe('admin'))
    expect([ativoNao.status, code(ativoNao)]).toEqual([409, 'SCHOOL_CONFLICT'])
    const sumido = await call(server, 'POST', `${base}/contracts/${MISSING}/end`, equipe('admin'))
    expect([sumido.status, code(sumido)]).toEqual([404, 'SCHOOL_NOT_FOUND'])
    expect(
      code(
        await call(server, 'GET', `/institutions/admin/institutions/${MISSING}/school`, equipe()),
      ),
    ).toBe('INSTITUTION_NOT_FOUND')
  })

  test('cobrança, Pix, nota, pagar e cancelar; passos da implantação; o nome da unidade', async () => {
    const { server, A } = await montar()
    const base = `/institutions/admin/institutions/${A}`
    const admin = equipe('admin')
    const criado = await call(server, 'POST', `${base}/contracts`, admin, {
      seats: 20,
      startsOn: '2027-02-01',
    })
    const id = (criado.body?.contract as { id: string }).id
    await call(server, 'POST', `${base}/contracts/${id}/activate`, admin)
    const aviso = await call(server, 'POST', `${base}/contracts/${id}/notice`, admin, {
      noticeOn: '2027-03-01',
    })
    expect(aviso.body?.contract).toMatchObject({ status: 'em_aviso', endsOn: '2027-05-30' })
    const modulos = await call(server, 'PUT', `${base}/contracts/${id}/modules`, admin, {
      modules: [{ module: 'biblioteca_escolar', allClasses: true }],
    })
    expect(modulos.body).toEqual({
      modules: [{ module: 'biblioteca_escolar', allClasses: true, classIds: [] }],
    })
    // As Oficinas entram no mesmo PUT, com os limites; a régua do Core recusa o que passa do teto.
    const limites = {
      educatorsPerUnit: 3,
      simultaneousRooms: 1,
      formats: ['onsite'],
      studentsPerEncounter: 40,
      endsOn: null,
    }
    const oficinas = await call(server, 'PUT', `${base}/contracts/${id}/modules`, admin, {
      modules: [
        { module: 'biblioteca_escolar', allClasses: true },
        { module: 'oficinas', allClasses: true, workshopLimits: limites },
      ],
    })
    expect(oficinas.body).toEqual({
      modules: [
        { module: 'biblioteca_escolar', allClasses: true, classIds: [] },
        { module: 'oficinas', allClasses: true, classIds: [], workshopLimits: limites },
      ],
    })
    const demais = await call(server, 'PUT', `${base}/contracts/${id}/modules`, admin, {
      modules: [
        {
          module: 'oficinas',
          allClasses: true,
          workshopLimits: { ...limites, educatorsPerUnit: 5 },
        },
      ],
    })
    expect(demais.status).toBe(400)
    const cobranca = await call(server, 'POST', `${base}/contracts/${id}/charges`, admin, {
      kind: 'mensal',
      month: '2027-03',
    })
    expect(cobranca.status).toBe(201)
    const chargeId = (cobranca.body?.charge as { id: string; amountCents: number }).id
    expect((cobranca.body?.charge as { amountCents: number }).amountCents).toBe(20 * 14_900)
    const pix = await call(server, 'PATCH', `${base}/charges/${chargeId}`, admin, {
      pixText: 'PIX',
      invoiceStorageKey: 'notas/a/2027-03.pdf',
    })
    expect(pix.body?.charge).toMatchObject({
      pixText: 'PIX',
      invoiceStorageKey: 'notas/a/2027-03.pdf',
    })
    // G (revisão): a nota é um PDF; outra extensão dá 400 com a frase.
    const naoPdf = await call(server, 'PATCH', `${base}/charges/${chargeId}`, admin, {
      invoiceStorageKey: 'notas/a/2027-03.png',
    })
    expect([
      naoPdf.status,
      code(naoPdf),
      (naoPdf.body?.error as { message: string }).message,
    ]).toEqual([400, 'SCHOOL_INVALID', 'A nota fiscal precisa ser um arquivo PDF.'])
    const paga = await call(server, 'POST', `${base}/charges/${chargeId}/paid`, admin)
    expect((paga.body?.charge as { status: string }).status).toBe('paga')
    const cancelar = await call(server, 'POST', `${base}/charges/${chargeId}/cancel`, admin)
    expect([cancelar.status, code(cancelar)]).toEqual([409, 'SCHOOL_CONFLICT'])
    const passo = await call(server, 'POST', `${base}/contracts/${id}/steps`, admin, {
      kind: 'passo',
      title: 'Criar as turmas',
    })
    expect(passo.status).toBe(201)
    const stepId = (passo.body?.step as { id: string }).id
    const feito = await call(server, 'PATCH', `${base}/steps/${stepId}`, admin, { done: true })
    expect((feito.body?.step as { doneAt: string | null }).doneAt).not.toBeNull()
    expect((await call(server, 'DELETE', `${base}/steps/${stepId}`, equipe('staff'))).status).toBe(
      403,
    )
    expect((await call(server, 'DELETE', `${base}/steps/${stepId}`, admin)).body).toEqual({
      deleted: true,
    })
    // O nome da unidade, pelo PATCH de sempre.
    const unidade = await call(server, 'PATCH', base, admin, { unitName: '  Unidade Centro ' })
    expect((unidade.body?.institution as { unitName: string }).unitName).toBe('Unidade Centro')
    const curto = await call(server, 'PATCH', base, admin, { unitName: 'X' })
    expect(code(curto)).toBe('INSTITUTION_INVALID')
  })

  test('G (revisão): a lista da equipe traz o resumo de cada escola numa leitura só', async () => {
    const { server, staff, schoolStaff, A, B } = await montar()
    const antiga = await staff.createInstitution({
      kind: 'clinica',
      name: 'Clínica Antiga',
      slug: 'clinica-antiga',
      contractModes: ['codigo'],
      document: null,
      createdBy: EQUIPE,
    })
    if (!antiga) throw new Error('seed')
    const base = `/institutions/admin/institutions/${A}`
    const criado = await call(server, 'POST', `${base}/contracts`, equipe('admin'), {
      seats: 20,
      startsOn: '2027-02-01',
    })
    const id = (criado.body?.contract as { id: string }).id
    await call(server, 'POST', `${base}/contracts/${id}/activate`, equipe('admin'))
    await call(server, 'POST', `${base}/contracts/${id}/charges`, equipe('admin'), {
      kind: 'mensal',
      month: '2027-03',
    })
    const antes = schoolStaff.summaryReads
    const lista = await call(server, 'GET', '/institutions/admin/institutions', equipe('staff'))
    expect(lista.status).toBe(200)
    expect(schoolStaff.summaryReads - antes).toBe(1)
    const items = lista.body?.items as { id: string; kind: string; school: unknown }[]
    const resumo = new Map(items.map((item) => [item.id, item.school]))
    expect(resumo.get(A)).toEqual({
      contractStatus: 'ativo',
      seats: 20,
      seatsUsed: 0,
      openCharges: 1,
      openChargesCents: 20 * 14_900,
      overdueCharges: 0,
    })
    expect(resumo.get(B)).toEqual({
      contractStatus: null,
      seats: null,
      seatsUsed: 0,
      openCharges: 0,
      openChargesCents: 0,
      overdueCharges: 0,
    })
    // A clínica antiga fica na lista (o filtro lê o histórico), sem resumo de escola.
    expect(resumo.get(antiga.id)).toBeNull()
    const escolas = await call(
      server,
      'GET',
      '/institutions/admin/institutions?kind=escola',
      equipe('staff'),
    )
    expect((escolas.body?.items as { id: string }[]).map((item) => item.id).sort()).toEqual(
      [A, B].sort(),
    )
    expect(schoolStaff.summaryReads - antes).toBe(2)
  })

  test('o convite do quinto professor dá 409 TEACHER_LIMIT', async () => {
    const { server, A } = await montar()
    const base = `/institutions/admin/institutions/${A}/invitations`
    for (const n of [2, 3, 4])
      expect(
        (
          await call(server, 'POST', base, equipe('admin'), {
            email: `p${n}@a.edu.br`,
            role: 'professor',
          })
        ).status,
      ).toBe(201)
    const recusa = await call(server, 'POST', base, equipe('admin'), {
      email: 'p5@a.edu.br',
      role: 'professor',
    })
    expect([recusa.status, code(recusa)]).toEqual([409, 'TEACHER_LIMIT'])
  })
})

describe('rotas do espaço da escola', () => {
  test('o vínculo de escola do cabeçalho, a sessão e o suporte', async () => {
    const { server, A, B } = await montar()
    const base = `/institutions/space/${A}/school`
    const { 'x-internal-token': _, ...semToken } = espaco(RENATA, A, 'gestao')
    expect((await call(server, 'GET', base, semToken)).status).toBe(401)
    const ok = await call(server, 'GET', base, espaco(RENATA, A, 'gestao'))
    expect([ok.status, ok.cache]).toEqual([200, 'private, no-store'])
    expect(ok.body?.school).toMatchObject({ role: 'gestao', activeYear: null })
    // O vínculo de outra escola, de clínica, de aluno, a sessão de perfil e o Kids: 403.
    for (const headers of [
      espaco(RENATA, B, 'gestao'),
      { ...espaco(RENATA, A, 'gestao'), 'x-auth-institutions': `${A}:clinica:coordenacao` },
      { ...espaco(RENATA, A, 'gestao'), 'x-auth-institutions': `${A}:escola:aluno` },
      espaco(RENATA, A, 'gestao', { 'x-auth-account-id': RENATA }),
      espaco(RENATA, A, 'gestao', { 'x-auth-kids-context': 'student' }),
    ])
      expect((await call(server, 'GET', base, headers)).status).toBe(403)
    // O vínculo diz gestão, mas o convite aceito no banco não existe: 403.
    expect((await call(server, 'GET', base, espaco(PAULA, A, 'gestao'))).status).toBe(403)
    // Com os dois vínculos no cabeçalho (gestão e professora), vale o mais alto ainda aceito no
    // banco: a professora entra como professora, sem o 403 da gestão que não existe.
    const doisVinculos = {
      ...espaco(PAULA, A, 'gestao'),
      'x-auth-institutions': `${A}:escola:gestao,${A}:escola:professor`,
    }
    const comoProfessora = await call(server, 'GET', base, doisVinculos)
    expect([comoProfessora.status, (comoProfessora.body?.school as { role: string }).role]).toEqual(
      [200, 'professor'],
    )
    expect((await call(server, 'GET', `${base}/contract`, doisVinculos)).status).toBe(403)
    // O suporte lê, mas não escreve.
    const suporte = espaco(RENATA, A, 'gestao', { 'x-auth-impersonator-id': EQUIPE })
    expect((await call(server, 'GET', `${base}/years`, suporte)).status).toBe(200)
    expect(
      (
        await call(server, 'POST', `${base}/years`, suporte, {
          label: '2027',
          startsOn: '2027-02-01',
          endsOn: '2027-12-15',
        })
      ).status,
    ).toBe(403)
    const torto = await call(
      server,
      'GET',
      '/institutions/space/nao-e-uuid/school',
      espaco(RENATA, A, 'gestao'),
    )
    expect([torto.status, code(torto)]).toEqual([400, 'VALIDATION_ERROR'])
  })

  test('o ano, a turma, quem dá aula e as turmas do professor', async () => {
    const { server, A, gateway } = await montar()
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    const professor = espaco(PAULA, A, 'professor')
    const ano = await call(server, 'POST', `${base}/years`, gestao, {
      label: '2027',
      startsOn: '2027-02-01',
      endsOn: '2027-12-15',
      status: 'ativo',
    })
    expect(ano.status).toBe(201)
    const yearId = (ano.body?.year as { id: string }).id
    expect(gateway.linkChecks.at(-1)).toEqual({ userId: RENATA, institutionId: A, role: 'gestao' })
    const turma = await call(server, 'POST', `${base}/classes`, gestao, {
      schoolYearId: yearId,
      name: '6º A',
      grade: 'ef6',
      shift: 'tarde',
    })
    expect(turma.status).toBe(201)
    const classId = (turma.body?.class as { id: string }).id
    expect(turma.body?.class).toMatchObject({ capacity: 40, zappy: 'em_aula', students: 0 })
    const grande = await call(server, 'PATCH', `${base}/classes/${classId}`, gestao, {
      capacity: 41,
    })
    expect([grande.status, code(grande)]).toEqual([400, 'SCHOOL_INVALID'])
    // Proteção do menor (07/12): o 6º ano sugere Inventor; Visionário (duas acima) tem código próprio.
    const alta = await call(server, 'PATCH', `${base}/classes/${classId}`, gestao, {
      ageBand: 'visionario',
    })
    expect([alta.status, code(alta), (alta.body?.error as { message?: string })?.message]).toEqual([
      400,
      'SCHOOL_CLASS_AGE_BAND_TOO_HIGH',
      'Neste ano escolar (6º ano), a faixa da turma vai até Arquiteto: no máximo uma acima da sugerida (Inventor).',
    ])
    const comPaula = await call(
      server,
      'PUT',
      `${base}/classes/${classId}/teachers/${PAULA}`,
      gestao,
    )
    expect((comPaula.body?.class as { teachers: unknown[] }).teachers).toEqual([
      { userId: PAULA, name: 'Paula', role: 'professor', active: true },
    ])
    const ninguem = await call(
      server,
      'PUT',
      `${base}/classes/${classId}/teachers/${MISSING}`,
      gestao,
    )
    expect([ninguem.status, code(ninguem)]).toEqual([404, 'SCHOOL_NOT_FOUND'])
    // O professor: só as turmas dele; a lista de turmas e o contrato são da gestão.
    expect((await call(server, 'GET', `${base}/classes`, professor)).status).toBe(403)
    expect((await call(server, 'GET', `${base}/contract`, professor)).status).toBe(403)
    const minhas = await call(server, 'GET', `${base}/my-classes`, professor)
    // A3: a vista inteira da turma (a regra do Zappy e a Biblioteca Escolar), mais o ano letivo.
    expect(minhas.body).toMatchObject({
      classes: [
        {
          id: classId,
          schoolYearId: yearId,
          schoolYearLabel: '2027',
          name: '6º A',
          grade: 'ef6',
          shift: 'tarde',
          students: 0,
          status: 'ativa',
          zappy: 'em_aula',
          libraryCovered: false,
        },
      ],
    })
    const filtradas = await call(server, 'GET', `${base}/classes?yearId=${yearId}`, gestao)
    expect((filtradas.body?.classes as unknown[]).length).toBe(1)
    const tirada = await call(
      server,
      'DELETE',
      `${base}/classes/${classId}/teachers/${PAULA}`,
      gestao,
    )
    expect((tirada.body?.class as { teachers: unknown[] }).teachers).toEqual([])
    const fechada = await call(server, 'POST', `${base}/classes/${classId}/close`, gestao)
    expect((fechada.body?.class as { status: string }).status).toBe('encerrada')
    const fechar = await call(server, 'PATCH', `${base}/years/${yearId}`, gestao, {
      status: 'encerrado',
    })
    expect((fechar.body?.year as { status: string }).status).toBe('encerrado')
    const naoVolta = await call(server, 'PATCH', `${base}/years/${yearId}`, gestao, {
      status: 'ativo',
    })
    expect([naoVolta.status, code(naoVolta)]).toEqual([409, 'SCHOOL_CONFLICT'])
    // O vínculo encerrado no auth: a escrita dá 403; o auth fora, 502.
    gateway.linkActive = false
    expect(
      (
        await call(server, 'POST', `${base}/years`, gestao, {
          label: '2028',
          startsOn: '2028-02-01',
          endsOn: '2028-12-15',
        })
      ).status,
    ).toBe(403)
    gateway.linkActive = true
    gateway.down = true
    const fora = await call(server, 'POST', `${base}/years`, gestao, {
      label: '2028',
      startsOn: '2028-02-01',
      endsOn: '2028-12-15',
    })
    expect([fora.status, code(fora)]).toEqual([502, 'UPSTREAM_ERROR'])
  })

  test('o contrato, as cobranças e a implantação para a gestão', async () => {
    const { server, staff, A } = await montar()
    const admin = equipe('admin')
    const adminBase = `/institutions/admin/institutions/${A}`
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    expect((await call(server, 'GET', `${base}/contract`, gestao)).body).toEqual({ contract: null })
    const criado = await call(server, 'POST', `${adminBase}/contracts`, admin, {
      seats: 20,
      startsOn: '2027-02-01',
    })
    const id = (criado.body?.contract as { id: string }).id
    await call(server, 'POST', `${adminBase}/contracts/${id}/activate`, admin)
    await call(server, 'POST', `${adminBase}/contracts/${id}/charges`, admin, {
      kind: 'implantacao',
      pixText: 'PIX-IMPL',
    })
    await call(server, 'POST', `${adminBase}/contracts/${id}/steps`, admin, {
      kind: 'encontro',
      title: 'Formação da equipe',
      scheduledAt: '2027-01-27T17:00:00.000Z',
    })
    const contrato = await call(server, 'GET', `${base}/contract`, gestao)
    expect(contrato.body?.contract).toMatchObject({
      seats: 20,
      seatsUsed: 0,
      seatsFree: 20,
      teachersActive: 1,
      maxTeachers: 4,
      monthly: { totalCents: 20 * 14_900 },
    })
    const cobrancas = await call(server, 'GET', `${base}/charges`, gestao)
    expect(cobrancas.body?.charges).toEqual([
      expect.objectContaining({
        kind: 'implantacao',
        pixText: 'PIX-IMPL',
        invoiceAvailable: false,
      }),
    ])
    const implantacao = await call(server, 'GET', `${base}/implantation`, gestao)
    expect(implantacao.body).toMatchObject({ done: 0, total: 1 })
    // Pausada: lê, mas não muda as turmas (409 INSTITUTION_UNAVAILABLE).
    await staff.updateInstitution(A, { status: 'pausada' })
    const pausada = await call(server, 'POST', `${base}/years`, gestao, {
      label: '2027',
      startsOn: '2027-02-01',
      endsOn: '2027-12-15',
    })
    expect([pausada.status, code(pausada)]).toEqual([409, 'INSTITUTION_UNAVAILABLE'])
  })
})
