import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  type SchoolActor,
  SchoolClassAgeBandTooHighError,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  SchoolUnavailableError,
  TeacherLimitError,
} from '../../src/domain/school'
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
const JULIA = pessoa(4) // professora de A
const MARCOS = pessoa(5) // professor de A
const BEATRIZ = pessoa(6) // professora de A
const SERGIO = pessoa(7) // gestão de B
const LIVIA = pessoa(8) // professora de B

const gestao: SchoolActor = { userId: RENATA, name: 'Renata', roles: ['gestao'] }
const coordenacao: SchoolActor = { userId: CARLA, name: 'Carla', roles: ['coordenacao'] }
const professora: SchoolActor = { userId: PAULA, name: 'Paula', roles: ['professor'] }
const gestaoB: SchoolActor = { userId: SERGIO, name: 'Sérgio', roles: ['gestao'] }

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
  const service = new InstitutionSchoolService({
    tenant: (id) => world.tenant(id),
    gateway,
    logger: silentLogger,
    clock: () => clock.now,
  })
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
    return created.id
  }
  const A = await criar('Escola Ipê Amarelo', 'escola-ipe-amarelo')
  const B = await criar('Colégio Jacarandá', 'colegio-jacaranda')
  await staff.updateInstitution(A, { status: 'em_uso', unitName: 'Unidade Centro' })
  const equipe: [string, string, 'gestao' | 'coordenacao' | 'professor', string][] = [
    [A, RENATA, 'gestao', 'Renata Souza'],
    [A, CARLA, 'coordenacao', 'Carla Mendes'],
    [A, PAULA, 'professor', 'Paula Ribeiro'],
    [A, JULIA, 'professor', 'Júlia Martins'],
    [A, MARCOS, 'professor', 'Marcos Lima'],
    [A, BEATRIZ, 'professor', 'Beatriz Alves'],
    [B, SERGIO, 'gestao', 'Sérgio'],
    [B, LIVIA, 'professor', 'Lívia Campos'],
  ]
  for (const [institutionId, userId, role, name] of equipe)
    acceptedStaff(store, institutionId, {
      userId,
      role,
      name,
      email: `${name.split(' ')[0]?.toLowerCase()}@escola.edu.br`,
    })
  return { staff, store, world, gateway, clock, service, admin, A, B }
}

