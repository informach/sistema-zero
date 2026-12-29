import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import type {
  SchoolBadgeIssueRequest,
  SchoolLearnerProfileRequest,
  SchoolProfileLink,
  SchoolProfileResolveRequest,
  SchoolTicketIssueRequest,
} from '@sistemazero/core/institutions'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolAccessService } from '../../src/application/institution-school-access.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { InstitutionSchoolStudentsService } from '../../src/application/institution-school-students.service'
import { type GatewayResult, UpstreamUnavailableError } from '../../src/domain/invitation'
import {
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
} from '../../src/domain/school'
import type {
  SchoolAccessGateway,
  SchoolProfileLinksRepository,
} from '../../src/domain/school-access'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  silentLogger,
} from '../fakes/in-memory'
import { acceptedStaff, InMemorySchoolWorld } from '../fakes/in-memory-school'

const EQUIPE = { id: '11111111-1111-4111-8111-111111111111', name: 'Júlio da Equipe' }
const pessoa = (n: number) => `22222222-2222-4222-8222-${String(n).padStart(12, '0')}`
const RENATA = pessoa(1)
const PAULA = pessoa(3)
const SERGIO = pessoa(7)
const gestao: SchoolActor = { userId: RENATA, name: 'Renata', roles: ['gestao'] }
const professora: SchoolActor = { userId: PAULA, name: 'Paula', roles: ['professor'] }
const gestaoB: SchoolActor = { userId: SERGIO, name: 'Sérgio', roles: ['gestao'] }
const perfil = (n: number) => `33333333-3333-4333-8333-${String(n).padStart(12, '0')}`

async function falha(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn()
  } catch (error) {
    return error
  }
  throw new Error('deveria ter falhado')
}

/** O Auth de mentira do acesso da escola: grava os pedidos e responde como as rotas internas. */
class FakeSchoolAccessAuth implements SchoolAccessGateway {
  down = false
  readonly profiles = new Map<string, string>()
  readonly links = new Map<string, SchoolProfileLink>()
  readonly calls: string[] = []
  readonly ticketRequests: SchoolTicketIssueRequest[] = []
  readonly badgeRequests: SchoolBadgeIssueRequest[] = []
  readonly revoked: string[] = []
  deviceStatus = 201
  revokeAnswer = true
  private seq = 0
  private fail(): GatewayResult {
    return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
  }
  async ensureLearnerProfile(input: SchoolLearnerProfileRequest) {
    this.calls.push(`perfil:${input.registrationId}`)
    if (this.down) return this.fail()
    let profileId = this.profiles.get(input.registrationId)
    const created = !profileId
    if (!profileId) {
      profileId = perfil(++this.seq)
      this.profiles.set(input.registrationId, profileId)
      this.links.set(input.registrationId, {
        institutionId: input.institutionId,
        registrationId: input.registrationId,
        profileId,
        provisional: true,
      })
    }
    return { status: created ? 201 : 200, body: { profileId, provisional: true, created } }
  }
  async resolveSchoolProfiles(input: SchoolProfileResolveRequest) {
    this.calls.push('resolve')
    if (this.down) return this.fail()
    const links = [...this.links.values()].filter((link) =>
      'registrationIds' in input
        ? input.registrationIds.includes(link.registrationId)
        : link.profileId === input.profileId &&
          (!input.institutionId || link.institutionId === input.institutionId),
    )
    return { status: 200, body: { links } }
  }
  async issueSchoolTickets(input: SchoolTicketIssueRequest) {
    this.ticketRequests.push(input)
    if (this.down) return this.fail()
    return {
      status: 200,
      body: {
        tickets: input.items.map((item, i) =>
          this.links.get(item.registrationId)?.provisional === false
            ? { registrationId: item.registrationId, outcome: 'redeemed' }
            : this.profiles.has(item.registrationId)
              ? {
                  registrationId: item.registrationId,
                  outcome: 'issued',
                  code: `K7QM-4P${i}X`,
                  expiresAt: '2027-04-02T15:00:00.000Z',
                }
              : { registrationId: item.registrationId, outcome: 'no_profile' },
        ),
      },
    }
  }
  async issueSchoolBadges(input: SchoolBadgeIssueRequest) {
    this.badgeRequests.push(input)
    if (this.down) return this.fail()
    return {
      status: 200,
      body: {
        badges: input.items.map((item, i) => ({
          registrationId: item.registrationId,
          outcome: 'issued',
          badgeId: perfil(900 + i),
          nickname: item.fullName.split(' ')[0],
          code: `QM7 4P${i}`,
          qr: `SZE1-${'A'.repeat(32)}`,
          validThrough: input.validThrough,
        })),
      },
    }
  }
  async revokeSchoolLearner(input: { institutionId: string; registrationId: string }) {
    this.revoked.push(input.registrationId)
    return this.down ? this.fail() : { status: 200, body: { ok: true } }
  }
  async createSchoolDeviceCode(input: { label: string }) {
    if (this.down) return this.fail()
    if (input.label.trim().length < 2)
      return {
        status: 400,
        body: {
          error: { code: 'VALIDATION_ERROR', message: 'Dê um nome de 2 a 40 letras ao tablet.' },
        },
      }
    return {
      status: this.deviceStatus,
      body: { code: 'ES4-8273', expiresAt: '2027-03-09T15:10:00.000Z' },
    }
  }
  async listSchoolDevices() {
    return {
      status: 200,
      body: {
        devices: [
          {
            id: perfil(800),
            label: 'Tablet 07',
            location: null,
            status: 'pronto',
            statusLabel: 'Pronto',
          },
          { id: perfil(801), label: 'Torto', status: 'quebrado' },
        ],
      },
    }
  }
  async revokeSchoolDevice() {
    return { status: 200, body: { revoked: this.revokeAnswer } }
  }
}

