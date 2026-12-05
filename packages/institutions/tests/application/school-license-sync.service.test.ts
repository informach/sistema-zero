import { describe, expect, test } from 'bun:test'
import type {
  SchoolContractLicenseCommand,
  SchoolSeatsCommand,
  SchoolStaffLicenseCommand,
} from '@sistemazero/core/institutions'
import {
  contractLicenseCommand,
  libraryCovers,
  SchoolLicenseSyncService,
} from '../../src/application/school-license-sync.service'
import type { GatewayResult } from '../../src/domain/invitation'
import type { LicenseContractRecord, LicenseSeatHolder } from '../../src/domain/school-licenses'

// Sistema Zero Escola, lote E6: o serviço das escolas espelha no Members o contrato, as vagas de cada
// aluno (a Biblioteca só nas turmas cobertas) e a Jornada do professor. Nunca lança.

const ESCOLA = '11111111-1111-4111-8111-111111111111'
const CONTRATO = '22222222-2222-4222-8222-222222222222'
const [T1, T2] = ['33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444']
const [R1, R2] = ['55555555-5555-4555-8555-555555555555', '66666666-6666-4666-8666-666666666666']
const [PROV, FAM, P2] = [
  '77777777-7777-4777-8777-777777777777',
  '88888888-8888-4888-8888-888888888888',
  '99999999-9999-4999-8999-999999999999',
]
const silent = { debug() {}, info() {}, warn() {}, error() {} }

const contract = (patch: Partial<LicenseContractRecord> = {}): LicenseContractRecord => ({
  id: CONTRATO,
  status: 'ativo',
  seats: 30,
  startsOn: '2027-02-01',
  endsOn: null,
  modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [T1] }],
  ...patch,
})

function harness(
  options: {
    holders?: LicenseSeatHolder[][]
    status?: number
    /** O contrato pelo id (ou o em vigor, sem id); `null` = nenhum. */
    contract?: (contractId?: string) => LicenseContractRecord | null
    /** Quem tem convite aceito na escola. */
    staff?: string[]
  } = {},
) {
  const calls = {
    contracts: [] as SchoolContractLicenseCommand[],
    seats: [] as SchoolSeatsCommand[],
    staff: [] as SchoolStaffLicenseCommand[],
  }
  const reads = [...(options.holders ?? [])]
  const result: GatewayResult = { status: options.status ?? 200, body: {} }
  const service = new SchoolLicenseSyncService({
    reader: {
      contract: async (_institutionId, contractId) =>
        options.contract ? options.contract(contractId) : contract(),
      openSeats: async () => reads.shift() ?? [],
      activeStaff: async () => options.staff ?? [],
    },
    gateway: {
      putSchoolContract: async (command) => {
        calls.contracts.push(command)
        return result
      },
      putSchoolSeats: async (command) => {
        calls.seats.push(command)
        return result
      },
      putSchoolStaff: async (command) => {
        calls.staff.push(command)
        return result
      },
    },
    logger: silent,
  })
  return { service, calls }
}