/** O ano de 2027 em andamento e duas turmas (5º A de manhã e 6º A à tarde). */
async function anoComTurmas(ctx: Awaited<ReturnType<typeof montar>>) {
  const ano = await ctx.service.createYear(
    ctx.A,
    { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
    gestao,
  )
  const quinto = await ctx.service.createClass(
    ctx.A,
    { schoolYearId: ano.id, name: '5º A', grade: 'ef5', shift: 'manha' },
    gestao,
  )
  const sexto = await ctx.service.createClass(
    ctx.A,
    { schoolYearId: ano.id, name: '6º A', grade: 'ef6', shift: 'tarde', capacity: 30 },
    coordenacao,
  )
  return { ano, quinto, sexto }
}

describe('o espaço da escola: quem pode o quê', () => {
  test('a gestão vê tudo; a coordenação organiza sem ver dinheiro; o professor só as turmas dele', async () => {
    const ctx = await montar()
    const { service, A } = ctx
    await anoComTurmas(ctx)
    expect((await service.classes(A, coordenacao)).classes.map((c) => c.name)).toEqual([
      '5º A',
      '6º A',
    ])
    for (const leitura of [
      () => service.classes(A, professora),
      () => service.years(A, professora),
      () =>
        service.createYear(
          A,
          { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15' },
          professora,
        ),
    ])
      expect(await falha(leitura)).toBeInstanceOf(ForbiddenError)
    for (const dinheiro of [
      () => service.contract(A, coordenacao),
      () => service.charges(A, coordenacao),
      () => service.contract(A, professora),
    ]) {
      const erro = await falha(dinheiro)
      expect(erro).toBeInstanceOf(ForbiddenError)
      expect((erro as Error).message).toBe('Esta parte é da gestão da escola.')
    }
    // A unidade: o nome para todos; vagas e equipe só para gestão e coordenação.
    const doProfessor = await service.unit(A, professora)
    expect(doProfessor).toMatchObject({
      institution: { name: 'Escola Ipê Amarelo', unitName: 'Unidade Centro', status: 'em_uso' },
      role: 'professor',
      seats: null,
      teachers: null,
    })
    expect(doProfessor.activeYear?.label).toBe('2027')
    const daGestao = await service.unit(A, gestao)
    expect(daGestao.seats).toBeNull()
    expect(daGestao.teachers).toEqual({ active: 4, invited: 0, max: 4 })
  })

  test('sem o convite aceito, 403 na hora; as escritas conferem o vínculo no auth', async () => {
    const ctx = await montar()
    const { service, store, gateway, A } = ctx
    // A pessoa diz ser da gestão de A, mas o convite aceito é de outro papel (ou não existe).
    const impostor: SchoolActor = { userId: PAULA, name: 'Paula', roles: ['gestao'] }
    const erro = await falha(() => service.unit(A, impostor))
    expect((erro as Error).message).toBe('Você não faz mais parte da equipe desta escola.')
    expect(await falha(() => service.unit(A, gestaoB))).toBeInstanceOf(ForbiddenError)
    // Retirada da equipe: vale na hora, também para ler.
    const convite = store.rows.find((r) => r.acceptedUserId === CARLA)
    if (!convite) throw new Error('seed')
    convite.status = 'ended'
    expect(await falha(() => service.years(A, coordenacao))).toBeInstanceOf(ForbiddenError)
    convite.status = 'accepted'
    // O auth diz que o vínculo acabou: a escrita é recusada antes de tocar no banco.
    gateway.linkActive = false
    const ano = { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15' }
    expect(await falha(() => service.createYear(A, ano, gestao))).toBeInstanceOf(ForbiddenError)
    gateway.linkActive = true
    gateway.down = true
    expect(await falha(() => service.createYear(A, ano, gestao))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    gateway.down = false
    expect((await service.years(A, gestao)).years).toEqual([])
    expect(gateway.linkChecks.at(-1)).toEqual({ userId: RENATA, institutionId: A, role: 'gestao' })
  })

  test('com dois vínculos na escola, vale o papel mais alto que ainda tem o convite aceito', async () => {
    const ctx = await montar()
    const { service, store, gateway, A } = ctx
    // Carla também é professora. Enquanto a coordenação vale, ela age como coordenação.
    acceptedStaff(store, A, {
      userId: CARLA,
      role: 'professor',
      name: 'Carla Mendes',
      email: 'carla.professora@escola.edu.br',
    })
    const carla: SchoolActor = { userId: CARLA, name: 'Carla', roles: ['coordenacao', 'professor'] }
    expect((await service.unit(A, carla)).role).toBe('coordenacao')
    // O convite de coordenação acabou; o de professora segue. Antes, só o papel mais alto do
    // cabeçalho ia ao banco e ela recebia o 403 de quem saiu da equipe.
    const coordenacaoDela = store.rows.find(
      (r) => r.acceptedUserId === CARLA && r.role === 'coordenacao',
    )
    if (!coordenacaoDela) throw new Error('seed')
    coordenacaoDela.status = 'ended'
    const unidade = await service.unit(A, carla)
    expect([unidade.role, unidade.seats, unidade.teachers]).toEqual(['professor', null, null])
    expect((await service.myClasses(A, carla)).classes).toEqual([])
    // Como professora, ela não organiza: o 403 diz isso, e não que ela saiu da equipe.
    const organizar = 'Esta parte é da gestão e da coordenação da escola.'
    expect(((await falha(() => service.years(A, carla))) as Error).message).toBe(organizar)
    gateway.inactiveLinkRoles.add('coordenacao')
    const ano = { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15' }
    expect(((await falha(() => service.createYear(A, ano, carla))) as Error).message).toBe(
      organizar,
    )
    // Renata também coordena. A gestão dela acabou no auth e no banco; a coordenação escreve.
    acceptedStaff(store, A, {
      userId: RENATA,
      role: 'coordenacao',
      name: 'Renata Souza',
      email: 'renata.coordenacao@escola.edu.br',
    })
    const renata: SchoolActor = {
      userId: RENATA,
      name: 'Renata',
      roles: ['gestao', 'coordenacao'],
    }
    const gestaoDela = store.rows.find((r) => r.acceptedUserId === RENATA && r.role === 'gestao')
    if (!gestaoDela) throw new Error('seed')
    gestaoDela.status = 'ended'
    gateway.inactiveLinkRoles.clear()
    gateway.inactiveLinkRoles.add('gestao')
    const antes = gateway.linkChecks.length
    const criado = await service.createYear(A, ano, renata)
    expect(gateway.linkChecks.slice(antes).map((c) => c.role)).toEqual(['gestao', 'coordenacao'])
    expect((await service.unit(A, renata)).role).toBe('coordenacao')
    // O auth ainda diz que a gestão vale, mas o banco não: vale a coordenação (o banco decide).
    gateway.inactiveLinkRoles.clear()
    const mudado = await service.updateYear(A, criado.id, { label: '2027 A' }, renata)
    expect(mudado.label).toBe('2027 A')
    expect(await falha(() => service.contract(A, renata))).toBeInstanceOf(ForbiddenError)
    // Nenhum papel de organizar em vigor no auth e nenhum outro papel: saiu da equipe.
    gateway.linkActive = false
    expect(((await falha(() => service.createYear(A, ano, renata))) as Error).message).toBe(
      'Você não faz mais parte da equipe desta escola.',
    )
  })

  test('a escola pausada lê, mas não muda as turmas', async () => {
    const ctx = await montar()
    const { service, staff, A } = ctx
    const { quinto } = await anoComTurmas(ctx)
    await staff.updateInstitution(A, { status: 'pausada' })
    expect(await falha(() => service.closeClass(A, quinto.id, gestao))).toBeInstanceOf(
      SchoolUnavailableError,
    )
    expect((await service.classes(A, gestao)).classes).toHaveLength(2)
  })
})

describe('o ano letivo', () => {
  test('criar turma, encerrar o ano e mexer em quem dá aula travam a linha que decide', async () => {
    const ctx = await montar()
    const { service, world, A } = ctx
    const { ano, quinto } = await anoComTurmas(ctx)
    // As duas turmas travam o ano em `for share` (encerrar o ano espera; elas não se esperam).
    expect(world.locks).toEqual([`year:share:${ano.id}`, `year:share:${ano.id}`])
    await service.addTeacher(A, quinto.id, PAULA, gestao)
    await service.removeTeacher(A, quinto.id, PAULA, gestao)
    await service.updateYear(A, ano.id, { status: 'encerrado' }, gestao)
    expect(world.locks.slice(2)).toEqual([
      `class:share:${quinto.id}`,
      `class:share:${quinto.id}`,
      `year:update:${ano.id}`,
    ])
  })

  test('um em andamento por escola, encerrado não volta, encerrar fecha as turmas', async () => {
    const ctx = await montar()
    const { service, A, B } = ctx
    const { ano, quinto } = await anoComTurmas(ctx)
    const recusa = await falha(() =>
      service.createYear(
        A,
        { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15', status: 'ativo' },
        gestao,
      ),
    )
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('em andamento')
    expect(
      await falha(() =>
        service.createYear(
          A,
          { label: '2027', startsOn: '2027-03-01', endsOn: '2027-12-01' },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolConflictError)
    // A outra escola tem os anos dela (o mesmo nome e o próprio em andamento).
    expect(
      (
        await service.createYear(
          B,
          { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
          gestaoB,
        )
      ).status,
    ).toBe('ativo')
    for (const input of [
      { label: '', startsOn: '2028-02-01', endsOn: '2028-12-15' },
      { label: '2028', startsOn: '2028-02-30', endsOn: '2028-12-15' },
      { label: '2028', startsOn: '2028-12-15', endsOn: '2028-02-01' },
      { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15', status: 'encerrado' },
    ])
      expect(await falha(() => service.createYear(A, input, gestao))).toBeInstanceOf(
        SchoolInvalidError,
      )
    const planejado = await service.createYear(
      A,
      { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15' },
      coordenacao,
    )
    expect(planejado.status).toBe('planejado')
    expect(
      await falha(() => service.updateYear(A, ano.id, { status: 'planejado' }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      await falha(() => service.updateYear(A, ano.id, { endsOn: '2027-01-01' }, gestao)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect((await service.updateYear(A, ano.id, { label: 'Ano de 2027' }, gestao)).label).toBe(
      'Ano de 2027',
    )
    // Encerrar o ano encerra as turmas dele; o ano encerrado não volta nem muda.
    expect((await service.updateYear(A, ano.id, { status: 'encerrado' }, gestao)).status).toBe(
      'encerrado',
    )
    const turmas = (await service.classes(A, gestao, { schoolYearId: ano.id })).classes
    expect(turmas.map((c) => [c.name, c.status])).toEqual([
      ['5º A', 'encerrada'],
      ['6º A', 'encerrada'],
    ])
    expect(turmas[0]?.endedAt).toBe(ctx.clock.now.toISOString())
    expect(
      await falha(() => service.updateYear(A, ano.id, { status: 'ativo' }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      await falha(() => service.updateYear(A, ano.id, { label: 'Outro' }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      await falha(() =>
        service.createClass(
          A,
          { schoolYearId: ano.id, name: '7º A', grade: 'ef7', shift: 'manha' },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolConflictError)
    expect((await service.closeClass(A, quinto.id, gestao)).status).toBe('encerrada')
    // Com o anterior encerrado, o de 2028 começa.
    expect((await service.updateYear(A, planejado.id, { status: 'ativo' }, gestao)).status).toBe(
      'ativo',
    )
    // O ano de B não é alcançado por A.
    const anoB = (await service.years(B, gestaoB)).years[0]
    if (!anoB) throw new Error('seed')
    expect(
      await falha(() => service.updateYear(A, anoB.id, { label: 'Invadido' }, gestao)),
    ).toBeInstanceOf(SchoolNotFoundError)
  })
})

describe('as turmas', () => {
  test('até 40 alunos, ano escolar, turno e a regra do Zappy pela faixa (escolhida só na Visionário)', async () => {
    const ctx = await montar()
    const { service, world, A, B } = ctx
    const { ano, quinto, sexto } = await anoComTurmas(ctx)
    expect(quinto).toMatchObject({
      name: '5º A',
      grade: 'ef5',
      shift: 'manha',
      capacity: 40,
      status: 'ativa',
      zappyRule: null,
      // O 5º ano é da faixa Construtor: o Zappy só na aula (decisão de 07/12/2026, pelo guia).
      zappy: 'em_aula',
      ageBand: 'construtor',
      rankingEnabled: false,
      teachers: [],
      students: 0,
      libraryCovered: false,
    })
    expect([sexto.capacity, sexto.zappy]).toEqual([30, 'em_aula'])
    const medio = await service.createClass(
      A,
      {
        schoolYearId: ano.id,
        name: '1ª série A',
        grade: 'em1',
        shift: 'noite',
        zappyRule: 'livre',
      },
      gestao,
    )
    expect([medio.zappyRule, medio.zappy]).toEqual(['livre', 'livre'])
    const medioPadrao = await service.createClass(
      A,
      { schoolYearId: ano.id, name: '2ª série A', grade: 'em2', shift: 'integral' },
      gestao,
    )
    expect([medioPadrao.zappyRule, medioPadrao.zappy]).toEqual([null, 'em_aula'])
    for (const input of [
      { schoolYearId: ano.id, name: '7º A', grade: 'ef7', shift: 'manha', capacity: 41 },
      { schoolYearId: ano.id, name: '7º A', grade: 'ef7', shift: 'manha', capacity: 0 },
      { schoolYearId: ano.id, name: '7º A', grade: 'ef7', shift: 'manha', zappyRule: 'livre' },
      { schoolYearId: ano.id, name: '7º A', grade: 'em1', shift: 'manha', zappyRule: 'sempre' },
      { schoolYearId: ano.id, name: '7º A', grade: 'ef10', shift: 'manha' },
      { schoolYearId: ano.id, name: '7º A', grade: 'ef7', shift: 'madrugada' },
      { schoolYearId: ano.id, name: '   ', grade: 'ef7', shift: 'manha' },
    ])
      expect(await falha(() => service.createClass(A, input, gestao))).toBeInstanceOf(
        SchoolInvalidError,
      )
    expect(
      await falha(() =>
        service.createClass(
          A,
          { schoolYearId: ano.id, name: '5º A', grade: 'ef5', shift: 'tarde' },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolConflictError)
    // O ano de B não serve para a turma de A.
    const anoB = await service.createYear(
      B,
      { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15' },
      gestaoB,
    )
    expect(
      await falha(() =>
        service.createClass(
          A,
          { schoolYearId: anoB.id, name: '8º A', grade: 'ef8', shift: 'manha' },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
    // Mudar: nome, turno, até quantos alunos (nunca abaixo dos que já estão) e a regra do médio.
    const renomeada = await service.updateClass(
      A,
      quinto.id,
      { name: '5º ano A', shift: 'tarde', capacity: 35 },
      coordenacao,
    )
    expect([renomeada.name, renomeada.shift, renomeada.capacity]).toEqual(['5º ano A', 'tarde', 35])
    world.students.set(quinto.id, 30)
    expect(
      await falha(() => service.updateClass(A, quinto.id, { capacity: 20 }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      await falha(() => service.updateClass(A, quinto.id, { zappyRule: 'livre' }, gestao)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect((await service.updateClass(A, medio.id, { zappyRule: null }, gestao)).zappy).toBe(
      'em_aula',
    )
    // A turma que sai da faixa Visionário perde a escolha do Zappy (a faixa nova decide).
    await service.updateClass(A, medio.id, { zappyRule: 'livre' }, gestao)
    const saiu = await service.updateClass(A, medio.id, { ageBand: 'explorador' }, gestao)
    expect([saiu.zappyRule, saiu.zappy]).toEqual([null, 'desligado'])
    expect(
      await falha(() =>
        service.updateClass(A, medio.id, { ageBand: 'arquiteto', zappyRule: 'livre' }, gestao),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    // Trilhas por faixa: a faixa sugerida pelo ano escolar, a escolhida e o ranking da turma.
    expect([sexto.ageBand, sexto.rankingEnabled]).toEqual(['inventor', false])
    expect(medio.ageBand).toBe('visionario')
    const faisca = await service.createClass(
      A,
      {
        schoolYearId: ano.id,
        name: '2º Faísca',
        grade: 'ef2',
        shift: 'tarde',
        ageBand: 'faisca',
        rankingEnabled: true,
      },
      gestao,
    )
    expect([faisca.ageBand, faisca.rankingEnabled]).toEqual(['faisca', true])
    for (const ageBand of ['realizador', 'adulto', ''])
      expect(
        await falha(() =>
          service.createClass(
            A,
            { schoolYearId: ano.id, name: '2º X', grade: 'ef2', shift: 'tarde', ageBand },
            gestao,
          ),
        ),
      ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() =>
        service.createClass(
          A,
          {
            schoolYearId: ano.id,
            name: '2º X',
            grade: 'ef2',
            shift: 'tarde',
            rankingEnabled: 'sim' as unknown as boolean,
          },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    const mudou = await service.updateClass(
      A,
      faisca.id,
      { ageBand: 'explorador', rankingEnabled: false },
      coordenacao,
    )
    expect([mudou.ageBand, mudou.rankingEnabled, mudou.grade]).toEqual(['explorador', false, 'ef2'])
    expect(
      await falha(() => service.updateClass(A, faisca.id, { ageBand: 'realizador' }, gestao)),
    ).toBeInstanceOf(SchoolInvalidError)
    // Depois do último dia do ano letivo, a faixa é o piso de quem passou pela turma: não muda mais
    // (o ranking da turma ainda muda).
    const antes = ctx.clock.now
    ctx.clock.now = new Date('2027-12-20T15:00:00Z')
    expect(
      await falha(() => service.updateClass(A, faisca.id, { ageBand: 'construtor' }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      (
        await service.updateClass(
          A,
          faisca.id,
          { ageBand: 'explorador', rankingEnabled: true },
          gestao,
        )
      ).rankingEnabled,
    ).toBe(true)
    ctx.clock.now = antes
    // Encerrar: repetir devolve igual; a encerrada não muda.
    const encerrada = await service.closeClass(A, sexto.id, gestao)
    expect([encerrada.status, encerrada.endedAt]).toEqual([
      'encerrada',
      ctx.clock.now.toISOString(),
    ])
    expect((await service.closeClass(A, sexto.id, gestao)).status).toBe('encerrada')
    expect(
      await falha(() => service.updateClass(A, sexto.id, { name: '6º B' }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    // A turma de A não é alcançada por B.
    expect(
      await falha(() => service.updateClass(B, quinto.id, { name: 'Invadida' }, gestaoB)),
    ).toBeInstanceOf(SchoolNotFoundError)
    expect((await service.classes(B, gestaoB)).classes).toEqual([])
  })

  test('a faixa vai no máximo até uma acima da sugerida pelo ano escolar (proteção do menor, 07/12)', async () => {
    const ctx = await montar()
    const { service, world, A } = ctx
    const { ano } = await anoComTurmas(ctx)
    const criar = (name: string, grade: string, ageBand: string) =>
      service.createClass(A, { schoolYearId: ano.id, name, grade, shift: 'manha', ageBand }, gestao)
    // O 1º ano sugere Faísca: a Faísca e a Explorador (uma acima) cabem; a Construtor (duas), não.
    expect((await criar('1º A', 'ef1', 'faisca')).ageBand).toBe('faisca')
    const primeiro = await criar('1º B', 'ef1', 'explorador')
    expect(primeiro.ageBand).toBe('explorador')
    for (const ageBand of ['construtor', 'inventor', 'visionario']) {
      const recusa = await falha(() => criar('1º C', 'ef1', ageBand))
      expect(recusa).toBeInstanceOf(SchoolClassAgeBandTooHighError)
      expect((recusa as Error).message).toBe(
        'Neste ano escolar (1º ano), a faixa da turma vai até Explorador: no máximo uma acima da sugerida (Faísca).',
      )
    }
    // Qualquer faixa abaixo da sugerida cabe (o 9º ano sugere Arquiteto).
    expect((await criar('9º A', 'ef9', 'faisca')).ageBand).toBe('faisca')
    expect((await criar('9º B', 'ef9', 'visionario')).ageBand).toBe('visionario')
    // Mudar a faixa: a mesma régua, pelo ano escolar da turma.
    expect((await service.updateClass(A, primeiro.id, { ageBand: 'faisca' }, gestao)).ageBand).toBe(
      'faisca',
    )
    expect(
      await falha(() => service.updateClass(A, primeiro.id, { ageBand: 'construtor' }, gestao)),
    ).toBeInstanceOf(SchoolClassAgeBandTooHighError)
    const gravada = world.state.classes.find((c) => c.id === primeiro.id)
    if (!gravada) throw new Error('seed')
    expect(gravada.ageBand).toBe('faisca')
    // A turma gravada antes fora do limite continua legível e muda o resto; só a faixa nova é
    // conferida (repetir a própria faixa não quebra; descer para dentro do limite pode).
    gravada.ageBand = 'inventor'
    expect(
      (await service.classes(A, gestao)).classes.find((c) => c.id === primeiro.id)?.ageBand,
    ).toBe('inventor')
    const renomeada = await service.updateClass(
      A,
      primeiro.id,
      { name: '1º ano B', ageBand: 'inventor' },
      gestao,
    )
    expect([renomeada.name, renomeada.ageBand]).toEqual(['1º ano B', 'inventor'])
    expect(
      await falha(() => service.updateClass(A, primeiro.id, { ageBand: 'construtor' }, gestao)),
    ).toBeInstanceOf(SchoolClassAgeBandTooHighError)
    expect(
      (await service.updateClass(A, primeiro.id, { ageBand: 'explorador' }, gestao)).ageBand,
    ).toBe('explorador')
  })

  test('a Biblioteca Escolar do contrato em vigor marca as turmas cobertas', async () => {
    const ctx = await montar()
    const { service, admin, A } = ctx
    const { quinto, sexto } = await anoComTurmas(ctx)
    const contrato = await admin.createContract(A, { seats: 88, startsOn: '2027-02-01' }, EQUIPE)
    await admin.setModules(
      A,
      contrato.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [quinto.id] }] },
      EQUIPE,
    )
    // Rascunho ainda não cobre nada.
    expect((await service.classes(A, gestao)).classes.some((c) => c.libraryCovered)).toBe(false)
    await admin.activate(A, contrato.id, EQUIPE)
    const turmas = (await service.classes(A, gestao)).classes
    expect(turmas.map((c) => [c.id, c.libraryCovered])).toEqual([
      [quinto.id, true],
      [sexto.id, false],
    ])
  })
})

describe('quem dá aula na turma', () => {
  test('só professor e coordenação desta escola; o limite do contrato conta os professores distintos', async () => {
    const ctx = await montar()
    const { service, admin, store, A } = ctx
    const { ano, quinto, sexto } = await anoComTurmas(ctx)
    expect(await falha(() => service.addTeacher(A, quinto.id, RENATA, gestao))).toBeInstanceOf(
      SchoolInvalidError,
    )
    expect(await falha(() => service.addTeacher(A, quinto.id, LIVIA, gestao))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    expect(await falha(() => service.addTeacher(A, quinto.id, pessoa(99), gestao))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    const comPaula = await service.addTeacher(A, quinto.id, PAULA, coordenacao)
    expect(comPaula.teachers).toEqual([
      { userId: PAULA, name: 'Paula Ribeiro', role: 'professor', active: true },
    ])
    // Repetir não muda nada.
    expect((await service.addTeacher(A, quinto.id, PAULA, gestao)).teachers).toHaveLength(1)
    await service.addTeacher(A, sexto.id, PAULA, gestao)
    // O contrato em vigor com 2 professores: a segunda pessoa entra, a terceira não.
    const contrato = await admin.createContract(
      A,
      { seats: 40, startsOn: '2027-02-01', maxTeachers: 4 },
      EQUIPE,
    )
    await admin.activate(A, contrato.id, EQUIPE)
    // O limite baixado direto no banco de mentira (pelo Admin, o guarda recusaria: 4 convites).
    ctx.world.state.contracts[0] = { ...ctx.world.state.contracts[0]!, maxTeachers: 2 }
    await service.addTeacher(A, sexto.id, JULIA, gestao)
    const recusa = await falha(() => service.addTeacher(A, quinto.id, MARCOS, gestao))
    expect(recusa).toBeInstanceOf(TeacherLimitError)
    expect((recusa as TeacherLimitError).max).toBe(2)
    // Quem já conta entra em outra turma; a coordenação não ocupa lugar de professor.
    await service.addTeacher(A, quinto.id, JULIA, gestao)
    const comCarla = await service.addTeacher(A, quinto.id, CARLA, gestao)
    expect(comCarla.teachers.map((t) => [t.userId, t.role])).toEqual([
      [PAULA, 'professor'],
      [JULIA, 'professor'],
      [CARLA, 'coordenacao'],
    ])
    // Tirar libera o lugar.
    await service.removeTeacher(A, quinto.id, PAULA, gestao)
    await service.removeTeacher(A, sexto.id, PAULA, gestao)
    expect((await service.addTeacher(A, quinto.id, MARCOS, gestao)).teachers.length).toBe(3)
    // Quem sai da equipe fica na turma como inativo e deixa de contar.
    const convite = store.rows.find((r) => r.acceptedUserId === MARCOS)
    if (!convite) throw new Error('seed')
    convite.status = 'ended'
    const turma = (await service.classes(A, gestao)).classes.find((c) => c.id === quinto.id)
    expect(turma?.teachers.find((t) => t.userId === MARCOS)).toEqual({
      userId: MARCOS,
      name: null,
      role: null,
      active: false,
    })
    await service.addTeacher(A, sexto.id, BEATRIZ, gestao)
    // A turma encerrada não recebe ninguém.
    await service.closeClass(A, sexto.id, gestao)
    expect(await falha(() => service.addTeacher(A, sexto.id, JULIA, gestao))).toBeInstanceOf(
      SchoolConflictError,
    )
    expect(ano.status).toBe('ativo')
  })

  test('P1: as turmas do professor, com o ano escolar, o turno e os alunos (zero até o E3)', async () => {
    const ctx = await montar()
    const { service, world, A, B } = ctx
    const { ano, quinto, sexto } = await anoComTurmas(ctx)
    await service.addTeacher(A, quinto.id, PAULA, gestao)
    await service.addTeacher(A, sexto.id, PAULA, gestao)
    await service.addTeacher(A, sexto.id, JULIA, gestao)
    world.students.set(sexto.id, 20)
    const minhas = (await service.myClasses(A, professora)).classes
    expect(minhas).toMatchObject([
      {
        id: quinto.id,
        schoolYearId: ano.id,
        schoolYearLabel: '2027',
        name: '5º A',
        grade: 'ef5',
        shift: 'manha',
        students: 0,
        status: 'ativa',
        // Faixa Construtor: o Zappy só na aula (decisão de 07/12/2026).
        zappy: 'em_aula',
        libraryCovered: false,
      },
      {
        id: sexto.id,
        schoolYearId: ano.id,
        schoolYearLabel: '2027',
        name: '6º A',
        grade: 'ef6',
        shift: 'tarde',
        students: 20,
        zappy: 'em_aula',
        libraryCovered: false,
      },
    ])
    // A3: a vista inteira da turma, com quem dá aula junto (a mesma da lista da gestão).
    expect(minhas[1]?.teachers.map((t) => t.userId).sort()).toEqual([PAULA, JULIA].sort())
    const daGestao = (await service.classes(A, gestao)).classes.find((c) => c.id === sexto.id)
    expect({ ...minhas[1], schoolYearLabel: undefined }).toEqual({
      ...daGestao,
      schoolYearLabel: undefined,
    } as never)
    // A turma encerrada sai; a gestão sem turma vê a lista vazia; B não vê nada de A.
    await service.closeClass(A, quinto.id, gestao)
    expect((await service.myClasses(A, professora)).classes.map((c) => c.id)).toEqual([sexto.id])
    expect((await service.myClasses(A, gestao)).classes).toEqual([])
    const liviaB: SchoolActor = { userId: LIVIA, name: 'Lívia', roles: ['professor'] }
    expect((await service.myClasses(B, liviaB)).classes).toEqual([])
    // O ano encerrado tira as turmas dele.
    await service.updateYear(A, ano.id, { status: 'encerrado' }, gestao)
    expect((await service.myClasses(A, professora)).classes).toEqual([])
  })
  test('U3: o ranking da turma nos tablets, também por quem dá aula nela (aba Combinados)', async () => {
    const ctx = await montar()
    const { service, A } = ctx
    const { ano, quinto, sexto } = await anoComTurmas(ctx)
    await service.addTeacher(A, quinto.id, PAULA, gestao)
    // A professora liga o ranking da turma dela; repetir não muda nada.
    expect(
      (await service.setClassRanking(A, quinto.id, { enabled: true }, professora)).rankingEnabled,
    ).toBe(true)
    expect(
      (await service.setClassRanking(A, quinto.id, { enabled: true }, professora)).rankingEnabled,
    ).toBe(true)
    // A turma de outra pessoa é como não existir; a gestão decide em todas.
    expect(
      await falha(() => service.setClassRanking(A, sexto.id, { enabled: true }, professora)),
    ).toBeInstanceOf(SchoolNotFoundError)
    expect(
      (await service.setClassRanking(A, sexto.id, { enabled: true }, gestao)).rankingEnabled,
    ).toBe(true)
    // Só o sim ou o não; a turma encerrada não muda mais.
    expect(
      await falha(() => service.setClassRanking(A, quinto.id, { enabled: 'sim' }, professora)),
    ).toBeInstanceOf(SchoolInvalidError)
    await service.closeClass(A, sexto.id, gestao)
    expect(
      await falha(() => service.setClassRanking(A, sexto.id, { enabled: false }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
    // O ano letivo que terminou não muda mais o ranking (a leitura dele também recusa).
    await service.updateYear(A, ano.id, { status: 'encerrado' }, gestao)
    expect(
      await falha(() => service.setClassRanking(A, quinto.id, { enabled: false }, gestao)),
    ).toBeInstanceOf(SchoolConflictError)
  })
})

describe('o contrato, as cobranças e a implantação para a gestão', () => {
  test('as contas do G5, o Pix só em aberto e a nota sem a chave', async () => {
    const ctx = await montar()
    const { service, admin, world, store, A, B } = ctx
    expect((await service.contract(A, gestao)).contract).toBeNull()
    const contrato = await admin.createContract(
      A,
      { seats: 88, startsOn: '2027-02-01', endsOn: '2027-12-31' },
      EQUIPE,
    )
    await admin.activate(A, contrato.id, EQUIPE)
    await admin.setModules(
      A,
      contrato.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: true }] },
      EQUIPE,
    )
    world.seatsUsed.set(A, 30)
    store.rows.push({
      ...structuredClone(store.rows.find((r) => r.acceptedUserId === BEATRIZ)!),
      id: store.id(),
      email: 'nova@escola.edu.br',
      status: 'pending',
      tokenHash: 'f'.repeat(64),
      acceptedUserId: null,
      acceptedName: null,
      acceptedAt: null,
      authLinkId: null,
    })
    store.rows.find((r) => r.acceptedUserId === BEATRIZ)!.status = 'ended'
    const { contract } = await service.contract(A, gestao)
    expect(contract).toMatchObject({
      id: contrato.id,
      status: 'ativo',
      seats: 88,
      seatsUsed: 30,
      seatsFree: 58,
      maxTeachers: 4,
      teachersActive: 3,
      teachersInvited: 1,
      teachersFree: 0,
      implantationCents: 149_000,
      startsOn: '2027-02-01',
      endsOn: '2027-12-31',
      noticeOn: null,
      noticeDays: 90,
      modules: [{ module: 'biblioteca_escolar', allClasses: true, classIds: [] }],
    })
    expect(contract?.monthly.totalCents).toBe(20 * 14_900 + 30 * 12_900 + 38 * 10_900)
    // E3: a unidade também diz as matrículas solicitadas (`reserved`), que contam no que cabe.
    expect((await service.unit(A, gestao)).seats).toEqual({
      contracted: 88,
      used: 30,
      reserved: 0,
      free: 58,
    })
    const marco = await admin.createCharge(
      A,
      contrato.id,
      { kind: 'mensal', month: '2027-03', pixText: 'PIX-MARCO' },
      EQUIPE,
    )
    const implantacao = await admin.createCharge(
      A,
      contrato.id,
      { kind: 'implantacao', pixText: 'PIX-IMPLANTACAO' },
      EQUIPE,
    )
    await admin.updateCharge(A, implantacao.id, { invoiceStorageKey: 'notas/ipe/impl.pdf' }, EQUIPE)
    await admin.markPaid(A, implantacao.id, {}, EQUIPE)
    const { charges } = await service.charges(A, gestao)
    expect(charges).toEqual([
      {
        id: marco.id,
        kind: 'mensal',
        month: '2027-03',
        seats: 88,
        amountCents: marco.amountCents,
        dueOn: '2027-03-10',
        status: 'aberta',
        pixText: 'PIX-MARCO',
        invoiceAvailable: false,
        paidAt: null,
      },
      {
        id: implantacao.id,
        kind: 'implantacao',
        month: '2026-12',
        seats: null,
        amountCents: 149_000,
        dueOn: '2026-12-10',
        status: 'paga',
        pixText: null,
        invoiceAvailable: true,
        paidAt: ctx.clock.now.toISOString(),
      },
    ])
    expect(JSON.stringify(charges)).not.toContain('notas/ipe')
    expect(JSON.stringify(charges)).not.toContain(EQUIPE.id)
    // B não vê o contrato nem as cobranças de A.
    expect((await service.contract(B, gestaoB)).contract).toBeNull()
    expect((await service.charges(B, gestaoB)).charges).toEqual([])
  })

  test('a implantação: os passos em ordem e quantos estão feitos', async () => {
    const ctx = await montar()
    const { service, admin, A, B } = ctx
    const contrato = await admin.createContract(A, { seats: 88, startsOn: '2027-02-01' }, EQUIPE)
    const aceito = await admin.createStep(
      A,
      contrato.id,
      { kind: 'passo', title: 'Contrato aceito' },
      EQUIPE,
    )
    await admin.createStep(
      A,
      contrato.id,
      { kind: 'encontro', title: 'Formação da equipe', scheduledAt: '2027-01-27T17:00:00.000Z' },
      EQUIPE,
    )
    await admin.updateStep(A, aceito.id, { done: true }, EQUIPE)
    const view = await service.implantation(A, coordenacao)
    expect([view.done, view.total]).toEqual([1, 2])
    expect(view.steps.map((s) => [s.kind, s.title, s.doneAt !== null])).toEqual([
      ['passo', 'Contrato aceito', true],
      ['encontro', 'Formação da equipe', false],
    ])
    // A3: o professor lê só os encontros (a Formação, P9), com as contas feitas sobre eles.
    const doProfessor = await service.implantation(A, professora)
    expect([doProfessor.done, doProfessor.total]).toEqual([0, 1])
    expect(doProfessor.steps.map((s) => [s.kind, s.title])).toEqual([
      ['encontro', 'Formação da equipe'],
    ])
    expect(await service.implantation(B, gestaoB)).toEqual({ steps: [], done: 0, total: 0 })
  })
})
