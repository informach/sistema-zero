import { describe, expect, test } from 'bun:test'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { InstitutionSchoolStudentsService } from '../../src/application/institution-school-students.service'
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
  const deps = { tenant: (id: string) => world.tenant(id), gateway, logger: silentLogger, clock }
  const schools = new InstitutionSchoolService(deps)
  const admin = new InstitutionSchoolAdminService({
    repo: world.staffRepository(),
    logger: silentLogger,
    clock,
  })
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
    schools,
    schoolAdmin: admin,
    students: new InstitutionSchoolStudentsService(deps),
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  const created = await staff.createInstitution({
    kind: 'escola',
    name: 'Escola A',
    slug: 'escola-a',
    contractModes: ['grade'],
    document: null,
    createdBy: EQUIPE,
  })
  if (!created) throw new Error('seed')
  const A = created.id
  await staff.updateInstitution(A, { status: 'em_uso' })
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
  const gestora = { userId: RENATA, name: 'Renata', roles: ['gestao' as const] }
  const ano = await schools.createYear(
    A,
    { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
    gestora,
  )
  const quinto = await schools.createClass(
    A,
    { schoolYearId: ano.id, name: '5º ano B', grade: 'ef5', shift: 'tarde', capacity: 1 },
    gestora,
  )
  const sexto = await schools.createClass(
    A,
    { schoolYearId: ano.id, name: '6º ano A', grade: 'ef6', shift: 'tarde', capacity: 1 },
    gestora,
  )
  const contrato = await admin.createContract(
    A,
    { seats: 20, startsOn: '2027-02-01' },
    { id: EQUIPE, name: 'Equipe' },
  )
  await admin.activate(A, contrato.id, { id: EQUIPE, name: 'Equipe' })
  return { server, world, gateway, A, ano, quinto, sexto }
}

type Server = Awaited<ReturnType<typeof montar>>['server']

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
  const json = res.headers.get('content-type')?.includes('json')
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    type: res.headers.get('content-type'),
    disposition: res.headers.get('content-disposition'),
    text,
    body: (json && text ? JSON.parse(text) : null) as Record<string, unknown> | null,
  }
}

const code = (r: { body: Record<string, unknown> | null }) =>
  (r.body?.error as { code?: string } | undefined)?.code

