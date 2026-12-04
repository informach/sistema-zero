import { describe, expect, test } from 'bun:test'
import { SCHOOL_PRICE_BANDS } from '@sistemazero/core/school-pricing'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { InstitutionNotFoundError } from '../../src/domain/institution'
import {
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
} from '../../src/domain/school'
import { InMemoryInvitationStore, InMemoryStaffRepository, silentLogger } from '../fakes/in-memory'
import { acceptedStaff, InMemorySchoolWorld } from '../fakes/in-memory-school'

const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Júlio da Equipe' }
const MISSING = '99999999-9999-4999-8999-999999999999'
/** 88 vagas: 20 × R$ 149 + 30 × R$ 129 + 38 × R$ 109 = R$ 10.992,00 (o G5). */
const MES_88 = 20 * 14_900 + 30 * 12_900 + 38 * 10_900
const CONTRATO = { seats: 88, startsOn: '2027-02-01', endsOn: '2027-12-31' }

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
  const clock = { now: new Date('2026-12-04T15:00:00Z') }
  const service = new InstitutionSchoolAdminService({
    repo: world.staffRepository(),
    logger: silentLogger,
    clock: () => clock.now,
  })
  const criar = async (kind: 'escola' | 'clinica', name: string, slug: string) => {
    const created = await staff.createInstitution({
      kind,
      name,
      slug,
      contractModes: kind === 'escola' ? ['grade'] : ['codigo'],
      document: null,
      createdBy: ACTOR.id,
    })
    if (!created) throw new Error('seed')
    return created.id
  }
  const escola = await criar('escola', 'Escola Ipê Amarelo', 'escola-ipe-amarelo')
  const outra = await criar('escola', 'Colégio Jacarandá', 'colegio-jacaranda')
  const clinica = await criar('clinica', 'Clínica Antiga', 'clinica-antiga')
  return { staff, store, world, clock, service, escola, outra, clinica }
}

/** Uma turma gravada direto no banco de mentira (o espaço da escola cria pelo outro serviço). */
function turma(world: InMemorySchoolWorld, institutionId: string, name: string): string {
  const yearId = world.id()
  world.state.years.push({
    id: yearId,
    institutionId,
    label: `2027-${name}`,
    startsOn: '2027-02-01',
    endsOn: '2027-12-15',
    status: 'planejado',
    createdAt: world.now(),
    updatedAt: world.now(),
  })
  const id = world.id()
  world.state.classes.push({
    id,
    institutionId,
    schoolYearId: yearId,
    name,
    grade: 'ef5',
    shift: 'manha',
    capacity: 40,
    zappyRule: null,
    status: 'ativa',
    endedAt: null,
    createdAt: world.now(),
    updatedAt: world.now(),
  })
  return id
}

