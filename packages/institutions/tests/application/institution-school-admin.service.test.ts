import { describe, expect, test } from 'bun:test'
import {
  SCHOOL_MAX_IMPLANTATION_CENTS,
  SCHOOL_MAX_UNIT_CENTS,
  SCHOOL_PRICE_BANDS,
} from '@sistemazero/core/school-pricing'
import {
  type ContractInput,
  InstitutionSchoolAdminService,
} from '../../src/application/institution-school-admin.service'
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
  const repo = world.staffRepository()
  const service = new InstitutionSchoolAdminService({
    repo,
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
  return { staff, store, world, clock, repo, service, escola, outra, clinica }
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
    ageBand: 'construtor',
    rankingEnabled: false,
    multiplayerEnabled: false,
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

  test('os tetos do preço: a vaga, a implantação e o total do mês que cabe numa cobrança', async () => {
    const { service, world, escola } = await montar()
    const teto = (unitCents: number) => [{ from: 1, to: null, unitCents }]
    const casos: [ContractInput, string][] = [
      [{ ...CONTRATO, priceBands: teto(SCHOOL_MAX_UNIT_CENTS + 1) }, 'R$ 10.000,00'],
      [{ ...CONTRATO, implantationCents: SCHOOL_MAX_IMPLANTATION_CENTS + 1 }, 'R$ 100.000,00'],
      [{ ...CONTRATO, implantationCents: 2 ** 31 }, 'R$ 100.000,00'],
      // 5.000 vagas a R$ 10.000,00 dariam R$ 50 milhões no mês: passa do integer da cobrança.
      [
        { ...CONTRATO, seats: 5_000, priceBands: teto(SCHOOL_MAX_UNIT_CENTS) },
        'máximo de uma cobrança',
      ],
    ]
    for (const [input, frase] of casos) {
      const erro = await falha(() => service.createContract(escola, input, ACTOR))
      expect({ erro, frase: (erro as Error).message.includes(frase) }).toEqual({
        erro: expect.any(SchoolInvalidError),
        frase: true,
      })
    }
    // No teto, cabe: 2.147 vagas a R$ 10.000,00 e a implantação de R$ 100.000,00.
    const noTeto = await service.createContract(
      escola,
      {
        ...CONTRATO,
        seats: 2_147,
        priceBands: teto(SCHOOL_MAX_UNIT_CENTS),
        implantationCents: SCHOOL_MAX_IMPLANTATION_CENTS,
      },
      ACTOR,
    )
    expect(noTeto.monthly.totalCents).toBe(2_147 * SCHOOL_MAX_UNIT_CENTS)
    // Mudar o rascunho também confere o total: uma vaga a mais passa do máximo.
    expect(
      await falha(() => service.updateContract(escola, noTeto.id, { seats: 2_148 }, ACTOR)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect(
      await falha(() =>
        service.updateContract(
          escola,
          noTeto.id,
          { implantationCents: SCHOOL_MAX_IMPLANTATION_CENTS + 1 },
          ACTOR,
        ),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    // A cobrança nunca grava mais que o integer do banco: um contrato gravado antes dos tetos
    // (direto no banco de mentira) recebe 409 com a frase, e nada é gravado.
    await service.activate(escola, noTeto.id, ACTOR)
    const antigo = world.state.contracts.find((c) => c.id === noTeto.id)
    if (!antigo) throw new Error('seed')
    antigo.seats = 2_200
    const recusa = await falha(() =>
      service.createCharge(escola, noTeto.id, { kind: 'mensal', month: '2027-03' }, ACTOR),
    )
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('máximo que uma cobrança guarda')
    expect(world.state.charges).toEqual([])
  })

  test('a corrida: ativar e mudar conferem os valores da linha travada, não os da leitura', async () => {
    const { service, world, escola } = await montar()
    world.seatsUsed.set(escola, 40)
    const a = await service.createContract(escola, CONTRATO, ACTOR)
    // Entre a leitura do serviço (88 vagas) e a gravação, outra mudança baixou para 30 vagas.
    world.beforeContractLock = async () => {
      const gravado = world.state.contracts.find((c) => c.id === a.id)
      if (gravado) gravado.seats = 30
      world.beforeContractLock = null
    }
    const recusa = await falha(() => service.activate(escola, a.id, ACTOR))
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('matrícula ativa')
    expect((await service.view(escola)).contracts[0]?.status).toBe('rascunho')
    // No rascunho, o começo mudou no meio: o fim pedido fica antes dele e é recusado (400), sem
    // chegar ao CHECK do banco.
    world.beforeContractLock = async () => {
      const gravado = world.state.contracts.find((c) => c.id === a.id)
      if (gravado) gravado.startsOn = '2027-06-01'
      world.beforeContractLock = null
    }
    expect(
      await falha(() => service.updateContract(escola, a.id, { endsOn: '2027-03-31' }, ACTOR)),
    ).toBeInstanceOf(SchoolInvalidError)
    expect((await service.view(escola)).contracts[0]?.endsOn).toBe('2027-12-31')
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
    await service.activate(escola, a.id, ACTOR)
    await service.end(escola, a.id, ACTOR)
    expect(
      await falha(() => service.setModules(escola, a.id, { modules: [] }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
  })

  test('as oficinas: módulo do contrato com os limites combinados, ao lado da biblioteca', async () => {
    const { service, escola } = await montar()
    const a = await service.createContract(escola, CONTRATO, ACTOR)
    const limites = {
      educatorsPerUnit: 4,
      simultaneousRooms: 1,
      formats: ['classroom', 'onsite'],
      studentsPerEncounter: 40,
    }
    const { modules } = await service.setModules(
      escola,
      a.id,
      {
        modules: [
          { module: 'biblioteca_escolar', allClasses: true },
          { module: 'oficinas', allClasses: true, workshopLimits: limites },
        ],
      },
      ACTOR,
    )
    // Guardados na ordem da régua, com o fim ausente como `null`; a biblioteca não ganha limites.
    expect(modules).toEqual([
      { module: 'biblioteca_escolar', allClasses: true, classIds: [] },
      {
        module: 'oficinas',
        allClasses: true,
        classIds: [],
        workshopLimits: {
          educatorsPerUnit: 4,
          simultaneousRooms: 1,
          formats: ['onsite', 'classroom'],
          studentsPerEncounter: 40,
          endsOn: null,
        },
      },
    ])
    for (const item of [
      { module: 'oficinas', allClasses: true },
      { module: 'oficinas', allClasses: true, workshopLimits: { ...limites, educatorsPerUnit: 5 } },
      {
        module: 'oficinas',
        allClasses: true,
        workshopLimits: { ...limites, simultaneousRooms: 2 },
      },
      { module: 'oficinas', allClasses: true, workshopLimits: { ...limites, formats: [] } },
      {
        module: 'oficinas',
        allClasses: true,
        workshopLimits: { ...limites, formats: ['guided_group'], studentsPerEncounter: 9 },
      },
      {
        module: 'oficinas',
        allClasses: true,
        workshopLimits: { ...limites, endsOn: '2028-01-10' },
      },
      { module: 'oficinas', allClasses: true, workshopLimits: { ...limites, preco: 1 } },
      { module: 'biblioteca_escolar', allClasses: true, workshopLimits: limites },
    ])
      expect(
        await falha(() => service.setModules(escola, a.id, { modules: [item] }, ACTOR)),
      ).toBeInstanceOf(SchoolInvalidError)
    const dentro = await service.setModules(
      escola,
      a.id,
      {
        modules: [
          {
            module: 'oficinas',
            allClasses: true,
            workshopLimits: { ...limites, endsOn: '2027-06-30' },
          },
        ],
      },
      ACTOR,
    )
    expect(dentro.modules.map((item) => item.workshopLimits?.endsOn)).toEqual(['2027-06-30'])
  })

  test('o rascunho se descarta (apaga com bibliotecas e passos); o que entrou em vigor se encerra', async () => {
    const { service, world, escola, outra } = await montar()
    const rascunho = await service.createContract(escola, CONTRATO, ACTOR)
    await service.setModules(
      escola,
      rascunho.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: true }] },
      ACTOR,
    )
    await service.createStep(escola, rascunho.id, { kind: 'passo', title: 'Conversa' }, ACTOR)
    // Encerrar o rascunho não existe mais: `encerrado` sempre quer dizer que esteve em vigor.
    const recusa = await falha(() => service.end(escola, rascunho.id, ACTOR))
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('descarte o rascunho')
    // A outra escola não alcança o rascunho de A.
    expect(await falha(() => service.discard(outra, rascunho.id, ACTOR))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    await service.discard(escola, rascunho.id, ACTOR)
    expect(await service.view(escola)).toMatchObject({ contracts: [], steps: [] })
    expect(world.state.contracts).toEqual([])
    expect(await falha(() => service.discard(escola, rascunho.id, ACTOR))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // O ativo, o em aviso e o encerrado não se descartam.
    const ativo = await service.createContract(escola, CONTRATO, ACTOR)
    await service.activate(escola, ativo.id, ACTOR)
    const naoDescarta = await falha(() => service.discard(escola, ativo.id, ACTOR))
    expect(naoDescarta).toBeInstanceOf(SchoolConflictError)
    expect((naoDescarta as Error).message).toContain('Só um rascunho é descartado')
    await service.notice(escola, ativo.id, { noticeOn: '2027-03-01' }, ACTOR)
    expect(await falha(() => service.discard(escola, ativo.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    await service.end(escola, ativo.id, ACTOR)
    expect(await falha(() => service.discard(escola, ativo.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    // Ativado no meio (entre a leitura e o apagar): nada é apagado, 409.
    const outroRascunho = await service.createContract(escola, CONTRATO, ACTOR)
    const repo = world.staffRepository()
    const apagar = repo.discardContract.bind(repo)
    const corrida = Object.assign(world.staffRepository(), {
      discardContract: async (institutionId: string, contractId: string) => {
        const gravado = world.state.contracts.find((c) => c.id === contractId)
        if (gravado) gravado.status = 'ativo'
        return apagar(institutionId, contractId)
      },
    })
    const comCorrida = new InstitutionSchoolAdminService({ repo: corrida, logger: silentLogger })
    expect(await falha(() => comCorrida.discard(escola, outroRascunho.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    expect(world.state.contracts.map((c) => c.id)).toContain(outroRascunho.id)
  })

  test('o aviso nunca estica o fim combinado e nunca põe o fim antes do começo', async () => {
    const { service, escola } = await montar()
    const curto = await service.createContract(
      escola,
      { seats: 40, startsOn: '2027-02-01', endsOn: '2027-04-30' },
      ACTOR,
    )
    await service.activate(escola, curto.id, ACTOR)
    // Aviso em 01/03: 90 dias dariam 30/05, depois do fim combinado (30/04). Fica o 30/04.
    const aviso = await service.notice(escola, curto.id, { noticeOn: '2027-03-01' }, ACTOR)
    expect([aviso.status, aviso.noticeOn, aviso.endsOn]).toEqual([
      'em_aviso',
      '2027-03-01',
      '2027-04-30',
    ])
    await service.end(escola, curto.id, ACTOR)
    // Aviso muito antes do começo: o fim fica no começo.
    const futuro = await service.createContract(
      escola,
      { seats: 40, startsOn: '2027-08-01', endsOn: '2028-07-31' },
      ACTOR,
    )
    await service.activate(escola, futuro.id, ACTOR)
    const cedo = await service.notice(escola, futuro.id, { noticeOn: '2027-01-15' }, ACTOR)
    expect(cedo.endsOn).toBe('2027-08-01')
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
    // G (revisão): a nota é um PDF. Outra extensão é recusada com a frase, e a chave gravada fica.
    for (const key of ['escolas/ipe/notas/2027-03.png', 'escolas/ipe/notas/2027-03.bin']) {
      const recusa = await falha(() =>
        service.updateCharge(escola, marco.id, { invoiceStorageKey: key }, ACTOR),
      )
      expect([recusa instanceof SchoolInvalidError, (recusa as Error).message]).toEqual([
        true,
        'A nota fiscal precisa ser um arquivo PDF.',
      ])
    }
    expect((await service.view(escola)).charges[0]?.invoiceStorageKey).toBe(
      'escolas/ipe/notas/2027-03.pdf',
    )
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

  test('o contrato encerrado ainda cobra os meses da vigência e a implantação; o vencimento padrão nunca nasce vencido', async () => {
    const { service, escola, clock } = await montar()
    const contrato = await service.createContract(
      escola,
      { seats: 20, startsOn: '2026-09-01', endsOn: '2027-08-31' },
      ACTOR,
    )
    await service.activate(escola, contrato.id, ACTOR)
    clock.now = new Date('2026-12-15T15:00:00Z')
    const fim = await service.end(escola, contrato.id, ACTOR)
    expect([fim.status, fim.endsOn]).toEqual(['encerrado', '2026-12-15'])
    // O último mês e um mês do meio da vigência, depois do fim: cobrados, vencendo hoje (o dia 10
    // já passou).
    const dezembro = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2026-12' },
      ACTOR,
    )
    expect([dezembro.amountCents, dezembro.dueOn]).toEqual([20 * 14_900, '2026-12-15'])
    const outubro = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2026-10' },
      ACTOR,
    )
    expect(outubro.dueOn).toBe('2026-12-15')
    // Fora da vigência (antes do começo ou depois do fim): não.
    for (const month of ['2026-08', '2027-01'])
      expect(
        await falha(() =>
          service.createCharge(escola, contrato.id, { kind: 'mensal', month }, ACTOR),
        ),
      ).toBeInstanceOf(SchoolInvalidError)
    // A implantação sem vencimento: depois do dia 10, vence hoje (antes, nascia vencida).
    const implantacao = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'implantacao' },
      ACTOR,
    )
    expect([implantacao.month, implantacao.dueOn]).toEqual(['2026-12', '2026-12-15'])
    // Antes do dia 10, o padrão segue no dia 10; um mês que ainda vem, no dia 10 dele.
    const { service: outro, escola: outraEscola, clock: relogio } = await montar()
    const novo = await outro.createContract(outraEscola, CONTRATO, ACTOR)
    await outro.activate(outraEscola, novo.id, ACTOR)
    relogio.now = new Date('2026-12-04T15:00:00Z')
    const cedo = await outro.createCharge(outraEscola, novo.id, { kind: 'implantacao' }, ACTOR)
    expect(cedo.dueOn).toBe('2026-12-10')
    const marco = await outro.createCharge(
      outraEscola,
      novo.id,
      { kind: 'mensal', month: '2027-03' },
      ACTOR,
    )
    expect(marco.dueOn).toBe('2027-03-10')
  })

  test('data e hora sempre com o fuso: sem ele, 400 com a frase', async () => {
    const { service, escola } = await montar()
    const contrato = await service.createContract(escola, CONTRATO, ACTOR)
    await service.activate(escola, contrato.id, ACTOR)
    const marco = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-03' },
      ACTOR,
    )
    for (const paidAt of ['2027-04-09T10:00:00', '2027-04-09T10:00', '2027-04-09', 'ontem']) {
      const erro = await falha(() => service.markPaid(escola, marco.id, { paidAt }, ACTOR))
      expect({ paidAt, erro, fuso: (erro as Error).message.includes('com o fuso') }).toEqual({
        paidAt,
        erro: expect.any(SchoolInvalidError),
        fuso: true,
      })
    }
    // Com o fuso de São Paulo, o instante é o de lá.
    const paga = await service.markPaid(
      escola,
      marco.id,
      { paidAt: '2027-04-09T10:00:00-03:00' },
      ACTOR,
    )
    expect(paga.paidAt).toBe('2027-04-09T13:00:00.000Z')
    expect(
      await falha(() =>
        service.createStep(
          escola,
          contrato.id,
          { kind: 'encontro', title: 'Formação', scheduledAt: '2027-01-27T14:00:00' },
          ACTOR,
        ),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    const encontro = await service.createStep(
      escola,
      contrato.id,
      { kind: 'encontro', title: 'Formação', scheduledAt: '2027-01-27T14:00-03:00' },
      ACTOR,
    )
    expect(encontro.scheduledAt).toBe('2027-01-27T17:00:00.000Z')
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
      classes: [],
    })
  })

  test('G (revisão): o resumo da lista para várias escolas numa leitura só, com o contrato que a página mostra', async () => {
    const { staff, service, world, clock, repo, escola, outra } = await montar()
    const vazia = (
      await staff.createInstitution({
        kind: 'escola',
        name: 'Escola Sem Nada',
        slug: 'escola-sem-nada',
        contractModes: ['grade'],
        document: null,
        createdBy: ACTOR.id,
      })
    )?.id
    if (!vazia) throw new Error('seed')
    // A escola: o contrato em vigor, um rascunho mais novo, uma cobrança vencida, uma em aberto,
    // uma paga e uma cancelada, e 12 matrículas ativas.
    const contrato = await service.createContract(escola, CONTRATO, ACTOR)
    await service.activate(escola, contrato.id, ACTOR)
    await service.createContract(escola, { ...CONTRATO, seats: 120 }, ACTOR)
    const marco = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-03' },
      ACTOR,
    )
    await service.createCharge(escola, contrato.id, { kind: 'mensal', month: '2027-04' }, ACTOR)
    const maio = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-05' },
      ACTOR,
    )
    await service.markPaid(escola, maio.id, {}, ACTOR)
    const junho = await service.createCharge(
      escola,
      contrato.id,
      { kind: 'mensal', month: '2027-06' },
      ACTOR,
    )
    await service.cancelCharge(escola, junho.id, ACTOR)
    world.seatsUsed.set(escola, 12)
    // A outra: só um rascunho (sem vagas contratadas ainda).
    await service.createContract(outra, { ...CONTRATO, seats: 30 }, ACTOR)
    clock.now = new Date('2027-03-15T15:00:00Z')
    const antes = repo.summaryReads
    const resumo = await service.summaries([escola, outra, vazia])
    expect(repo.summaryReads - antes).toBe(1)
    expect([...resumo.keys()]).toEqual([escola, outra, vazia])
    expect(resumo.get(escola)).toEqual({
      contractStatus: 'ativo',
      seats: 88,
      seatsUsed: 12,
      openCharges: 2,
      openChargesCents: 2 * marco.amountCents,
      overdueCharges: 1,
    })
    expect(resumo.get(outra)).toEqual({
      contractStatus: 'rascunho',
      seats: null,
      seatsUsed: 0,
      openCharges: 0,
      openChargesCents: 0,
      overdueCharges: 0,
    })
    expect(resumo.get(vazia)).toEqual({
      contractStatus: null,
      seats: null,
      seatsUsed: 0,
      openCharges: 0,
      openChargesCents: 0,
      overdueCharges: 0,
    })
    // Encerrado o em vigor, o rascunho mais novo é o que a página mostra (e não há vagas contratadas).
    await service.end(escola, contrato.id, ACTOR)
    expect((await service.summaries([escola])).get(escola)).toMatchObject({
      contractStatus: 'rascunho',
      seats: null,
    })
    expect((await service.summaries([])).size).toBe(0)
  })

  test('G: as turmas da própria escola, do ano mais novo para o mais antigo e por nome, com os alunos', async () => {
    const { service, world, escola, outra } = await montar()
    const sextoB = turma(world, escola, '6º B')
    const quintoA = turma(world, escola, '5º A')
    turma(world, outra, '5º C')
    const antiga = turma(world, escola, '4º A')
    const anoAntigo = world.state.years.find(
      (y) => y.id === world.state.classes.find((c) => c.id === antiga)?.schoolYearId,
    )
    if (!anoAntigo) throw new Error('seed')
    anoAntigo.startsOn = '2026-02-01'
    anoAntigo.status = 'encerrado'
    world.students.set(quintoA, 22)
    const { classes } = await service.view(escola)
    expect(classes.map((c) => [c.id, c.name, c.schoolYearStatus, c.students])).toEqual([
      [quintoA, '5º A', 'planejado', 22],
      [sextoB, '6º B', 'planejado', 0],
      [antiga, '4º A', 'encerrado', 0],
    ])
    expect(classes[0]).toMatchObject({
      schoolYearLabel: '2027-5º A',
      grade: 'ef5',
      status: 'ativa',
    })
  })
})
