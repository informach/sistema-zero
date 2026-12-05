import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { InstitutionSchoolStudentsService } from '../../src/application/institution-school-students.service'
import {
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  SchoolUnavailableError,
} from '../../src/domain/school'
import { SchoolCapacityError } from '../../src/domain/school-students'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { acceptedStaff, InMemorySchoolWorld } from '../fakes/in-memory-school'

const EQUIPE = { id: '11111111-1111-4111-8111-111111111111', name: 'Júlio da Equipe' }
const pessoa = (n: number) => `22222222-2222-4222-8222-${String(n).padStart(12, '0')}`
const RENATA = pessoa(1) // gestão de A
const CARLA = pessoa(2) // coordenação de A
const PAULA = pessoa(3) // professora de A
const SERGIO = pessoa(7) // gestão de B

const gestao: SchoolActor = { userId: RENATA, name: 'Renata', roles: ['gestao'] }
const coordenacao: SchoolActor = { userId: CARLA, name: 'Carla', roles: ['coordenacao'] }
const professora: SchoolActor = { userId: PAULA, name: 'Paula', roles: ['professor'] }
const gestaoB: SchoolActor = { userId: SERGIO, name: 'Sérgio', roles: ['gestao'] }

const CABECALHO = 'nome;turma;nascimento;e-mail do responsável'

function planilha(...linhas: string[]): string {
  return [CABECALHO, ...linhas].join('\n')
}

async function falha(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn()
  } catch (error) {
    return error
  }
  throw new Error('deveria ter falhado')
}

async function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const world = new InMemorySchoolWorld(staff, store)
  const gateway = new FakeInstitutionsGateway()
  const clock = { now: new Date('2026-12-04T15:00:00Z') }
  // A data da planilha enviada é a do relógio do serviço (o `created_at` do banco é o de agora).
  world.clock = () => clock.now
  const deps = {
    tenant: (id: string) => world.tenant(id),
    gateway,
    logger: silentLogger,
    clock: () => clock.now,
    staff: world.staffRepository(),
  }
  const schools = new InstitutionSchoolService(deps)
  const students = new InstitutionSchoolStudentsService(deps)
  const admin = new InstitutionSchoolAdminService({
    repo: world.staffRepository(),
    logger: silentLogger,
    clock: () => clock.now,
  })
  const criar = async (name: string, slug: string) => {
    const created = await staff.createInstitution({
      kind: 'escola',
      name,
      slug,
      contractModes: ['grade'],
      document: null,
      createdBy: EQUIPE.id,
    })
    if (!created) throw new Error('seed')
    await staff.updateInstitution(created.id, { status: 'em_uso' })
    return created.id
  }
  const A = await criar('Escola Ipê Amarelo', 'escola-ipe-amarelo')
  const B = await criar('Colégio Jacarandá', 'colegio-jacaranda')
  for (const [institutionId, userId, role, name] of [
    [A, RENATA, 'gestao', 'Renata Souza'],
    [A, CARLA, 'coordenacao', 'Carla Mendes'],
    [A, PAULA, 'professor', 'Paula Ribeiro'],
    [B, SERGIO, 'gestao', 'Sérgio'],
  ] as const)
    acceptedStaff(store, institutionId, {
      userId,
      role,
      name,
      email: `${name.split(' ')[0]?.toLowerCase()}@escola.edu.br`,
    })
  // O ano de 2027 em andamento, com o 5º ano B (até 40) e o 6º ano A (até 3), e um contrato de 20.
  const ano = await schools.createYear(
    A,
    { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
    gestao,
  )
  const quinto = await schools.createClass(
    A,
    { schoolYearId: ano.id, name: '5º ano B', grade: 'ef5', shift: 'tarde' },
    gestao,
  )
  const sexto = await schools.createClass(
    A,
    { schoolYearId: ano.id, name: '6º ano A', grade: 'ef6', shift: 'tarde', capacity: 3 },
    gestao,
  )
  const contrato = await admin.createContract(A, { seats: 20, startsOn: '2027-02-01' }, EQUIPE)
  await admin.activate(A, contrato.id, EQUIPE)
  world.locks.length = 0
  return { staff, store, world, gateway, clock, schools, students, admin, A, B, ano, quinto, sexto }
}

type Ctx = Awaited<ReturnType<typeof montar>>

/** Envia e salva a planilha; devolve os alunos com matrícula aberta. */
async function importar(ctx: Ctx, csv: string) {
  const { batch } = await ctx.students.preview(ctx.A, { fileName: 'alunos.csv', csv }, gestao)
  await ctx.students.apply(ctx.A, batch.id, gestao)
  return (await ctx.students.students(ctx.A, gestao)).students
}