async function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const world = new InMemorySchoolWorld(staff, store)
  const gateway = new FakeInstitutionsGateway()
  const auth = new FakeSchoolAccessAuth()
  const clock = { now: new Date('2027-03-09T15:00:00Z') }
  world.clock = () => clock.now
  const links: SchoolProfileLinksRepository = {
    async apply(list) {
      let changed = 0
      for (const link of list)
        for (const e of world.state.enrollments)
          if (
            e.institutionId === link.institutionId &&
            e.registrationId === link.registrationId &&
            e.status !== 'encerrada' &&
            e.profileId !== link.profileId
          ) {
            e.profileId = link.profileId
            changed++
          }
      return changed
    },
    async hasOpenEnrollment(institutionId, profileId) {
      return world.state.enrollments.some(
        (e) =>
          e.institutionId === institutionId &&
          e.profileId === profileId &&
          e.status !== 'encerrada',
      )
    },
  }
  const access = new InstitutionSchoolAccessService({
    tenant: (id) => world.tenant(id),
    gateway: Object.assign(Object.create(auth), {
      checkStaffLink: gateway.checkStaffLink.bind(gateway),
    }),
    links,
    logger: silentLogger,
  })
  const deps = {
    tenant: (id: string) => world.tenant(id),
    gateway,
    logger: silentLogger,
    clock: () => clock.now,
    staff: world.staffRepository(),
  }
  const schools = new InstitutionSchoolService(deps)
  const students = new InstitutionSchoolStudentsService({ ...deps, profiles: access })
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
    [A, PAULA, 'professor', 'Paula Ribeiro'],
    [B, SERGIO, 'gestao', 'Sérgio'],
  ] as const)
    acceptedStaff(store, institutionId, {
      userId,
      role,
      name,
      email: `${name.split(' ')[0]?.toLowerCase()}@escola.edu.br`,
    })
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
  const contrato = await admin.createContract(A, { seats: 20, startsOn: '2027-02-01' }, EQUIPE)
  await admin.activate(A, contrato.id, EQUIPE)
  const { batch } = await students.preview(
    A,
    {
      fileName: 'alunos.csv',
      csv: [
        'nome;turma;nascimento',
        'Theo Almeida Costa;5º ano B;14/03/2016',
        'Bruno Tavares;5º ano B;21/08/2016',
      ].join('\n'),
    },
    gestao,
  )
  await students.apply(A, batch.id, gestao)
  const lista = (await students.students(A, gestao)).students
  const theo = lista.find((s) => s.fullName === 'Theo Almeida Costa')
  const bruno = lista.find((s) => s.fullName === 'Bruno Tavares')
  if (!theo?.enrollment || !bruno?.enrollment) throw new Error('seed')
  return { world, auth, gateway, access, students, A, B, ano, quinto, theo, bruno }
}

/**
 * Mais alunos ativos na turma do Theo, direto no mundo de mentira (o contrato de 20 vagas não
 * deixaria ativar tantos pela tela). `profiled` decide se a matrícula já tem o perfil do Auth.
 */