describe('o contrato da escola (equipe do Sistema Zero)', () => {
  test('o rascunho congela as faixas do dia e o preço do mês sai delas', async () => {
    const { service, escola } = await montar()
    const contrato = await service.createContract(escola, CONTRATO, ACTOR)
    expect(contrato).toMatchObject({
      status: 'rascunho',
      seats: 88,
      maxTeachers: 4,
      implantationCents: 149_000,
      startsOn: '2027-02-01',
      endsOn: '2027-12-31',
      noticeOn: null,
      modules: [],
      createdBy: ACTOR.id,
    })
    expect(contrato.priceBands).toEqual([...SCHOOL_PRICE_BANDS])
    expect(contrato.monthly.totalCents).toBe(MES_88)
    expect(contrato.monthly.lines.map((l) => l.seats)).toEqual([20, 30, 38])
    // Faixas próprias do contrato (a proposta negociada) valem no lugar das do dia.
    const proprias = await service.createContract(
      escola,
      {
        seats: 60,
        startsOn: '2027-02-01',
        priceBands: [
          { from: 1, to: 50, unitCents: 10_000 },
          { from: 51, to: null, unitCents: 5_000 },
        ],
        maxTeachers: 2,
        implantationCents: 0,
      },
      ACTOR,
    )
    expect(proprias.monthly.totalCents).toBe(50 * 10_000 + 10 * 5_000)
    expect([proprias.maxTeachers, proprias.implantationCents, proprias.endsOn]).toEqual([
      2,
      0,
      null,
    ])
  })

  test('as recusas do rascunho: vagas, professores, faixas, datas, tipo e escola', async () => {
    const { service, escola, clinica } = await montar()
    for (const input of [
      { ...CONTRATO, seats: 19 },
      { ...CONTRATO, seats: 20.5 },
      { ...CONTRATO, seats: 5001 },
      { ...CONTRATO, maxTeachers: 5 },
      { ...CONTRATO, maxTeachers: 0 },
      { ...CONTRATO, implantationCents: -1 },
      { ...CONTRATO, startsOn: '2027-02-30' },
      { ...CONTRATO, endsOn: '2027-01-31' },
      { ...CONTRATO, priceBands: [{ from: 1, to: 20, unitCents: 100 }] },
      { ...CONTRATO, priceBands: [] },
    ]) {
      expect({
        input,
        erro: await falha(() => service.createContract(escola, input, ACTOR)),
      }).toEqual({ input, erro: expect.any(SchoolInvalidError) })
    }
    expect(
      (
        (await falha(() =>
          service.createContract(
            escola,
            { ...CONTRATO, priceBands: [{ from: 1, to: 20, unitCents: 100 }] },
            ACTOR,
          ),
        )) as Error
      ).message,
    ).toContain('última faixa')
    expect(await falha(() => service.createContract(clinica, CONTRATO, ACTOR))).toBeInstanceOf(
      SchoolInvalidError,
    )
    expect(await falha(() => service.createContract(MISSING, CONTRATO, ACTOR))).toBeInstanceOf(
      InstitutionNotFoundError,
    )
  })

  test('ativar: um contrato em vigor por escola; vagas e professores nunca abaixo do que existe', async () => {
    const { service, world, store, escola, outra } = await montar()
    const a = await service.createContract(escola, CONTRATO, ACTOR)
    expect((await service.activate(escola, a.id, ACTOR)).status).toBe('ativo')
    // Repetir devolve igual.
    expect((await service.activate(escola, a.id, ACTOR)).status).toBe('ativo')
    const b = await service.createContract(escola, CONTRATO, ACTOR)
    const recusa = await falha(() => service.activate(escola, b.id, ACTOR))
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('contrato em vigor')
    expect((await service.view(escola)).contracts.find((c) => c.id === b.id)?.status).toBe(
      'rascunho',
    )
    // A outra escola tem o dela; o contrato de A não é alcançado pela outra.
    const c = await service.createContract(outra, CONTRATO, ACTOR)
    expect((await service.activate(outra, c.id, ACTOR)).status).toBe('ativo')
    expect(await falha(() => service.activate(outra, a.id, ACTOR))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // Em vigor: as faixas, a implantação e o começo ficam congelados.
    for (const input of [
      { priceBands: [{ from: 1, to: null, unitCents: 1 }] },
      { implantationCents: 0 },
      { startsOn: '2027-03-01' },
    ])
      expect(await falha(() => service.updateContract(escola, a.id, input, ACTOR))).toBeInstanceOf(
        SchoolConflictError,
      )
    expect((await service.updateContract(escola, a.id, { seats: 30 }, ACTOR)).seats).toBe(30)
    // As vagas nunca abaixo dos alunos com matrícula ativa.
    world.seatsUsed.set(escola, 40)
    expect(
      ((await falha(() => service.updateContract(escola, a.id, { seats: 30 }, ACTOR))) as Error)
        .message,
    ).toContain('matrícula ativa')
    // O limite de professores nunca abaixo dos convidados e aceitos.
    for (const n of [1, 2, 3])
      acceptedStaff(store, escola, {
        userId: `22222222-2222-4222-8222-00000000000${n}`,
        email: `prof${n}@ipe.edu.br`,
        name: `Professora ${n}`,
        role: 'professor',
      })
    expect(
      await falha(() => service.updateContract(escola, a.id, { maxTeachers: 2 }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      (await service.updateContract(escola, a.id, { maxTeachers: 3 }, ACTOR)).maxTeachers,
    ).toBe(3)
    // O rascunho também não é ativado com vagas abaixo do que existe.
    await service.end(escola, a.id, ACTOR)
    const pequeno = await service.createContract(escola, { ...CONTRATO, seats: 20 }, ACTOR)
    expect(await falha(() => service.activate(escola, pequeno.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
  })

  test('o aviso dá 90 dias; encerrar fecha o contrato, que não muda mais', async () => {
    const { service, escola, clock } = await montar()
    const a = await service.createContract(escola, CONTRATO, ACTOR)
    expect(await falha(() => service.notice(escola, a.id, {}, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    await service.activate(escola, a.id, ACTOR)
    const aviso = await service.notice(escola, a.id, { noticeOn: '2027-03-01' }, ACTOR)
    expect([aviso.status, aviso.noticeOn, aviso.endsOn]).toEqual([
      'em_aviso',
      '2027-03-01',
      '2027-05-30',
    ])
    expect((await service.notice(escola, a.id, { noticeOn: '2027-04-01' }, ACTOR)).noticeOn).toBe(
      '2027-03-01',
    )
    // Em aviso, só vagas e professores mudam.
    expect(
      await falha(() => service.updateContract(escola, a.id, { endsOn: '2027-12-31' }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
    expect((await service.updateContract(escola, a.id, { seats: 90 }, ACTOR)).seats).toBe(90)
    // Encerrar: o fim vira hoje, nunca antes do começo.
    const fim = await service.end(escola, a.id, ACTOR)
    expect([fim.status, fim.endsOn]).toEqual(['encerrado', '2027-02-01'])
    expect((await service.end(escola, a.id, ACTOR)).status).toBe('encerrado')
    expect(
      await falha(() => service.updateContract(escola, a.id, { seats: 50 }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(await falha(() => service.activate(escola, a.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    // Sem data, o aviso é de hoje (São Paulo); antes do começo, o fim fica no começo.
    const b = await service.createContract(escola, CONTRATO, ACTOR)
    await service.activate(escola, b.id, ACTOR)
    const hoje = await service.notice(escola, b.id, {}, ACTOR)
    expect([hoje.noticeOn, hoje.endsOn]).toEqual(['2026-12-04', '2027-03-04'])
    clock.now = new Date('2027-06-10T15:00:00Z')
    expect((await service.end(escola, b.id, ACTOR)).endsOn).toBe('2027-03-04')
  })

  test('as bibliotecas: turmas da própria escola, todas ou as escolhidas', async () => {
    const { service, world, escola, outra } = await montar()
    const a = await service.createContract(escola, CONTRATO, ACTOR)
    const quinto = turma(world, escola, '5º A')
    const deOutra = turma(world, outra, '5º B')
    const { modules } = await service.setModules(
      escola,
      a.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [quinto] }] },
      ACTOR,
    )
    expect(modules).toEqual([
      { module: 'biblioteca_escolar', allClasses: false, classIds: [quinto] },
    ])
    for (const item of [
      { module: 'biblioteca_escolar', allClasses: true, classIds: [quinto] },
      { module: 'biblioteca_escolar', allClasses: false, classIds: [] },
      { module: 'biblioteca_escolar', allClasses: false, classIds: [deOutra] },
      { module: 'biblioteca_escolar', allClasses: false, classIds: ['nao-e-uuid'] },
      { module: 'outra_biblioteca', allClasses: true },
    ])
      expect(
        await falha(() => service.setModules(escola, a.id, { modules: [item] }, ACTOR)),
      ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() =>
        service.setModules(
          escola,
          a.id,
          {
            modules: [
              { module: 'biblioteca_escolar', allClasses: true },
              { module: 'biblioteca_escolar', allClasses: true },
            ],
          },
          ACTOR,
        ),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    const todas = await service.setModules(
      escola,
      a.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: true }] },
      ACTOR,
    )
    expect(todas.modules).toEqual([
      { module: 'biblioteca_escolar', allClasses: true, classIds: [] },
    ])
    expect((await service.setModules(escola, a.id, { modules: [] }, ACTOR)).modules).toEqual([])
    await service.end(escola, a.id, ACTOR)
    expect(
      await falha(() => service.setModules(escola, a.id, { modules: [] }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
  })
})

describe('as cobranças da escola', () => {
  test('o mês pelas faixas congeladas e as vagas da hora; a implantação uma vez', async () => {
    const { service, escola } = await montar()
    const rascunho = await service.createContract(escola, CONTRATO, ACTOR)
    expect(
      await falha(() =>
        service.createCharge(escola, rascunho.id, { kind: 'mensal', month: '2027-03' }, ACTOR),
      ),
    ).toBeInstanceOf(SchoolConflictError)
    await service.activate(escola, rascunho.id, ACTOR)
    const marco = await service.createCharge(
      escola,
      rascunho.id,
      { kind: 'mensal', month: '2027-03', pixText: '  00020126PIX-COPIA-E-COLA  ' },
      ACTOR,
    )
    expect(marco).toMatchObject({
      kind: 'mensal',
      month: '2027-03',
      seats: 88,
      amountCents: MES_88,
      dueOn: '2027-03-10',
      status: 'aberta',
      pixText: '00020126PIX-COPIA-E-COLA',
      invoiceStorageKey: null,
      paidAt: null,
    })
    expect(
      await falha(() =>
        service.createCharge(escola, rascunho.id, { kind: 'mensal', month: '2027-03' }, ACTOR),
      ),
    ).toBeInstanceOf(SchoolConflictError)
    for (const input of [
      { kind: 'mensal', month: '2026-12' },
      { kind: 'mensal', month: '2028-01' },
      { kind: 'mensal', month: '2027-13' },
      { kind: 'mensal' },
      { kind: 'avulsa', month: '2027-04' },
      { kind: 'mensal', month: '2027-04', dueOn: '2027-04-31' },
      { kind: 'mensal', month: '2027-04', pixText: 'x'.repeat(1001) },
    ])
      expect(
        await falha(() => service.createCharge(escola, rascunho.id, input, ACTOR)),
      ).toBeInstanceOf(SchoolInvalidError)
    // Mais vagas no contrato: a cobrança nova usa as vagas da hora; a de março fica como foi.
    await service.updateContract(escola, rascunho.id, { seats: 101 }, ACTOR)
    const abril = await service.createCharge(
      escola,
      rascunho.id,
      { kind: 'mensal', month: '2027-04', dueOn: '2027-04-05' },
      ACTOR,
    )
    expect([abril.seats, abril.amountCents, abril.dueOn]).toEqual([
      101,
      MES_88 + 12 * 10_900 + 8_900,
      '2027-04-05',
    ])
    // A implantação: o valor do contrato, no mês de hoje, uma vez só.
    const implantacao = await service.createCharge(
      escola,
      rascunho.id,
      { kind: 'implantacao' },
      ACTOR,
    )
    expect([implantacao.seats, implantacao.amountCents, implantacao.month]).toEqual([
      null,
      149_000,
      '2026-12',
    ])
    expect(
      await falha(() =>
        service.createCharge(escola, rascunho.id, { kind: 'implantacao', month: '2027-01' }, ACTOR),
      ),
    ).toBeInstanceOf(SchoolConflictError)
    const view = await service.view(escola)
    expect(view.charges.map((c) => c.month)).toEqual(['2027-04', '2027-03', '2026-12'])
  })

  test('Pix e nota à mão, pagar e cancelar; a cancelada pode ser feita de novo', async () => {
    const { service, escola, outra, clock } = await montar()
    const contrato = await service.createContract(escola, CONTRATO, ACTOR)
    await service.activate(escola, contrato.id, ACTOR)
    const marco = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-03' },
      ACTOR,
    )
    const comPix = await service.updateCharge(
      escola,
      marco.id,
      { pixText: 'PIX-123', invoiceStorageKey: 'escolas/ipe/notas/2027-03.pdf' },
      ACTOR,
    )
    expect([comPix.pixText, comPix.invoiceStorageKey]).toEqual([
      'PIX-123',
      'escolas/ipe/notas/2027-03.pdf',
    ])
    for (const key of ['../segredo.pdf', 'com espaco.pdf', '/absoluta.pdf'])
      expect(
        await falha(() =>
          service.updateCharge(escola, marco.id, { invoiceStorageKey: key }, ACTOR),
        ),
      ).toBeInstanceOf(SchoolInvalidError)
    // A cobrança de A não é alcançada pela outra escola.
    expect(await falha(() => service.markPaid(outra, marco.id, {}, ACTOR))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    const paga = await service.markPaid(escola, marco.id, {}, ACTOR)
    expect([paga.status, paga.paidAt]).toEqual(['paga', clock.now.toISOString()])
    expect((await service.markPaid(escola, marco.id, {}, ACTOR)).paidAt).toBe(paga.paidAt)
    // Paga: o Pix e o vencimento não mudam; a nota pode chegar depois; não se cancela.
    expect(
      await falha(() => service.updateCharge(escola, marco.id, { pixText: 'outro' }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
    expect(
      (await service.updateCharge(escola, marco.id, { invoiceStorageKey: null }, ACTOR))
        .invoiceStorageKey,
    ).toBeNull()
    expect(await falha(() => service.cancelCharge(escola, marco.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    // Cancelar a de abril libera o mês para uma nova.
    const abril = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-04' },
      ACTOR,
    )
    expect((await service.cancelCharge(escola, abril.id, ACTOR)).status).toBe('cancelada')
    expect((await service.cancelCharge(escola, abril.id, ACTOR)).status).toBe('cancelada')
    expect(await falha(() => service.markPaid(escola, abril.id, {}, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    expect(
      await falha(() => service.updateCharge(escola, abril.id, { pixText: 'x' }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
    const deNovo = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-04' },
      ACTOR,
    )
    expect(deNovo.status).toBe('aberta')
    const pagaEm = await service.markPaid(
      escola,
      deNovo.id,
      { paidAt: '2027-04-09T13:00:00.000Z' },
      ACTOR,
    )
    expect(pagaEm.paidAt).toBe('2027-04-09T13:00:00.000Z')
    expect(await falha(() => service.markPaid(escola, MISSING, {}, ACTOR))).toBeInstanceOf(
      SchoolNotFoundError,
    )
  })
})

describe('a implantação da escola', () => {
  test('passos e encontros em ordem, feito e desfeito, apagar', async () => {
    const { service, escola, outra, clock } = await montar()
    const contrato = await service.createContract(escola, CONTRATO, ACTOR)
    const passo = await service.createStep(
      escola,
      contrato.id,
      { kind: 'passo', title: '  Criar as turmas  ', detail: '4º A, 5º A, 5º B e 6º A.' },
      ACTOR,
    )
    const encontro = await service.createStep(
      escola,
      contrato.id,
      {
        kind: 'encontro',
        title: 'Formação da equipe',
        scheduledAt: '2027-01-27T17:00:00.000Z',
      },
      ACTOR,
    )
    expect([passo.title, passo.sort, encontro.sort, encontro.scheduledAt]).toEqual([
      'Criar as turmas',
      0,
      1,
      '2027-01-27T17:00:00.000Z',
    ])
    for (const input of [
      { kind: 'tarefa', title: 'Outro' },
      { kind: 'passo', title: 'x' },
      { kind: 'passo', title: 'Passo', detail: 'x'.repeat(301) },
      { kind: 'encontro', title: 'Encontro', scheduledAt: 'amanhã' },
      { kind: 'passo', title: 'Passo', sort: 1000 },
    ])
      expect(
        await falha(() => service.createStep(escola, contrato.id, input, ACTOR)),
      ).toBeInstanceOf(SchoolInvalidError)
    const feito = await service.updateStep(escola, passo.id, { done: true }, ACTOR)
    expect(feito.doneAt).toBe(clock.now.toISOString())
    clock.now = new Date('2026-12-05T15:00:00Z')
    expect((await service.updateStep(escola, passo.id, { done: true }, ACTOR)).doneAt).toBe(
      feito.doneAt,
    )
    expect((await service.updateStep(escola, passo.id, { done: false }, ACTOR)).doneAt).toBeNull()
    expect(
      (await service.updateStep(escola, encontro.id, { sort: 0, detail: '' }, ACTOR)).detail,
    ).toBeNull()
    expect((await service.view(escola)).steps.map((s) => s.id)).toEqual([passo.id, encontro.id])
    // O passo de A não é alcançado pela outra escola.
    expect(
      await falha(() => service.updateStep(outra, passo.id, { done: true }, ACTOR)),
    ).toBeInstanceOf(SchoolNotFoundError)
    expect(await falha(() => service.deleteStep(outra, passo.id, ACTOR))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    await service.deleteStep(escola, passo.id, ACTOR)
    expect((await service.view(escola)).steps.map((s) => s.id)).toEqual([encontro.id])
    expect(
      await falha(() =>
        service.createStep(escola, MISSING, { kind: 'passo', title: 'Passo' }, ACTOR),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
  })

  test('o bloco do Admin: a unidade, os contratos, as cobranças, a implantação e as contagens', async () => {
    const { service, staff, store, world, escola } = await montar()
    await staff.updateInstitution(escola, { unitName: 'Unidade Centro' })
    world.seatsUsed.set(escola, 12)
    acceptedStaff(store, escola, {
      userId: '22222222-2222-4222-8222-000000000001',
      email: 'prof1@ipe.edu.br',
      name: 'Paula',
      role: 'professor',
    })
    const view = await service.view(escola)
    expect(view).toEqual({
      unitName: 'Unidade Centro',
      contracts: [],
      charges: [],
      steps: [],
      seatsUsed: 12,
      teachers: { active: 1, invited: 0 },
    })
  })
})