describe('a planilha da secretaria (G8)', () => {
  test('a prévia diz o que vai acontecer com cada linha e as vagas depois de salvar', async () => {
    const ctx = await montar()
    const { students, world, A, quinto, sexto } = ctx
    // Faltam 3 vagas no contrato (17 ativas a mais), e o 6º A tem 3 lugares.
    world.seatsUsed.set(A, 17)
    const { batch, ignoredColumns } = await students.preview(
      A,
      {
        fileName: 'C:\\Users\\secretaria\\alunos-2027.csv',
        csv: [
          'Nome;Turma;Nascimento;E-mail do responsável;Telefone',
          'Theo Almeida Costa;5º B;14/03/2016;Mariana.Costa@email.com;11 9999-0000',
          'Sofia Almeida Costa;5o B;09/07/2017;mariana.costa@email.com;',
          'Caio Nunes;5º B;31/02/2016;renato@email.com;',
          'THEO ALMEIDA COSTA;5º B;14/03/2016;;',
          'Bruno Tavares;7º A;21/08/2016;;',
          'Lucas Prado;6º A;30/01/2015;ana.prado@email.com;',
          'Yasmin Rocha;6º A;11/05/2015;;',
        ].join('\r\n'),
      },
      coordenacao,
    )
    expect(ignoredColumns).toEqual(['Telefone'])
    expect(batch).toMatchObject({
      status: 'previa',
      fileName: 'alunos-2027.csv',
      rowCount: 7,
      schoolYearId: ctx.ano.id,
      appliedAt: null,
      summary: {
        ok: 3,
        erro: 1,
        duplicada: 1,
        ja_existe: 0,
        turma_nao_existe: 1,
        turma_cheia: 0,
        sem_vaga: 1,
      },
      // As 17 a mais e as 3 que entram: o contrato fica cheio.
      seats: { contracted: 20, used: 17, reserved: 3, free: 0 },
    })
    expect(batch.rows.map((r) => [r.line, r.outcome, r.message])).toEqual([
      [2, 'ok', 'Entra na turma 5º ano B.'],
      [3, 'ok', 'Entra na turma 5º ano B.'],
      [4, 'erro', 'Data de nascimento inválida. Use dd/mm/aaaa.'],
      [5, 'duplicada', 'Repete a linha 2.'],
      [
        6,
        'turma_nao_existe',
        'Não existe a turma "7º A" no ano letivo 2027. Crie a turma ou corrija o nome.',
      ],
      [7, 'ok', 'Entra na turma 6º ano A.'],
      [
        8,
        'sem_vaga',
        'As vagas do contrato acabaram. Para mais alunos, encerre uma matrícula ou peça vagas em Contrato e vagas.',
      ],
    ])
    expect(batch.rows[0]).toMatchObject({
      fullName: 'Theo Almeida Costa',
      className: '5º B',
      birthDate: '2016-03-14',
      guardianEmail: 'mariana.costa@email.com',
      classId: quinto.id,
      registrationId: null,
    })
    expect(batch.rows[2]).toMatchObject({ birthDate: null, birthDateText: '31/02/2016' })
    expect(batch.rows[5]?.classId).toBe(sexto.id)
    // Nada entrou na escola ainda.
    expect(world.state.registrations).toEqual([])
    expect(world.state.enrollments).toEqual([])
    // A gestão relê a prévia; a outra escola não acha.
    expect((await students.batch(A, batch.id, gestao)).batch.summary.ok).toBe(3)
    expect(await falha(() => students.batch(ctx.B, batch.id, gestaoB))).toBeInstanceOf(
      SchoolNotFoundError,
    )
  })

  test('a turma cheia e a turma escolhida pelo nome exato quando o "sem acento" empata', async () => {
    const ctx = await montar()
    const { students, schools, A, ano } = ctx
    const sextoB = await schools.createClass(
      A,
      { schoolYearId: ano.id, name: '6º B', grade: 'ef6', shift: 'manha' },
      gestao,
    )
    await schools.createClass(
      A,
      { schoolYearId: ano.id, name: '6 B', grade: 'ef6', shift: 'noite' },
      gestao,
    )
    const { batch } = await students.preview(
      A,
      {
        csv: planilha(
          'Ana Lima;6º A;01/01/2015;',
          'Bia Lima;6º A;02/01/2015;',
          'Cris Lima;6º A;03/01/2015;',
          'Duda Lima;6º A;04/01/2015;',
          'Eli Lima;6º B;05/01/2015;',
          'Fábio Lima;6B;06/01/2015;',
        ),
      },
      gestao,
    )
    expect(batch.fileName).toBe('planilha.csv')
    expect(batch.rows.map((r) => [r.outcome, r.message])).toEqual([
      ['ok', 'Entra na turma 6º ano A.'],
      ['ok', 'Entra na turma 6º ano A.'],
      ['ok', 'Entra na turma 6º ano A.'],
      ['turma_cheia', 'A turma 6º ano A já tem os 3 alunos que cabem.'],
      ['ok', 'Entra na turma 6º B.'],
      ['erro', 'Mais de uma turma combina com "6B". Use o nome exato da turma.'],
    ])
    expect(batch.rows[4]?.classId).toBe(sextoB.id)
  })

  test('salvar cria o cadastro e a matrícula solicitada; salvar de novo e reenviar não duplicam', async () => {
    const ctx = await montar()
    const { students, schools, world, A, ano } = ctx
    const csv = planilha(
      'Theo Almeida Costa;5º B;14/03/2016;mariana.costa@email.com',
      'Bruno Tavares;7º A;21/08/2016;',
      'Caio Nunes;5º B;31/02/2016;',
    )
    const { batch } = await students.preview(A, { fileName: 'alunos.csv', csv }, gestao)
    expect(batch.summary).toMatchObject({ ok: 1, turma_nao_existe: 1, erro: 1 })
    // Depois da prévia, a escola cria a turma que faltava: salvar decide de novo e o Bruno entra.
    const setimo = await schools.createClass(
      A,
      { schoolYearId: ano.id, name: '7º A', grade: 'ef7', shift: 'manha' },
      gestao,
    )
    world.locks.length = 0
    const salvo = (await students.apply(A, batch.id, coordenacao)).batch
    // A trava das vagas, as prévias esquecidas (`skip locked`, ninguém espera), a linha da planilha,
    // o ano e as turmas do ano, nesta ordem.
    expect(world.locks).toEqual([
      'seats',
      'previews:expire',
      `batch:update:${batch.id}`,
      `year:share:${ano.id}`,
      `classes:share:${ano.id}`,
    ])
    expect(salvo).toMatchObject({
      status: 'aplicada',
      appliedAt: ctx.clock.now.toISOString(),
      summary: { ok: 2, turma_nao_existe: 0, erro: 1 },
      seats: { contracted: 20, used: 0, reserved: 2, free: 18 },
    })
    // Depois de salvar, as linhas guardam só o resultado (os dados ficam no cadastro).
    for (const row of salvo.rows)
      expect([row.fullName, row.className, row.birthDate, row.guardianEmail]).toEqual([
        null,
        null,
        null,
        null,
      ])
    expect(salvo.rows[1]).toMatchObject({ outcome: 'ok', classId: setimo.id })
    const alunos = (await students.students(A, gestao)).students
    expect(
      alunos.map((s) => [s.fullName, s.status, s.enrollment?.className, s.enrollment?.status]),
    ).toEqual([
      ['Bruno Tavares', 'matriculada', '7º A', 'solicitada'],
      ['Theo Almeida Costa', 'matriculada', '5º ano B', 'solicitada'],
    ])
    expect(alunos[1]).toMatchObject({
      birthDate: '2016-03-14',
      guardianEmail: 'mariana.costa@email.com',
    })
    // Salvar de novo devolve a mesma planilha; nada duplica.
    const deNovo = (await students.apply(A, batch.id, gestao)).batch
    expect(deNovo.summary.ok).toBe(2)
    expect(world.state.enrollments).toHaveLength(2)
    // A mesma planilha (corrigida) enviada de novo: quem já está diz "já está"; o Caio entra.
    const corrigida = await students.preview(
      A,
      {
        csv: planilha(
          'Theo Almeida Costa;5º B;14/03/2016;',
          'bruno tavares;5º B;21/08/2016;',
          'Caio Nunes;5º B;28/02/2016;',
        ),
      },
      gestao,
    )
    expect(corrigida.batch.rows.map((r) => [r.outcome, r.message])).toEqual([
      ['ja_existe', 'Já está nesta turma.'],
      ['ja_existe', 'Já está na turma 7º A. Para trocar, use Mudar de turma.'],
      ['ok', 'Entra na turma 5º ano B.'],
    ])
    await students.apply(A, corrigida.batch.id, gestao)
    expect(world.state.registrations).toHaveLength(3)
    expect(world.state.enrollments).toHaveLength(3)
  })

  test('descartar tira os dados das linhas; a descartada não salva e a salva não descarta', async () => {
    const ctx = await montar()
    const { students, world, A } = ctx
    const { batch } = await students.preview(
      A,
      { csv: planilha('Theo Almeida Costa;5º B;14/03/2016;') },
      gestao,
    )
    const descartada = (await students.discard(A, batch.id, gestao)).batch
    expect(descartada.status).toBe('descartada')
    expect(descartada.rows[0]).toMatchObject({ line: 2, outcome: 'ok', fullName: null })
    expect((await students.discard(A, batch.id, gestao)).batch.status).toBe('descartada')
    const erro = await falha(() => students.apply(A, batch.id, gestao))
    expect(erro).toBeInstanceOf(SchoolConflictError)
    expect((erro as Error).message).toContain('descartada')
    expect(world.state.registrations).toEqual([])
    const outra = await students.preview(
      A,
      { csv: planilha('Theo Almeida Costa;5º B;14/03/2016;') },
      gestao,
    )
    await students.apply(A, outra.batch.id, gestao)
    expect(await falha(() => students.discard(A, outra.batch.id, gestao))).toBeInstanceOf(
      SchoolConflictError,
    )
  })

  test('revisão: duas linhas que acham o mesmo cadastro não ficam as duas prontas para entrar', async () => {
    const ctx = await montar()
    const { students, world, A } = ctx
    const COM_NUMERO = 'nome;turma;nascimento;e-mail do responsável;matrícula'
    // O Theo entrou sem número e saiu; a Ana entrou com o número 5 e saiu.
    const antes = await importar(
      ctx,
      [COM_NUMERO, 'Theo Almeida Costa;5º B;14/03/2016;;', 'Ana Lima;5º B;01/01/2016;;5'].join(
        '\n',
      ),
    )
    for (const aluno of antes) await students.end(A, aluno.enrollment?.id ?? '', gestao)
    const theo = antes.find((s) => s.fullName === 'Theo Almeida Costa')
    const ana = antes.find((s) => s.fullName === 'Ana Lima')
    if (!theo || !ana) throw new Error('A importação inicial precisa criar os dois alunos.')
    // Dois números diferentes para o Theo (cadastrado sem número): os dois achariam o mesmo cadastro
    // pelo nome. A Ana pelo número (com outro nome) e pelo nome (sem número): o mesmo cadastro.
    const { batch } = await students.preview(
      A,
      {
        csv: [
          COM_NUMERO,
          'Theo Almeida Costa;5º B;14/03/2016;;101',
          'Theo Almeida Costa;5º B;14/03/2016;;102',
          'Ana Maria Lima;5º B;01/01/2016;;5',
          'Ana Lima;5º B;01/01/2016;;',
        ].join('\n'),
      },
      gestao,
    )
    expect(batch.rows.map((r) => [r.line, r.outcome, r.registrationId])).toEqual([
      [2, 'ok', theo.registrationId],
      [3, 'duplicada', theo.registrationId],
      [4, 'ok', ana.registrationId],
      [5, 'duplicada', ana.registrationId],
    ])
    expect(batch.rows[1]?.message).toBe(
      'É o mesmo aluno da linha 2, que já está cadastrado na escola. Confira o nome, o nascimento e a matrícula das duas linhas.',
    )
    expect(batch.summary).toMatchObject({ ok: 2, duplicada: 2 })
    expect(batch.seats).toMatchObject({ reserved: 2 })
    // Salvar não esbarra na matrícula aberta repetida: entram as duas primeiras, uma vez cada.
    const salvo = (await students.apply(A, batch.id, gestao)).batch
    expect(salvo.summary).toMatchObject({ ok: 2, duplicada: 2 })
    expect(
      world.state.enrollments.filter((e) => e.status === 'solicitada').map((e) => e.registrationId),
    ).toEqual([theo.registrationId, ana.registrationId])
    expect(world.state.registrations.map((r) => r.stableKey)).toEqual(['ra:101', 'ra:5'])
  })

  test('revisão: achado pelo número, o cadastro ganha o nome e o nascimento da planilha', async () => {
    const ctx = await montar()
    const { students, world, A } = ctx
    const COM_NUMERO = 'nome;turma;nascimento;e-mail do responsável;matrícula'
    const antes = await importar(
      ctx,
      [COM_NUMERO, 'Theo Almeida Costa;5º B;14/03/2016;;77', 'Ana Lima;5º B;01/01/2016;;'].join(
        '\n',
      ),
    )
    for (const aluno of antes) await students.end(A, aluno.enrollment?.id ?? '', gestao)
    // A secretaria corrigiu o nome e o nascimento do 77; a Ana volta pelo nome (em maiúsculas).
    const { batch } = await students.preview(
      A,
      {
        csv: [
          COM_NUMERO,
          'Theo Almeida da Costa;5º B;15/03/2016;;77',
          'ANA LIMA;5º B;01/01/2016;;',
        ].join('\n'),
      },
      gestao,
    )
    expect(batch.rows.map((r) => [r.outcome, r.message])).toEqual([
      [
        'ok',
        'Já estava cadastrado: volta para a turma 5º ano B. O nome e o nascimento passam a ser os desta planilha.',
      ],
      ['ok', 'Já estava cadastrado: volta para a turma 5º ano B.'],
    ])
    await students.apply(A, batch.id, gestao)
    expect(
      world.state.registrations.map((r) => [r.stableKey, r.fullName, r.birthDate, r.nameKey]),
    ).toEqual([
      ['ra:77', 'Theo Almeida da Costa', '2016-03-15', 'nome:theo almeida da costa|2016-03-15'],
      // Pelo nome, os dados ficam (são os mesmos, sem acento e sem maiúsculas).
      ['nome:ana lima|2016-01-01', 'Ana Lima', '2016-01-01', 'nome:ana lima|2016-01-01'],
    ])
  })

  test('revisão: a prévia esquecida passa de 7 dias, perde os dados e não salva mais', async () => {
    const ctx = await montar()
    const { students, world, clock, A } = ctx
    const csv = planilha('Theo Almeida Costa;5º B;14/03/2016;mae@email.com')
    const velha = (await students.preview(A, { csv }, gestao)).batch
    // Seis dias depois, ainda vale.
    clock.now = new Date('2026-12-10T15:00:00Z')
    expect((await students.batch(A, velha.id, gestao)).batch.status).toBe('previa')
    // Com mais de 7 dias, qualquer pedido da planilha da escola descarta e tira os dados das linhas.
    clock.now = new Date('2026-12-11T15:00:01Z')
    const lida = (await students.batch(A, velha.id, gestao)).batch
    expect(lida.status).toBe('descartada')
    expect(lida.rows[0]).toMatchObject({
      line: 2,
      outcome: 'ok',
      fullName: null,
      className: null,
      birthDate: null,
      birthDateText: null,
      guardianEmail: null,
    })
    const stored = world.state.batches.find((b) => b.id === velha.id)
    expect([stored?.rows[0]?.stableKey, stored?.rows[0]?.nameKey]).toEqual([null, null])
    const erro = await falha(() => students.apply(A, velha.id, gestao))
    expect((erro as Error).message).toContain('descartada')
    expect(world.state.registrations).toEqual([])
    // A nova prévia (de agora) não é tocada; o ciclo, pela porta da equipe, descarta a esquecida.
    const nova = (await students.preview(A, { csv }, gestao)).batch
    expect(await students.expireStalePreviews()).toBe(0)
    clock.now = new Date('2026-12-19T15:00:00Z')
    expect(await students.expireStalePreviews()).toBe(1)
    expect(world.state.batches.find((b) => b.id === nova.id)).toMatchObject({
      status: 'descartada',
    })
    expect(world.state.batches.find((b) => b.id === nova.id)?.rows[0]?.fullName).toBeNull()
    // Sem a porta da equipe, o ciclo não faz nada (fica o descarte a cada pedido).
    const semEquipe = new InstitutionSchoolStudentsService({
      tenant: (id: string) => world.tenant(id),
      gateway: ctx.gateway,
      logger: silentLogger,
      clock: () => clock.now,
    })
    expect(await semEquipe.expireStalePreviews()).toBe(0)
  })

  test('as recusas: planilha que não dá para ler, sem ano letivo, ano encerrado, papel e escola', async () => {
    const ctx = await montar()
    const { students, schools, staff, A, B, ano } = ctx
    const ilegivel = await falha(() =>
      students.preview(A, { csv: 'nome;nascimento\nAna;1' }, gestao),
    )
    expect(ilegivel).toBeInstanceOf(SchoolInvalidError)
    expect((ilegivel as Error).message).toBe('Falta a coluna turma.')
    expect(await falha(() => students.preview(A, {}, gestao))).toBeInstanceOf(SchoolInvalidError)
    // O professor não importa nem lê a lista; a gestão de B não alcança A.
    for (const tentativa of [
      () => students.preview(A, { csv: planilha('Ana Lima;5º B;01/01/2016;') }, professora),
      () => students.students(A, professora),
      () => students.students(A, gestaoB),
    ])
      expect(await falha(tentativa)).toBeInstanceOf(ForbiddenError)
    // Sem ano em andamento (o de B nem existe), a frase do conflito.
    const semAno = await falha(() =>
      students.preview(B, { csv: planilha('Ana Lima;5º B;01/01/2016;') }, gestaoB),
    )
    expect((semAno as Error).message).toBe('Comece um ano letivo antes de importar alunos.')
    // O ano de outra escola não serve; o encerrado não recebe planilha.
    expect(
      await falha(() =>
        students.preview(
          B,
          { csv: planilha('Ana Lima;5º B;01/01/2016;'), schoolYearId: ano.id },
          gestaoB,
        ),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
    const { batch } = await students.preview(
      A,
      { csv: planilha('Ana Lima;5º B;01/01/2016;') },
      gestao,
    )
    await schools.updateYear(A, ano.id, { status: 'encerrado' }, gestao)
    const encerrado = await falha(() => students.apply(A, batch.id, gestao))
    expect((encerrado as Error).message).toBe('Este ano letivo já foi encerrado.')
    // Escola pausada lê, mas não importa.
    await staff.updateInstitution(A, { status: 'pausada' })
    expect(
      await falha(() =>
        students.preview(A, { csv: planilha('Ana Lima;5º B;01/01/2016;') }, gestao),
      ),
    ).toBeInstanceOf(SchoolUnavailableError)
  })
})

describe('a matrícula na turma e as vagas', () => {
  test('ativar ocupa a vaga do contrato; sem vaga, 409; encerrar libera a vaga no mesmo dia', async () => {
    const ctx = await montar()
    const { students, schools, world, admin, A } = ctx
    const alunos = await importar(
      ctx,
      planilha('Theo Almeida Costa;5º B;14/03/2016;', 'Bruno Tavares;5º B;21/08/2016;'),
    )
    const [bruno, theo] = alunos
    if (!bruno?.enrollment || !theo?.enrollment) throw new Error('seed')
    // 19 vagas usadas a mais: cabe uma ativa.
    world.seatsUsed.set(A, 19)
    world.locks.length = 0
    const ativo = (await students.activate(A, theo.enrollment.id, gestao)).student
    expect(world.locks).toEqual(['seats', `enrollment:update:${theo.enrollment.id}`])
    expect(ativo.enrollment).toMatchObject({
      status: 'ativa',
      activatedAt: ctx.clock.now.toISOString(),
    })
    // Repetir devolve igual.
    expect(
      (await students.activate(A, theo.enrollment.id, gestao)).student.enrollment?.status,
    ).toBe('ativa')
    const cheio = await falha(() => students.activate(A, bruno.enrollment?.id ?? '', gestao))
    expect(cheio).toBeInstanceOf(SchoolCapacityError)
    expect((cheio as SchoolCapacityError).kind).toBe('seats')
    // As contas do G5 e da unidade: ativas, solicitadas e o que cabe.
    expect((await schools.contract(A, gestao)).contract).toMatchObject({
      seats: 20,
      seatsUsed: 20,
      seatsReserved: 1,
      seatsFree: 0,
    })
    // O bloco do Admin conta as ativas de verdade (a regra "vagas nunca abaixo das ativas" usa esta
    // conta, com a trava das vagas: prova no Postgres).
    expect((await admin.view(A)).seatsUsed).toBe(20)
    // Encerrar: a vaga fica livre na hora e o Bruno ativa.
    const saiu = (await students.end(A, theo.enrollment.id, gestao)).student
    expect(saiu).toMatchObject({
      status: 'arquivada',
      enrollment: {
        status: 'encerrada',
        endedReason: 'saiu_da_escola',
        endedAt: ctx.clock.now.toISOString(),
        deleteAfter: '2027-03-04',
      },
    })
    expect((await students.end(A, theo.enrollment.id, gestao)).student.status).toBe('arquivada')
    expect(
      (await students.activate(A, bruno.enrollment.id, gestao)).student.enrollment?.status,
    ).toBe('ativa')
    // A encerrada não volta; sem contrato em vigor, ninguém ativa.
    expect(
      await falha(() => students.activate(A, theo.enrollment?.id ?? '', gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    const listas = await students.students(A, gestao)
    expect(listas.counts).toEqual({ solicitada: 0, ativa: 1, arquivada: 1 })
    const saidos = await students.students(A, gestao, { status: 'encerrada' })
    expect(saidos.students.map((s) => s.fullName)).toEqual(['Theo Almeida Costa'])
    expect(await falha(() => students.students(A, gestao, { status: 'sumida' }))).toBeInstanceOf(
      SchoolInvalidError,
    )
  })

  test('revisão: as vagas do contrato nunca ficam abaixo das ativas mais as solicitadas', async () => {
    const ctx = await montar()
    const { admin, world, A } = ctx
    const [contrato] = (await admin.view(A)).contracts
    if (!contrato) throw new Error('seed')
    await admin.updateContract(A, contrato.id, { seats: 25 }, EQUIPE)
    // 20 ativas e 3 solicitadas (que guardam o lugar): 23 matrículas.
    await importar(
      ctx,
      planilha(
        'Ana Lima;5º B;01/01/2016;',
        'Bia Lima;5º B;02/01/2016;',
        'Cris Lima;5º B;03/01/2016;',
      ),
    )
    world.seatsUsed.set(A, 20)
    const baixar = await falha(() => admin.updateContract(A, contrato.id, { seats: 22 }, EQUIPE))
    expect(baixar).toBeInstanceOf(SchoolConflictError)
    expect((baixar as Error).message).toBe(
      'Não dá para ter menos vagas do que alunos com matrícula ativa ou esperando o acesso nas turmas.',
    )
    expect((await admin.updateContract(A, contrato.id, { seats: 23 }, EQUIPE)).seats).toBe(23)
    // O contrato novo também: 18 ativas e 3 solicitadas não cabem em 20 vagas.
    await admin.end(A, contrato.id, EQUIPE)
    world.seatsUsed.set(A, 18)
    const novo = await admin.createContract(A, { seats: 20, startsOn: '2027-02-01' }, EQUIPE)
    const ativar = await falha(() => admin.activate(A, novo.id, EQUIPE))
    expect((ativar as Error).message).toContain('esperando o acesso')
    world.seatsUsed.set(A, 17)
    expect((await admin.activate(A, novo.id, EQUIPE)).status).toBe('ativo')
  })

  test('revisão: a lista dos alunos vem em páginas pelo nome, com o cursor da próxima', async () => {
    const ctx = await montar()
    const { students, A } = ctx
    await importar(
      ctx,
      planilha(
        'Eva Lima;5º B;05/01/2016;',
        'Ana Lima;5º B;01/01/2016;',
        'Duda Lima;5º B;04/01/2016;',
        'Bia Lima;5º B;02/01/2016;',
        'Cris Lima;5º B;03/01/2016;',
      ),
    )
    const nomes: string[][] = []
    let cursor: string | undefined
    for (let i = 0; i < 5; i++) {
      const page = await students.students(A, gestao, { limit: '2', cursor })
      nomes.push(page.students.map((s) => s.fullName))
      // As contagens são da escola inteira em toda página.
      expect(page.counts.solicitada).toBe(5)
      if (!page.nextCursor) break
      cursor = page.nextCursor
    }
    expect(nomes).toEqual([['Ana Lima', 'Bia Lima'], ['Cris Lima', 'Duda Lima'], ['Eva Lima']])
    // Sem dizer, 200 por página: todos de uma vez, sem próxima.
    const todos = await students.students(A, gestao)
    expect([todos.students.length, todos.nextCursor]).toEqual([5, null])
    for (const limit of ['0', '501', 'dez', '2.5'])
      expect((await falha(() => students.students(A, gestao, { limit }))) as Error).toMatchObject({
        message: 'Peça de 1 a 500 alunos por página.',
      })
    for (const torto of ['nao-e-cursor', Buffer.from('["Ana",1]').toString('base64url')])
      expect(await falha(() => students.students(A, gestao, { cursor: torto }))).toBeInstanceOf(
        SchoolInvalidError,
      )
  })

  test('sem contrato em vigor, a planilha diz sem vaga e ninguém ativa', async () => {
    const ctx = await montar()
    const { students, admin, A } = ctx
    const alunos = await importar(ctx, planilha('Theo Almeida Costa;5º B;14/03/2016;'))
    const [contrato] = (await admin.view(A)).contracts
    await admin.end(A, contrato?.id ?? '', EQUIPE)
    const semContrato = await falha(() =>
      students.activate(A, alunos[0]?.enrollment?.id ?? '', gestao),
    )
    expect((semContrato as Error).message).toBe(
      'A escola ainda não tem vagas de alunos no contrato.',
    )
    const { batch } = await students.preview(
      A,
      { csv: planilha('Bruno Tavares;5º B;21/08/2016;') },
      gestao,
    )
    expect([batch.rows[0]?.outcome, batch.rows[0]?.message, batch.seats]).toEqual([
      'sem_vaga',
      'A escola ainda não tem vagas de alunos no contrato.',
      null,
    ])
  })

  test('mudar de turma: a antiga encerra com os registros para 90 dias; a nova abre igual', async () => {
    const ctx = await montar()
    const { students, schools, world, A, B, quinto, sexto } = ctx
    const alunos = await importar(
      ctx,
      planilha(
        'Ana Lima;6º A;01/01/2015;',
        'Bia Lima;6º A;02/01/2015;',
        'Cris Lima;6º A;03/01/2015;',
        'Theo Almeida Costa;5º B;14/03/2016;',
      ),
    )
    const theo = alunos.find((s) => s.fullName === 'Theo Almeida Costa')
    const ana = alunos.find((s) => s.fullName === 'Ana Lima')
    if (!theo?.enrollment || !ana?.enrollment) throw new Error('seed')
    await students.activate(A, ana.enrollment.id, gestao)
    // O 6º A está cheio (3 de 3).
    const cheia = await falha(() => students.move(A, theo.enrollment?.id ?? '', sexto.id, gestao))
    expect(cheia).toBeInstanceOf(SchoolCapacityError)
    expect((cheia as SchoolCapacityError).kind).toBe('class')
    expect(
      await falha(() => students.move(A, ana.enrollment?.id ?? '', sexto.id, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    world.locks.length = 0
    const mudou = (await students.move(A, ana.enrollment.id, quinto.id, coordenacao)).student
    // As vagas, a turma nova e só então a matrícula (a ordem de encerrar o ano: turmas antes).
    expect(world.locks).toEqual([
      'seats',
      `class:share:${quinto.id}`,
      `enrollment:update:${ana.enrollment.id}`,
    ])
    expect(mudou).toMatchObject({
      status: 'matriculada',
      enrollment: { classId: quinto.id, className: '5º ano B', status: 'ativa', endedAt: null },
    })
    expect(mudou.enrollment?.id).not.toBe(ana.enrollment.id)
    // Revisão: o cadastro acompanha a turma nova na mesma transação.
    expect(
      world.state.registrations
        .filter((r) => r.id === ana.registrationId)
        .map((r) => [r.classId, r.className]),
    ).toEqual([[quinto.id, '5º ano B']])
    const antiga = world.state.enrollments.find((e) => e.id === ana.enrollment?.id)
    expect(antiga).toMatchObject({
      status: 'encerrada',
      endedReason: 'mudou_de_turma',
      deleteAfter: '2027-03-04',
    })
    // A ativa continua com a mesma vaga: 1 ativa, 3 solicitadas.
    expect((await schools.unit(A, gestao)).seats).toEqual({
      contracted: 20,
      used: 1,
      reserved: 3,
      free: 16,
    })
    // Com o lugar livre, o Theo vai para o 6º A; a lista por turma acompanha.
    const theoNoSexto = (await students.move(A, theo.enrollment.id, sexto.id, gestao)).student
    const atual = theoNoSexto.enrollment?.id ?? ''
    // A matrícula antiga (encerrada) não muda mais.
    expect(
      await falha(() => students.move(A, theo.enrollment?.id ?? '', quinto.id, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    const doSexto = (await students.students(A, gestao, { classId: sexto.id })).students
    expect(doSexto.map((s) => s.fullName)).toEqual(['Bia Lima', 'Cris Lima', 'Theo Almeida Costa'])
    expect((await schools.classes(A, gestao)).classes.map((c) => [c.name, c.students])).toEqual([
      ['5º ano B', 1],
      ['6º ano A', 3],
    ])
    // A turma encerrada e a turma de outra escola não recebem ninguém.
    const turmaB = await schools.createYear(
      B,
      { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
      gestaoB,
    )
    const classeB = await schools.createClass(
      B,
      { schoolYearId: turmaB.id, name: '5º A', grade: 'ef5', shift: 'manha' },
      gestaoB,
    )
    expect(await falha(() => students.move(A, atual, classeB.id, gestao))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // A matrícula de A não é alcançada por B.
    expect(await falha(() => students.end(B, atual, gestaoB))).toBeInstanceOf(SchoolNotFoundError)
    expect(await falha(() => students.activate(B, atual, gestaoB))).toBeInstanceOf(
      SchoolNotFoundError,
    )
  })

  test('a turma com alunos não encerra nem baixa o limite abaixo deles', async () => {
    const ctx = await montar()
    const { students, schools, world, A, sexto } = ctx
    await importar(ctx, planilha('Ana Lima;6º A;01/01/2015;', 'Bia Lima;6º A;02/01/2015;'))
    const fechar = await falha(() => schools.closeClass(A, sexto.id, gestao))
    expect((fechar as Error).message).toContain('ainda tem alunos')
    world.locks.length = 0
    expect(
      await falha(() => schools.updateClass(A, sexto.id, { capacity: 1 }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    // Baixar o limite passa pela trava das vagas (a mesma de matricular).
    expect(world.locks[0]).toBe('seats')
    expect((await schools.updateClass(A, sexto.id, { capacity: 2 }, gestao)).capacity).toBe(2)
    for (const aluno of (await students.students(A, gestao)).students)
      await students.end(A, aluno.enrollment?.id ?? '', gestao)
    expect((await schools.closeClass(A, sexto.id, gestao)).status).toBe('encerrada')
  })
})

describe('a virada do ano', () => {
  test('encerrar o ano encerra as matrículas (fim do ano, 90 dias); a planilha do ano seguinte volta o aluno', async () => {
    const ctx = await montar()
    const { students, schools, world, clock, A, ano } = ctx
    const alunos = await importar(
      ctx,
      planilha(
        'Theo Almeida Costa;5º B;14/03/2016;mariana.costa@email.com',
        '=Bruno Tavares;5º B;21/08/2016;',
      ),
    )
    await students.activate(A, alunos[1]?.enrollment?.id ?? '', gestao)
    // A planilha das turmas, antes de encerrar.
    const exportada = await students.exportYear(A, ano.id, gestao)
    expect(exportada.fileName).toBe('turmas-2027.csv')
    expect(exportada.csv.split('\r\n')).toEqual([
      '\uFEFFTurma;Aluno;Nascimento;E-mail do responsável;Situação;Começou em;Ativa desde;Terminou em;Motivo;Registros saem a partir de',
      "5º ano B;'=Bruno Tavares;21/08/2016;;Esperando o acesso;01/12/2026;;;;",
      '5º ano B;Theo Almeida Costa;14/03/2016;mariana.costa@email.com;Ativa;01/12/2026;04/12/2026;;;',
      '',
    ])
    // O ano de 2028 planejado com a turma nova; a virada em 15/12/2027.
    const proximo = await schools.createYear(
      A,
      { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15' },
      gestao,
    )
    const sextoNovo = await schools.createClass(
      A,
      { schoolYearId: proximo.id, name: '6º ano B', grade: 'ef6', shift: 'manha' },
      gestao,
    )
    clock.now = new Date('2027-12-15T20:00:00Z')
    await schools.updateYear(A, ano.id, { status: 'encerrado' }, gestao)
    expect(
      world.state.enrollments.map((e) => [e.status, e.endedReason, e.deleteAfter, e.endedAt]),
    ).toEqual([
      ['encerrada', 'fim_do_ano', '2028-03-14', clock.now.toISOString()],
      ['encerrada', 'fim_do_ano', '2028-03-14', clock.now.toISOString()],
    ])
    expect(world.state.registrations.map((r) => r.status)).toEqual(['arquivada', 'arquivada'])
    expect((await schools.unit(A, gestao)).seats).toMatchObject({ used: 0, reserved: 0, free: 20 })
    // A planilha de 2028: o Theo volta (o mesmo cadastro), na turma nova.
    await schools.updateYear(A, proximo.id, { status: 'ativo' }, gestao)
    const { batch } = await students.preview(
      A,
      { csv: planilha('Theo Almeida Costa;6º B;14/03/2016;') },
      gestao,
    )
    expect(batch.rows[0]).toMatchObject({
      outcome: 'ok',
      message: 'Já estava cadastrado: volta para a turma 6º ano B.',
      classId: sextoNovo.id,
      registrationId: alunos[1]?.registrationId,
    })
    await students.apply(A, batch.id, gestao)
    expect(world.state.registrations).toHaveLength(2)
    const theo = (await students.students(A, gestao)).students
    expect(theo.map((s) => [s.fullName, s.status, s.enrollment?.className])).toEqual([
      ['Theo Almeida Costa', 'matriculada', '6º ano B'],
    ])
    // A planilha de 2027 continua disponível nos 90 dias, com as matrículas encerradas.
    const depois = await students.exportYear(A, ano.id, coordenacao)
    expect(depois.csv).toContain(';Encerrada;')
    expect(depois.csv).toContain(';Fim do ano letivo;14/03/2028')
    expect(await falha(() => students.exportYear(A, ano.id, professora))).toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('mudar para uma turma do ano seguinte antes da virada leva o aluno junto', async () => {
    const ctx = await montar()
    const { students, schools, world, A, ano } = ctx
    const alunos = await importar(ctx, planilha('Theo Almeida Costa;5º B;14/03/2016;'))
    const proximo = await schools.createYear(
      A,
      { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15' },
      gestao,
    )
    const sextoNovo = await schools.createClass(
      A,
      { schoolYearId: proximo.id, name: '6º ano B', grade: 'ef6', shift: 'manha' },
      gestao,
    )
    await students.move(A, alunos[0]?.enrollment?.id ?? '', sextoNovo.id, gestao)
    await schools.updateYear(A, ano.id, { status: 'encerrado' }, gestao)
    expect(world.state.enrollments.map((e) => [e.status, e.endedReason])).toEqual([
      ['encerrada', 'mudou_de_turma'],
      ['solicitada', null],
    ])
    expect(world.state.registrations[0]?.status).toBe('matriculada')
  })
})