function semear(
  world: InMemorySchoolWorld,
  theo: { registrationId: string },
  names: readonly string[],
  profiled: boolean,
) {
  const baseRegistration = world.state.registrations.find((r) => r.id === theo.registrationId)
  const baseEnrollment = world.state.enrollments.find(
    (e) => e.registrationId === theo.registrationId,
  )
  if (!baseRegistration || !baseEnrollment) throw new Error('seed')
  return names.map((fullName, i) => {
    const registrationId = `55555555-5555-4555-8555-${String(i + 1).padStart(12, '0')}`
    const enrollmentId = `66666666-6666-4666-8666-${String(i + 1).padStart(12, '0')}`
    world.state.registrations.push({
      ...baseRegistration,
      id: registrationId,
      stableKey: `nome:${registrationId}`,
      nameKey: `nome:${registrationId}`,
      fullName,
    })
    world.state.enrollments.push({
      ...baseEnrollment,
      id: enrollmentId,
      registrationId,
      status: 'ativa',
      activatedAt: '2027-03-09T15:00:00.000Z',
      profileId: profiled ? perfil(500 + i) : null,
    })
    return { registrationId, enrollmentId, fullName }
  })
}

describe('o perfil do aluno no Auth (E5)', () => {
  test('ativar cria o perfil pela matrícula e guarda o profile_id; o Auth fora deixa para depois', async () => {
    const ctx = await montar()
    const { students, auth, A, theo, bruno } = ctx
    const ativado = await students.activate(A, theo.enrollment?.id ?? '', gestao)
    expect(ativado.student.enrollment?.profileId).toBe(perfil(1))
    expect(auth.calls).toEqual([`perfil:${theo.registrationId}`])
    auth.down = true
    const semAuth = await students.activate(A, bruno.enrollment?.id ?? '', gestao)
    expect(semAuth.student.enrollment).toMatchObject({ status: 'ativa', profileId: null })
    auth.down = false
    // Ativar de novo (a ativa devolve igual) tenta o perfil outra vez.
    const deNovo = await students.activate(A, bruno.enrollment?.id ?? '', gestao)
    expect(deNovo.student.enrollment?.profileId).toBe(perfil(2))
    // A ativa com perfil não chama o Auth de novo.
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    expect(auth.calls.filter((c) => c === `perfil:${theo.registrationId}`)).toHaveLength(1)
  })

  test('encerrar a matrícula para o bilhete, o crachá e a sessão no Auth', async () => {
    const { students, auth, A, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    await students.end(A, theo.enrollment?.id ?? '', gestao)
    expect(auth.revoked).toEqual([theo.registrationId])
  })

  test('o aluno que entra com o perfil da família corrige a matrícula pelo Auth', async () => {
    const { students, auth, access, world, A, B, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    const familia = perfil(50)
    // Com a matrícula já no perfil, nada vai ao Auth.
    expect(await access.syncStudentProfile(A, perfil(1))).toBe(false)
    expect(auth.calls).not.toContain('resolve')
    auth.links.set(theo.registrationId, {
      institutionId: A,
      registrationId: theo.registrationId,
      profileId: familia,
      provisional: false,
    })
    expect(await access.syncStudentProfile(A, familia)).toBe(true)
    expect(
      world.state.enrollments.find((e) => e.registrationId === theo.registrationId)?.profileId,
    ).toBe(familia)
    // O perfil de outra escola não muda nada aqui.
    expect(await access.syncStudentProfile(B, familia)).toBe(false)
  })

  test('lote F: depois do bilhete, a correção pelo perfil acerta as matrículas e repetir não muda', async () => {
    const { students, auth, access, world, A, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    const familia = perfil(51)
    // Sem vínculo no Auth para o perfil: nada muda.
    expect(await access.syncProfileLinks(familia)).toBe(0)
    auth.links.set(theo.registrationId, {
      institutionId: A,
      registrationId: theo.registrationId,
      profileId: familia,
      provisional: false,
    })
    expect(await access.syncProfileLinks(familia.toUpperCase())).toBe(1)
    expect(
      world.state.enrollments.find((e) => e.registrationId === theo.registrationId)?.profileId,
    ).toBe(familia)
    expect(await access.syncProfileLinks(familia)).toBe(0)
    // O Auth fora: indisponível, nunca "nada mudou".
    auth.down = true
    expect(await falha(() => access.syncProfileLinks(familia))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
  })

  test('revisão do lote F: a segunda correção (o bilhete já usado, aberto de novo) não muda nada', async () => {
    const { students, auth, access, world, A, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    const familia = perfil(52)
    auth.links.set(theo.registrationId, {
      institutionId: A,
      registrationId: theo.registrationId,
      profileId: familia,
      provisional: false,
    })
    expect(await access.syncProfileLinks(familia)).toBe(1)
    const depoisDaPrimeira = JSON.stringify(world.state.enrollments)
    const chamadas = auth.calls.length
    // De novo, logo depois: o Auth é lido outra vez, e nenhuma matrícula muda.
    expect(await access.syncProfileLinks(familia)).toBe(0)
    expect(JSON.stringify(world.state.enrollments)).toBe(depoisDaPrimeira)
    expect(auth.calls.slice(chamadas)).toEqual(['resolve'])
  })
})

describe('bilhetes e crachás (G10)', () => {
  test('os bilhetes da turma: cada aluno com o código, o perfil que faltava antes', async () => {
    const { access, students, auth, A, quinto, theo, bruno } = await montar()
    auth.down = true
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    await students.activate(A, bruno.enrollment?.id ?? '', gestao)
    auth.down = false
    const { tickets } = await access.tickets(A, quinto.id, {}, gestao)
    expect(tickets).toEqual([
      {
        enrollmentId: bruno.enrollment?.id ?? '',
        studentName: 'Bruno Tavares',
        className: '5º ano B',
        outcome: 'issued',
        code: 'K7QM-4P0X',
        expiresAt: '2027-04-02T15:00:00.000Z',
      },
      {
        enrollmentId: theo.enrollment?.id ?? '',
        studentName: 'Theo Almeida Costa',
        className: '5º ano B',
        outcome: 'issued',
        code: 'K7QM-4P1X',
        expiresAt: '2027-04-02T15:00:00.000Z',
      },
    ])
    expect(auth.ticketRequests[0]).toMatchObject({
      institutionId: A,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: RENATA,
    })
    expect(auth.ticketRequests[0]?.items[1]).toEqual({
      registrationId: theo.registrationId,
      className: '5º ano B',
      fullName: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    // Só os escolhidos (que precisam estar ativos na turma).
    const um = await access.tickets(
      A,
      quinto.id,
      { enrollmentIds: [theo.enrollment?.id ?? ''] },
      gestao,
    )
    expect(um.tickets.map((t) => t.studentName)).toEqual(['Theo Almeida Costa'])
    expect(
      await falha(() =>
        access.tickets(
          A,
          quinto.id,
          { enrollmentIds: ['44444444-4444-4444-8444-444444444444'] },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
  })

  test('os escolhidos são achados pelo id, mesmo no fim do alfabeto de uma turma grande', async () => {
    const { access, world, A, quinto, theo } = await montar()
    const turma = semear(
      world,
      theo,
      [
        ...Array.from({ length: 90 }, (_, i) => `Aluno ${String(i + 1).padStart(3, '0')}`),
        'Zuleica Zanetti',
      ],
      true,
    )
    const zuleica = turma.at(-1)
    if (!zuleica) throw new Error('seed')
    const { tickets } = await access.tickets(
      A,
      quinto.id,
      { enrollmentIds: [zuleica.enrollmentId.toUpperCase()] },
      gestao,
    )
    expect(tickets.map((t) => [t.enrollmentId, t.studentName])).toEqual([
      [zuleica.enrollmentId, 'Zuleica Zanetti'],
    ])
    const { badges } = await access.badges(
      A,
      quinto.id,
      { enrollmentIds: [zuleica.enrollmentId] },
      gestao,
    )
    expect(badges.map((b) => b.enrollmentId)).toEqual([zuleica.enrollmentId])
    // Id que não é uuid, ou de outra turma: 400, sem consulta quebrada.
    expect(
      await falha(() => access.tickets(A, quinto.id, { enrollmentIds: ['nao-e-id'] }, gestao)),
    ).toBeInstanceOf(SchoolInvalidError)
  })

  test('os perfis que faltavam vão ao Auth 5 de cada vez; sem todos eles, nenhum código sai', async () => {
    const { access, auth, world, A, quinto, theo } = await montar()
    const turma = semear(
      world,
      theo,
      Array.from({ length: 12 }, (_, i) => `Aluna ${String(i + 1).padStart(2, '0')}`),
      false,
    )
    const ensure = auth.ensureLearnerProfile.bind(auth)
    let inFlight = 0
    let peak = 0
    let failFor: string | null = turma[7]?.registrationId ?? null
    auth.ensureLearnerProfile = async (input) => {
      inFlight++
      peak = Math.max(peak, inFlight)
      await Bun.sleep(5)
      inFlight--
      if (input.registrationId === failFor)
        return { status: 504, body: { error: { code: 'GATEWAY_TIMEOUT' } } }
      return ensure(input)
    }
    const ids = turma.map((t) => t.enrollmentId)
    expect(
      await falha(() => access.tickets(A, quinto.id, { enrollmentIds: ids }, gestao)),
    ).toBeInstanceOf(UpstreamUnavailableError)
    expect(auth.ticketRequests).toEqual([])
    expect(peak).toBe(5)
    // Com o Auth de volta, os mesmos alunos imprimem (os perfis que vieram já ficaram guardados).
    failFor = null
    const { tickets } = await access.tickets(A, quinto.id, { enrollmentIds: ids }, gestao)
    expect(tickets).toHaveLength(12)
    expect(tickets.every((t) => t.outcome === 'issued')).toBe(true)
  })

  test('os perfis que faltavam demoraram demais: a impressão para antes de emitir', async () => {
    const { world, auth, gateway, A, quinto, theo } = await montar()
    const turma = semear(
      world,
      theo,
      Array.from({ length: 10 }, (_, i) => `Aluna ${String(i + 1).padStart(2, '0')}`),
      false,
    )
    let now = new Date('2027-03-09T15:00:00Z').getTime()
    const ensure = auth.ensureLearnerProfile.bind(auth)
    auth.ensureLearnerProfile = async (input) => {
      now += 4_000
      return ensure(input)
    }
    const access = new InstitutionSchoolAccessService({
      tenant: (id) => world.tenant(id),
      gateway: Object.assign(Object.create(auth), {
        checkStaffLink: gateway.checkStaffLink.bind(gateway),
      }),
      links: { apply: async () => 0, hasOpenEnrollment: async () => false },
      logger: silentLogger,
      clock: () => new Date(now),
    })
    expect(
      await falha(() =>
        access.tickets(A, quinto.id, { enrollmentIds: turma.map((t) => t.enrollmentId) }, gestao),
      ),
    ).toBeInstanceOf(UpstreamUnavailableError)
    expect(auth.ticketRequests).toEqual([])
  })

  test('só a gestão e a coordenação imprimem, e só na escola delas', async () => {
    const { access, students, A, B, quinto, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    expect(await falha(() => access.tickets(A, quinto.id, {}, professora))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(await falha(() => access.badges(A, quinto.id, {}, gestaoB))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(await falha(() => access.tickets(B, quinto.id, {}, gestaoB))).toBeInstanceOf(
      SchoolNotFoundError,
    )
  })

  test('os crachás valem o ano letivo da turma; ano encerrado não imprime', async () => {
    const { access, students, auth, world, A, quinto, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    const { badges } = await access.badges(A, quinto.id, {}, gestao)
    expect(badges).toEqual([
      {
        enrollmentId: theo.enrollment?.id ?? '',
        className: '5º ano B',
        outcome: 'issued',
        nickname: 'Theo',
        code: 'QM7 4P0',
        qr: `SZE1-${'A'.repeat(32)}`,
        validThrough: '2027-12-15',
      },
    ])
    expect(auth.badgeRequests[0]?.validThrough).toBe('2027-12-15')
    for (const year of world.state.years) year.status = 'encerrado'
    expect(await falha(() => access.badges(A, quinto.id, {}, gestao))).toBeInstanceOf(
      SchoolConflictError,
    )
  })

  test('o Auth fora: 502, nada impresso', async () => {
    const { access, students, auth, A, quinto, theo } = await montar()
    await students.activate(A, theo.enrollment?.id ?? '', gestao)
    auth.down = true
    expect(await falha(() => access.tickets(A, quinto.id, {}, gestao))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
  })
})

describe('tablets da escola (G11)', () => {
  test('quem trabalha na escola gera o código; a frase do Auth volta no 400', async () => {
    const { access, A } = await montar()
    expect(
      await access.deviceCode(A, { label: 'Tablet 07', location: 'Sala' }, professora),
    ).toEqual({
      code: 'ES4-8273',
      expiresAt: '2027-03-09T15:10:00.000Z',
    })
    const erro = await falha(() => access.deviceCode(A, { label: 'x' }, gestao))
    expect(erro).toBeInstanceOf(SchoolInvalidError)
    expect((erro as Error).message).toBe('Dê um nome de 2 a 40 letras ao tablet.')
    expect(await falha(() => access.deviceCode(A, { label: 'Tablet' }, gestaoB))).toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('a lista só com o que está no formato; desligar o que não é da escola é 404', async () => {
    const { access, auth, A } = await montar()
    expect((await access.devices(A, gestao)).devices.map((d) => d.label)).toEqual(['Tablet 07'])
    expect(await falha(() => access.devices(A, professora))).toBeInstanceOf(ForbiddenError)
    expect(await access.revokeDevice(A, perfil(800), gestao)).toEqual({ revoked: true })
    auth.revokeAnswer = false
    expect(await falha(() => access.revokeDevice(A, perfil(800), gestao))).toBeInstanceOf(
      SchoolNotFoundError,
    )
  })
})