describe('rotas dos alunos, da planilha e da matrícula (E3)', () => {
  test('a planilha: prévia (201), reler, salvar, descartar e os erros com a frase', async () => {
    const { server, A } = await montar()
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    const csv =
      'nome;turma;nascimento\nTheo Almeida Costa;5º B;14/03/2016\nBruno Tavares;5º B;21/08/2016'
    // Sem o token interno: 401; o professor: 403; corpo fora da forma: 400 de envelope fixo.
    const semToken = await call(
      server,
      'POST',
      `${base}/imports`,
      {
        ...gestao,
        'x-internal-token': 'errado-errado-errado',
      },
      { csv },
    )
    expect(semToken.status).toBe(401)
    const prof = await call(server, 'POST', `${base}/imports`, espaco(PAULA, A, 'professor'), {
      csv,
    })
    expect([prof.status, code(prof)]).toEqual([403, 'FORBIDDEN'])
    const torto = await call(server, 'POST', `${base}/imports`, gestao, { arquivo: csv })
    expect([torto.status, code(torto)]).toEqual([400, 'VALIDATION_ERROR'])
    const ilegivel = await call(server, 'POST', `${base}/imports`, gestao, {
      csv: 'nome;turma\nAna;5A',
    })
    expect([ilegivel.status, code(ilegivel)]).toEqual([400, 'SCHOOL_INVALID'])
    expect((ilegivel.body?.error as { message: string }).message).toBe('Falta a coluna nascimento.')
    // A prévia: 201, `private, no-store`; o segundo aluno não cabe na turma (1 lugar).
    const previa = await call(server, 'POST', `${base}/imports`, gestao, {
      fileName: 'alunos.csv',
      csv,
    })
    expect([previa.status, previa.cache]).toEqual([201, 'private, no-store'])
    const batch = previa.body?.batch as { id: string; summary: Record<string, number> }
    expect(batch.summary).toMatchObject({ ok: 1, turma_cheia: 1 })
    expect(previa.body?.ignoredColumns).toEqual([])
    const relida = await call(server, 'GET', `${base}/imports/${batch.id}`, gestao)
    expect((relida.body?.batch as { status: string }).status).toBe('previa')
    expect((await call(server, 'GET', `${base}/imports/${MISSING}`, gestao)).status).toBe(404)
    const salva = await call(server, 'POST', `${base}/imports/${batch.id}/apply`, gestao)
    expect([salva.status, (salva.body?.batch as { status: string }).status]).toEqual([
      200,
      'aplicada',
    ])
    const descartar = await call(server, 'POST', `${base}/imports/${batch.id}/discard`, gestao)
    expect([descartar.status, code(descartar)]).toEqual([409, 'SCHOOL_CONFLICT'])
  })

  test('os alunos, ativar, mudar de turma, encerrar e os códigos de vaga e de turma cheia', async () => {
    const { server, world, A, quinto, sexto } = await montar()
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    const previa = await call(server, 'POST', `${base}/imports`, gestao, {
      csv: 'nome;turma;nascimento\nTheo Almeida Costa;5º B;14/03/2016\nBruno Tavares;6º A;21/08/2016',
    })
    await call(
      server,
      'POST',
      `${base}/imports/${(previa.body?.batch as { id: string }).id}/apply`,
      gestao,
    )
    const lista = await call(server, 'GET', `${base}/students`, gestao)
    expect(lista.body?.counts).toEqual({ solicitada: 2, ativa: 0, arquivada: 0 })
    const alunos = lista.body?.students as {
      fullName: string
      enrollment: { id: string; classId: string }
    }[]
    const theo = alunos.find((a) => a.fullName === 'Theo Almeida Costa')
    if (!theo) throw new Error('seed')
    const porTurma = await call(server, 'GET', `${base}/students?classId=${sexto.id}`, gestao)
    expect((porTurma.body?.students as unknown[]).length).toBe(1)
    const situacao = await call(server, 'GET', `${base}/students?status=sumida`, gestao)
    expect([situacao.status, code(situacao)]).toEqual([400, 'SCHOOL_INVALID'])
    // A turma do Bruno está cheia (1 lugar): 409 CLASS_FULL.
    const cheia = await call(
      server,
      'POST',
      `${base}/enrollments/${theo.enrollment.id}/move`,
      gestao,
      { classId: sexto.id },
    )
    expect([cheia.status, code(cheia)]).toEqual([409, 'CLASS_FULL'])
    // As vagas do contrato acabaram (20 usadas a mais): 409 SEATS_FULL.
    world.seatsUsed.set(A, 20)
    const semVaga = await call(
      server,
      'POST',
      `${base}/enrollments/${theo.enrollment.id}/activate`,
      gestao,
    )
    expect([semVaga.status, code(semVaga)]).toEqual([409, 'SEATS_FULL'])
    world.seatsUsed.set(A, 0)
    const ativa = await call(
      server,
      'POST',
      `${base}/enrollments/${theo.enrollment.id}/activate`,
      gestao,
    )
    expect((ativa.body?.student as { enrollment: { status: string } }).enrollment.status).toBe(
      'ativa',
    )
    const encerra = await call(
      server,
      'POST',
      `${base}/enrollments/${theo.enrollment.id}/end`,
      gestao,
    )
    expect(encerra.body?.student).toMatchObject({
      status: 'arquivada',
      enrollment: { status: 'encerrada', endedReason: 'saiu_da_escola', deleteAfter: '2027-03-04' },
    })
    expect((await call(server, 'POST', `${base}/enrollments/${MISSING}/end`, gestao)).status).toBe(
      404,
    )
    const semTurma = await call(
      server,
      'POST',
      `${base}/enrollments/${theo.enrollment.id}/move`,
      gestao,
      {
        classId: 'nao-e-uuid',
      },
    )
    expect([semTurma.status, code(semTurma)]).toEqual([400, 'VALIDATION_ERROR'])
    // O suporte (a equipe entrando como a pessoa) lê, mas não escreve.
    const suporte = espaco(RENATA, A, 'gestao', { 'x-auth-impersonator-id': EQUIPE })
    expect((await call(server, 'GET', `${base}/students`, suporte)).status).toBe(200)
    expect(
      (await call(server, 'POST', `${base}/enrollments/${theo.enrollment.id}/end`, suporte)).status,
    ).toBe(403)
    expect(quinto.id).not.toBe(sexto.id)
  })

  test('revisão: o corpo tem 16 KB; só a prévia da planilha aceita até 512 KB', async () => {
    const { server, A, quinto } = await montar()
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    const pedir = (path: string, body: string, comTamanho: boolean) =>
      server.handle(
        new Request(`http://local${path}`, {
          method: 'POST',
          headers: comTamanho
            ? { ...gestao, 'content-length': String(Buffer.byteLength(body, 'utf8')) }
            : gestao,
          body,
        }),
      )
    // 20 KB numa rota pequena: 413, com o tamanho dito e sem ele (contado no stream).
    const grande = JSON.stringify({ classId: quinto.id, sobra: 'x'.repeat(20 * 1024) })
    for (const comTamanho of [true, false]) {
      const res = await pedir(`${base}/enrollments/${MISSING}/move`, grande, comTamanho)
      const body = (await res.json()) as { error?: { code?: string } }
      expect({ comTamanho, status: res.status, code: body.error?.code }).toEqual({
        comTamanho,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
      })
    }
    // A prévia com uma planilha de mais de 16 KB (450 alunos) entra.
    const linhas = Array.from(
      { length: 450 },
      (_, i) => `Aluno Número ${String(i).padStart(3, '0')} da Silva Santos;5º B;14/03/2016`,
    )
    const planilha = JSON.stringify({ csv: ['nome;turma;nascimento', ...linhas].join('\n') })
    expect(Buffer.byteLength(planilha, 'utf8')).toBeGreaterThan(16 * 1024)
    for (const comTamanho of [true, false]) {
      const res = await pedir(`${base}/imports`, planilha, comTamanho)
      expect({ comTamanho, status: res.status }).toEqual({ comTamanho, status: 201 })
    }
    // Acima de 512 KB, nem a prévia.
    const enorme = JSON.stringify({ csv: 'x'.repeat(520 * 1024) })
    expect((await pedir(`${base}/imports`, enorme, true)).status).toBe(413)
    expect((await pedir(`${base}/imports`, enorme, false)).status).toBe(413)
    // O que cabe continua igual: a rota pequena com o corpo pequeno responde normalmente (404).
    const pequeno = JSON.stringify({ classId: quinto.id })
    expect((await pedir(`${base}/enrollments/${MISSING}/move`, pequeno, true)).status).toBe(404)
  })

  test('revisão: a lista dos alunos em páginas (limit e cursor na query)', async () => {
    const { server, A } = await montar()
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    const previa = await call(server, 'POST', `${base}/imports`, gestao, {
      csv: 'nome;turma;nascimento\nTheo Almeida Costa;5º B;14/03/2016\nBruno Tavares;6º A;21/08/2016',
    })
    await call(
      server,
      'POST',
      `${base}/imports/${(previa.body?.batch as { id: string }).id}/apply`,
      gestao,
    )
    const primeira = await call(server, 'GET', `${base}/students?limit=1`, gestao)
    const nomes = (r: typeof primeira) =>
      (r.body?.students as { fullName: string }[]).map((s) => s.fullName)
    expect(nomes(primeira)).toEqual(['Bruno Tavares'])
    const cursor = primeira.body?.nextCursor as string
    expect(typeof cursor).toBe('string')
    const segunda = await call(
      server,
      'GET',
      `${base}/students?limit=1&cursor=${encodeURIComponent(cursor)}`,
      gestao,
    )
    expect([nomes(segunda), segunda.body?.nextCursor]).toEqual([['Theo Almeida Costa'], null])
    const torta = await call(server, 'GET', `${base}/students?limit=999`, gestao)
    expect([torta.status, code(torta)]).toEqual([400, 'SCHOOL_INVALID'])
    const semCursor = await call(server, 'GET', `${base}/students?cursor=abc`, gestao)
    expect([semCursor.status, code(semCursor)]).toEqual([400, 'SCHOOL_INVALID'])
  })

  test('a planilha das turmas do ano sai em CSV para baixar', async () => {
    const { server, A, ano } = await montar()
    const base = `/institutions/space/${A}/school`
    const gestao = espaco(RENATA, A, 'gestao')
    const previa = await call(server, 'POST', `${base}/imports`, gestao, {
      csv: 'nome;turma;nascimento\nTheo Almeida Costa;5º B;14/03/2016',
    })
    await call(
      server,
      'POST',
      `${base}/imports/${(previa.body?.batch as { id: string }).id}/apply`,
      gestao,
    )
    const baixada = await call(server, 'GET', `${base}/years/${ano.id}/export`, gestao)
    expect(baixada.status).toBe(200)
    expect(baixada.type).toBe('text/csv; charset=utf-8')
    expect(baixada.disposition).toBe('attachment; filename="turmas-2027.csv"')
    expect(baixada.cache).toBe('private, no-store')
    expect(baixada.text).toContain('5º ano B;Theo Almeida Costa;14/03/2016;;Esperando o acesso')
    expect((await call(server, 'GET', `${base}/years/${MISSING}/export`, gestao)).status).toBe(404)
    const prof = await call(
      server,
      'GET',
      `${base}/years/${ano.id}/export`,
      espaco(PAULA, A, 'professor'),
    )
    expect(prof.status).toBe(403)
  })
})