describe('as licenças da escola no Members', () => {
  test('a Biblioteca cobre só as turmas do contrato; o rascunho não vai ao Members', () => {
    expect(libraryCovers(contract(), T1)).toBe(true)
    expect(libraryCovers(contract(), T2)).toBe(false)
    expect(
      libraryCovers(
        contract({ modules: [{ module: 'biblioteca_escolar', allClasses: true, classIds: [] }] }),
        T2,
      ),
    ).toBe(true)
    expect(contractLicenseCommand(ESCOLA, contract({ status: 'rascunho' }))).toBeNull()
    expect(contractLicenseCommand(ESCOLA, contract({ status: 'em_aviso' }))?.state).toBe('in_force')
    expect(contractLicenseCommand(ESCOLA, contract({ status: 'encerrado' }))?.state).toBe('ended')
  })

  test('o contrato mudou: a fonte e, em vigor, todas as vagas de novo (sem soltar ninguém)', async () => {
    const { service, calls } = harness({
      holders: [
        [
          { registrationId: R1, profileId: PROV, classId: T1, status: 'ativa' },
          { registrationId: R2, profileId: P2, classId: T2, status: 'ativa' },
          { registrationId: R2, profileId: null, classId: T2, status: 'ativa' },
          { registrationId: R2, profileId: FAM, classId: T2, status: 'solicitada' },
        ],
      ],
    })
    await service.contractChanged(ESCOLA, CONTRATO)
    expect(calls.contracts).toEqual([
      {
        institutionId: ESCOLA,
        contractId: CONTRATO,
        state: 'in_force',
        seats: 30,
        startsOn: '2027-02-01',
        endsOn: null,
        library: true,
      },
    ])
    expect(calls.seats).toEqual([
      {
        institutionId: ESCOLA,
        contractId: CONTRATO,
        seats: [
          { profileId: PROV, library: true },
          { profileId: P2, library: false },
        ],
        releases: [],
      },
    ])
  })

  test('a família liga o perfil que já tinha: o provisório solta e o da família ocupa', async () => {
    const { service, calls } = harness({
      holders: [
        [{ registrationId: R1, profileId: PROV, classId: T1, status: 'ativa' }],
        [{ registrationId: R1, profileId: FAM, classId: T1, status: 'ativa' }],
      ],
    })
    const changed = await service.registrationsChanging(ESCOLA, [R1], async () => 1)
    expect(changed).toBe(1)
    expect(calls.seats).toEqual([
      {
        institutionId: ESCOLA,
        contractId: CONTRATO,
        seats: [{ profileId: FAM, library: true }],
        releases: [PROV],
      },
    ])
  })

  test('encerrar a matrícula solta a vaga; o erro da mudança sobe e nada vai ao Members', async () => {
    const ended = harness({ holders: [[]] })
    await ended.service.seatRegistrations(ESCOLA, [R1], [PROV])
    expect(ended.calls.seats).toEqual([
      { institutionId: ESCOLA, contractId: CONTRATO, seats: [], releases: [PROV] },
    ])
    const failing = harness({ holders: [[]] })
    const error = await failing.service
      .registrationsChanging(ESCOLA, [R1], async () => {
        throw new Error('conflito')
      })
      .then(
        () => null,
        (e: Error) => e.message,
      )
    expect(error).toBe('conflito')
    expect(failing.calls.seats).toEqual([])
  })

  test('fechar o ano solta as vagas de quem estava nas turmas dele', async () => {
    const { service, calls } = harness({
      holders: [
        [
          { registrationId: R1, profileId: PROV, classId: T1, status: 'ativa' },
          { registrationId: R2, profileId: P2, classId: T2, status: 'ativa' },
        ],
        [],
      ],
    })
    expect(await service.yearClosing(ESCOLA, T1, async () => 'ok')).toBe('ok')
    expect(calls.seats).toEqual([
      { institutionId: ESCOLA, contractId: CONTRATO, seats: [], releases: [PROV, P2] },
    ])
  })

  test('a Jornada do professor e o Members fora: fica no log, nunca lança', async () => {
    const { service, calls } = harness({ status: 502 })
    await service.staffChanged(ESCOLA, FAM, true)
    expect(calls.staff).toEqual([{ institutionId: ESCOLA, userId: FAM, active: true }])
    await service.contractChanged(ESCOLA, CONTRATO)
    // O contrato não gravou no Members: as vagas não seguem.
    expect(calls.seats).toEqual([])
  })

  test('revisão: a Jornada do professor só abre com um contrato ativo ou em aviso', async () => {
    const semContrato = harness({ contract: () => null })
    await semContrato.service.staffChanged(ESCOLA, FAM, true)
    expect(semContrato.calls.staff).toEqual([{ institutionId: ESCOLA, userId: FAM, active: false }])
    const emAviso = harness({ contract: () => contract({ status: 'em_aviso' }) })
    await emAviso.service.staffChanged(ESCOLA, FAM, true)
    expect(emAviso.calls.staff).toEqual([{ institutionId: ESCOLA, userId: FAM, active: true }])
    // Sair fecha sempre, com ou sem contrato.
    await semContrato.service.staffChanged(ESCOLA, FAM, false)
    expect(semContrato.calls.staff.at(-1)).toEqual({
      institutionId: ESCOLA,
      userId: FAM,
      active: false,
    })
  })

  test('revisão: o contrato que entra em vigor abre a equipe; o encerrado fecha', async () => {
    const ativado = harness({ staff: [FAM, P2] })
    await ativado.service.contractChanged(ESCOLA, CONTRATO)
    expect(ativado.calls.staff).toEqual([
      { institutionId: ESCOLA, userId: FAM, active: true },
      { institutionId: ESCOLA, userId: P2, active: true },
    ])
    // Encerrado, sem outro contrato em vigor: a equipe inteira perde a licença (revisão nova no
    // Members, que reabre se outro contrato entrar em vigor).
    const encerrado = harness({
      staff: [FAM, P2],
      contract: (contractId) => (contractId ? contract({ status: 'encerrado' }) : null),
    })
    await encerrado.service.contractChanged(ESCOLA, CONTRATO)
    expect(encerrado.calls.contracts.map((c) => c.state)).toEqual(['ended'])
    expect(encerrado.calls.staff).toEqual([
      { institutionId: ESCOLA, userId: FAM, active: false },
      { institutionId: ESCOLA, userId: P2, active: false },
    ])
    // Encerrado com outro contrato em vigor (a renovação): a equipe continua.
    const renovado = harness({
      staff: [FAM],
      contract: (contractId) =>
        contractId ? contract({ status: 'encerrado' }) : contract({ id: P2 }),
    })
    await renovado.service.contractChanged(ESCOLA, CONTRATO)
    expect(renovado.calls.staff).toEqual([{ institutionId: ESCOLA, userId: FAM, active: true }])
    // O rascunho não vai ao Members e não mexe na equipe.
    const rascunho = harness({ staff: [FAM], contract: () => contract({ status: 'rascunho' }) })
    await rascunho.service.contractChanged(ESCOLA, CONTRATO)
    expect(rascunho.calls.staff).toEqual([])
  })
})
