import {
  type SchoolWorkshopLimits,
  schoolWorkshopLimitsIssue,
  schoolWorkshopLimitsOf,
  isCreatableInstitutionKind,
  isSchoolChargeKind,
  isSchoolContractInForce,
  isSchoolDay,
  isSchoolImplantationStepKind,
  isSchoolModule,
  isSchoolMonth,
  normalizeSchoolStepDetail,
  normalizeSchoolStepTitle,
  SCHOOL_CONTRACT_STATUS_LABELS,
  SCHOOL_PIX_TEXT_MAX,
  SCHOOL_STEP_DETAIL_MAX,
  type SchoolAdminSummaryView,
  type SchoolAdminView,
  type SchoolChargeView,
  type SchoolContractModuleView,
  type SchoolContractStatus,
  type SchoolContractView,
  type SchoolImplantationStepView,
  schoolChargeDefaultDueOn,
  schoolContractEndAfterNotice,
  schoolInvoiceKeyRefusal,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  formatSchoolCents,
  SCHOOL_IMPLANTATION_CENTS,
  SCHOOL_MAX_CHARGE_CENTS,
  SCHOOL_MAX_IMPLANTATION_CENTS,
  SCHOOL_MAX_SEATS,
  SCHOOL_MAX_TEACHERS,
  SCHOOL_MIN_SEATS,
  SCHOOL_PRICE_BANDS,
  type SchoolPriceBand,
  schoolMonthlyPrice,
  schoolMonthlyTotalRefusal,
  schoolPriceBandsRefusal,
} from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { InstitutionNotFoundError, type StaffActor } from '../domain/institution'
import {
  type ChargeChange,
  type ChargeRecord,
  type ContractChange,
  type ContractModuleRecord,
  type ContractPlan,
  type ContractRecord,
  chargeView,
  contractView,
  type ImplantationStepChange,
  moduleView,
  SchoolConflictError,
  type SchoolInstitution,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolStaffRepository,
  stepView,
} from '../domain/school'
import type { SchoolLicenseSyncService } from './school-license-sync.service'

// Sistema Zero Escola, lote E2 (04/12/2026): o que a equipe do Sistema Zero faz pelo Admin na
// escola. O contrato (rascunho → em vigor → em aviso → encerrado), as bibliotecas, as cobranças
// (o valor sai das faixas congeladas do contrato; Pix e nota gravados à mão) e a implantação.

const MAX_BANDS = 20
const MAX_MODULE_CLASSES = 200
const MESSAGES = {
  contract: 'Não encontramos este contrato nesta escola.',
  charge: 'Não encontramos esta cobrança nesta escola.',
  step: 'Não encontramos este passo nesta escola.',
  seats: `O plano vai de ${SCHOOL_MIN_SEATS} a ${SCHOOL_MAX_SEATS.toLocaleString('pt-BR')} vagas.`,
  maxTeachers: `O plano tem de 1 a ${SCHOOL_MAX_TEACHERS} professores.`,
  implantation: `O valor da implantação vai de zero a ${formatSchoolCents(SCHOOL_MAX_IMPLANTATION_CENTS)}, em centavos.`,
  day: 'Use uma data de verdade, no formato AAAA-MM-DD.',
  ends: 'O fim do contrato não pode vir antes do começo.',
  bands: `O contrato tem de 1 a ${MAX_BANDS} faixas de preço.`,
  ended: 'Este contrato já foi encerrado e não muda mais.',
  endDraft: 'Este contrato ainda é um rascunho. Rascunho não se encerra: descarte o rascunho.',
  discardOnly: 'Só um rascunho é descartado. O contrato que já entrou em vigor é encerrado.',
  discardCharged: 'Este rascunho tem cobrança e não pode ser descartado.',
  inForceFields: 'Depois de ativo, o contrato só muda as vagas, os professores e o fim.',
  noticeFields: 'Em aviso, o contrato só muda as vagas e os professores.',
  seatsUsed:
    'Não dá para ter menos vagas do que alunos com matrícula ativa ou esperando o acesso nas turmas.',
  teachers:
    'Não dá para ter menos professores no plano do que os convidados e os que já aceitaram.',
  charge_contract: 'Um contrato em rascunho não é cobrado. Ative o contrato antes.',
  chargeTooBig:
    'O valor desta cobrança passa do máximo que uma cobrança guarda. Revise as vagas e as faixas do contrato.',
  month: 'Use o mês no formato AAAA-MM.',
  outside: 'Este mês fica fora da vigência do contrato.',
  noImplantation: 'Este contrato não tem implantação a cobrar.',
  pix: `O texto do Pix tem até ${SCHOOL_PIX_TEXT_MAX} caracteres.`,
  charge_cancelled: 'Esta cobrança foi cancelada e não muda mais.',
  charge_paid_pix: 'O Pix só muda enquanto a cobrança está em aberto.',
  paid_cancel: 'Uma cobrança paga não é cancelada.',
  paidAt:
    'Use uma data e hora de verdade para o pagamento, com o fuso (por exemplo, 2027-04-09T10:00:00-03:00).',
  modules: 'Cada biblioteca aparece uma vez só.',
  moduleClasses: 'Escolha as turmas cobertas ou marque todas as turmas.',
  moduleForeign: 'Uma das turmas não é desta escola.',
  stepTitle: 'O título do passo precisa ter de 2 a 120 caracteres.',
  stepDetail: `A explicação do passo tem até ${SCHOOL_STEP_DETAIL_MAX} caracteres.`,
  stepWhen:
    'Use uma data e hora de verdade para o encontro, com o fuso (por exemplo, 2027-01-27T14:00:00-03:00).',
  stepSort: 'A ordem do passo vai de 0 a 999.',
  onlySchools: 'O contrato é só de escola.',
} as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
/** Data e hora sempre com o fuso (`Z` ou `±hh:mm`): sem ele, o instante dependeria do servidor. */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/

export interface ContractInput {
  seats?: number
  maxTeachers?: number
  implantationCents?: number
  startsOn?: string
  endsOn?: string | null
  priceBands?: SchoolPriceBand[]
}

export interface ChargeInput {
  kind: string
  month?: string
  dueOn?: string
  pixText?: string | null
}

export interface ChargePatchInput {
  pixText?: string | null
  invoiceStorageKey?: string | null
  dueOn?: string
}

export interface StepInput {
  kind: string
  title: string
  detail?: string | null
  scheduledAt?: string | null
  sort?: number
}

export interface StepPatchInput {
  kind?: string
  title?: string
  detail?: string | null
  scheduledAt?: string | null
  sort?: number
  done?: boolean
}

export interface ModulesInput {
  modules: {
    module: string
    allClasses: boolean
    classIds?: string[]
    /** Só no módulo Oficinas (obrigatório nele). */
    workshopLimits?: unknown
  }[]
}

export interface SchoolAdminServiceDeps {
  repo: SchoolStaffRepository
  logger: Logger
  clock?: () => Date
  /**
   * E6: o contrato em vigor (ou encerrado) e as bibliotecas viram a fonte de acesso da escola no
   * Members, depois de gravados aqui. O rascunho não vai.
   */
  licenses?: Pick<SchoolLicenseSyncService, 'contractChanged'>
}

function seatsOf(value: unknown): number {
  if (!Number.isSafeInteger(value)) throw new SchoolInvalidError(MESSAGES.seats)
  const seats = value as number
  if (seats < SCHOOL_MIN_SEATS || seats > SCHOOL_MAX_SEATS)
    throw new SchoolInvalidError(MESSAGES.seats)
  return seats
}

function maxTeachersOf(value: unknown): number {
  if (!Number.isSafeInteger(value)) throw new SchoolInvalidError(MESSAGES.maxTeachers)
  const max = value as number
  if (max < 1 || max > SCHOOL_MAX_TEACHERS) throw new SchoolInvalidError(MESSAGES.maxTeachers)
  return max
}

function implantationOf(value: unknown): number {
  if (!Number.isSafeInteger(value)) throw new SchoolInvalidError(MESSAGES.implantation)
  const cents = value as number
  if (cents < 0 || cents > SCHOOL_MAX_IMPLANTATION_CENTS)
    throw new SchoolInvalidError(MESSAGES.implantation)
  return cents
}

/** O total do mês destas vagas cabe numa cobrança (o `integer` do banco)? Senão, 400. */
function assertMonthlyFits(seats: number, bands: readonly SchoolPriceBand[]): void {
  const refusal = schoolMonthlyTotalRefusal(seats, bands)
  if (refusal) throw new SchoolInvalidError(refusal)
}

function dayOf(value: unknown): string {
  if (!isSchoolDay(value)) throw new SchoolInvalidError(MESSAGES.day)
  return value
}

function bandsOf(value: readonly SchoolPriceBand[]): SchoolPriceBand[] {
  if (value.length < 1 || value.length > MAX_BANDS) throw new SchoolInvalidError(MESSAGES.bands)
  const bands = value.map((band) => ({ from: band.from, to: band.to, unitCents: band.unitCents }))
  const refusal = schoolPriceBandsRefusal(bands)
  if (refusal) throw new SchoolInvalidError(refusal)
  return bands
}

function instantOf(value: string, message: string): Date {
  const time = INSTANT.test(value) ? Date.parse(value) : Number.NaN
  if (!Number.isFinite(time)) throw new SchoolInvalidError(message)
  return new Date(time)
}

function pixOf(value: string | null): string | null {
  if (value === null) return null
  const text = value.trim()
  if (!text) return null
  if (text.length > SCHOOL_PIX_TEXT_MAX) throw new SchoolInvalidError(MESSAGES.pix)
  return text
}

/**
 * A chave do arquivo da nota que se grava: o formato do armazenamento e o PDF (G, revisão). Só a
 * chave nova é conferida; a já gravada fica como está.
 */
function invoiceKeyOf(value: string | null): string | null {
  if (value === null) return null
  const key = value.trim()
  if (!key) return null
  const refusal = schoolInvoiceKeyRefusal(key)
  if (refusal) throw new SchoolInvalidError(refusal)
  return key
}

/** O mais tarde de dois dias `AAAA-MM-DD` (a ordem do texto é a do calendário). */
function laterDay(a: string, b: string): string {
  return a > b ? a : b
}

/**
 * O que a equipe do Sistema Zero faz na escola pelo Admin. Toda leitura e escrita passa pela porta
 * da equipe (`withStaff`) filtrando pela escola pedida; nenhuma chamada HTTP.
 */
export class InstitutionSchoolAdminService {
  private readonly clock: () => Date

  constructor(private readonly deps: SchoolAdminServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  private today(): string {
    return saoPauloDayKey(this.clock())
  }

  private async school(institutionId: string): Promise<SchoolInstitution> {
    const institution = await this.deps.repo.institution(institutionId)
    if (!institution) throw new InstitutionNotFoundError()
    if (!isCreatableInstitutionKind(institution.kind))
      throw new SchoolInvalidError(MESSAGES.onlySchools)
    return institution
  }

  private async contract(institutionId: string, contractId: string): Promise<ContractRecord> {
    await this.school(institutionId)
    const contract = await this.deps.repo.contract(institutionId, contractId)
    if (!contract) throw new SchoolNotFoundError(MESSAGES.contract)
    return contract
  }

  private async charge(institutionId: string, chargeId: string): Promise<ChargeRecord> {
    await this.school(institutionId)
    const charge = await this.deps.repo.charge(institutionId, chargeId)
    if (!charge) throw new SchoolNotFoundError(MESSAGES.charge)
    return charge
  }

  /**
   * A mudança decidida com a linha do contrato travada e relida (`plan`); a situação que não é mais a
   * esperada dá o 409 com a frase.
   */
  private changed(
    institutionId: string,
    contractId: string,
    expected: readonly SchoolContractStatus[],
    plan: ContractPlan,
  ): Promise<ContractRecord> {
    return this.deps.repo
      .changeContract(institutionId, contractId, expected, plan)
      .then(async (record) => {
        if (record) return record
        const current = await this.deps.repo.contract(institutionId, contractId)
        if (!current) throw new SchoolNotFoundError(MESSAGES.contract)
        throw new SchoolConflictError(
          `O contrato mudou para "${SCHOOL_CONTRACT_STATUS_LABELS[current.status]}" enquanto isso. Abra de novo.`,
        )
      })
  }

  /**
   * O bloco da escola na página da instituição no Admin. G: com as turmas (o ano e os alunos), para
   * a equipe escolher as turmas que a Biblioteca Escolar cobre.
   */
  async view(institutionId: string): Promise<SchoolAdminView> {
    const institution = await this.school(institutionId)
    const [contracts, charges, steps, seatsUsed, teachers, classes] = await Promise.all([
      this.deps.repo.contracts(institutionId),
      this.deps.repo.charges(institutionId),
      this.deps.repo.steps(institutionId),
      this.deps.repo.seatsUsed(institutionId),
      this.deps.repo.teacherCounts(institutionId),
      this.deps.repo.classSummaries(institutionId),
    ])
    return {
      unitName: institution.unitName,
      contracts: contracts.map(contractView),
      charges: charges.map(chargeView),
      steps: steps.map(stepView),
      seatsUsed,
      teachers,
      classes,
    }
  }

  /**
   * G (revisão): o resumo de cada escola pedida para a lista do Admin (a situação do contrato, as
   * vagas em uso das contratadas e as cobranças em aberto e vencidas), em leituras de conjunto pela
   * porta da equipe. A lista inteira custa um pedido à borda, nunca um por escola. Só escolas: quem
   * chama já tirou a clínica e a parceira antigas.
   */
  async summaries(institutionIds: readonly string[]): Promise<Map<string, SchoolAdminSummaryView>> {
    const records = await this.deps.repo.summaries(institutionIds, this.today())
    return new Map(
      records.map((record) => [
        record.institutionId,
        {
          contractStatus: record.contract?.status ?? null,
          seats:
            record.contract && isSchoolContractInForce(record.contract.status)
              ? record.contract.seats
              : null,
          seatsUsed: record.seatsUsed,
          openCharges: record.openCharges,
          openChargesCents: record.openChargesCents,
          overdueCharges: record.overdueCharges,
        },
      ]),
    )
  }

  // ── O contrato ────────────────────────────────────────────────────────────────────────────

  /** O rascunho: vagas, professores, implantação, vigência e as faixas do dia (congeladas). */
  async createContract(
    institutionId: string,
    input: ContractInput,
    actor: StaffActor,
  ): Promise<SchoolContractView> {
    await this.school(institutionId)
    const startsOn = dayOf(input.startsOn)
    const endsOn = input.endsOn == null ? null : dayOf(input.endsOn)
    if (endsOn !== null && endsOn < startsOn) throw new SchoolInvalidError(MESSAGES.ends)
    const seats = seatsOf(input.seats)
    const priceBands = bandsOf(input.priceBands ?? SCHOOL_PRICE_BANDS)
    assertMonthlyFits(seats, priceBands)
    const contract = await this.deps.repo.createContract({
      institutionId,
      seats,
      maxTeachers:
        input.maxTeachers === undefined ? SCHOOL_MAX_TEACHERS : maxTeachersOf(input.maxTeachers),
      priceBands,
      implantationCents:
        input.implantationCents === undefined
          ? SCHOOL_IMPLANTATION_CENTS
          : implantationOf(input.implantationCents),
      startsOn,
      endsOn,
      createdBy: actor.id,
    })
    this.deps.logger.info('institutions.school.contract_created', {
      institutionId,
      contractId: contract.id,
      seats: contract.seats,
      actorId: actor.id,
    })
    return contractView(contract)
  }

  /**
   * No rascunho, tudo muda. Em vigor, só as vagas, os professores e o fim (as faixas e a
   * implantação ficam congeladas); em aviso, só as vagas e os professores; encerrado, nada. As datas,
   * o total do mês (que cabe numa cobrança) e as contagens são conferidos com a linha do contrato
   * travada e relida: as vagas nunca ficam abaixo das matrículas ativas mais as solicitadas (que
   * guardam o lugar), e o limite de professores nunca abaixo dos convidados e aceitos.
   */
  async updateContract(
    institutionId: string,
    contractId: string,
    input: ContractInput,
    actor: StaffActor,
  ): Promise<SchoolContractView> {
    const current = await this.contract(institutionId, contractId)
    if (current.status === 'encerrado') throw new SchoolConflictError(MESSAGES.ended)
    const change: ContractChange = {}
    if (input.seats !== undefined) change.seats = seatsOf(input.seats)
    if (input.maxTeachers !== undefined) change.maxTeachers = maxTeachersOf(input.maxTeachers)
    if (input.implantationCents !== undefined)
      change.implantationCents = implantationOf(input.implantationCents)
    if (input.startsOn !== undefined) change.startsOn = dayOf(input.startsOn)
    if (input.endsOn !== undefined)
      change.endsOn = input.endsOn === null ? null : dayOf(input.endsOn)
    if (input.priceBands !== undefined) change.priceBands = bandsOf(input.priceBands)
    if (current.status !== 'rascunho') {
      const frozen =
        change.implantationCents !== undefined ||
        change.startsOn !== undefined ||
        change.priceBands !== undefined
      if (frozen) throw new SchoolConflictError(MESSAGES.inForceFields)
      if (current.status === 'em_aviso' && change.endsOn !== undefined)
        throw new SchoolConflictError(MESSAGES.noticeFields)
    }
    // A situação esperada é a da leitura: se mudou no meio, nada é gravado (409).
    const updated = await this.changed(
      institutionId,
      contractId,
      [current.status],
      async (fresh, counts) => {
        const startsOn = change.startsOn ?? fresh.startsOn
        const endsOn = change.endsOn === undefined ? fresh.endsOn : change.endsOn
        if (endsOn !== null && endsOn < startsOn) throw new SchoolInvalidError(MESSAGES.ends)
        if (change.seats !== undefined || change.priceBands !== undefined)
          assertMonthlyFits(change.seats ?? fresh.seats, change.priceBands ?? fresh.priceBands)
        if (
          isSchoolContractInForce(fresh.status) &&
          (change.seats !== undefined || change.maxTeachers !== undefined)
        ) {
          const { seatsUsed, seatsReserved, professors } = await counts()
          if (change.seats !== undefined && change.seats < seatsUsed + seatsReserved)
            throw new SchoolConflictError(MESSAGES.seatsUsed)
          if (change.maxTeachers !== undefined && change.maxTeachers < professors)
            throw new SchoolConflictError(MESSAGES.teachers)
        }
        return change
      },
    )
    this.deps.logger.info('institutions.school.contract_updated', {
      institutionId,
      contractId,
      fields: Object.keys(change),
      actorId: actor.id,
    })
    await this.deps.licenses?.contractChanged(institutionId, contractId)
    return contractView(updated)
  }

  /**
   * Rascunho → em vigor (um só por escola). Já em vigor devolve igual. As vagas e o limite de
   * professores conferidos são os da linha travada (uma mudança no meio não escapa da conta); as
   * vagas cobrem as matrículas ativas e as solicitadas que já estão nas turmas.
   */
  async activate(
    institutionId: string,
    contractId: string,
    actor: StaffActor,
  ): Promise<SchoolContractView> {
    const current = await this.contract(institutionId, contractId)
    if (isSchoolContractInForce(current.status)) return contractView(current)
    if (current.status !== 'rascunho') throw new SchoolConflictError(MESSAGES.ended)
    const updated = await this.changed(
      institutionId,
      contractId,
      ['rascunho'],
      async (fresh, counts) => {
        const { seatsUsed, seatsReserved, professors } = await counts()
        if (fresh.seats < seatsUsed + seatsReserved)
          throw new SchoolConflictError(MESSAGES.seatsUsed)
        if (fresh.maxTeachers < professors) throw new SchoolConflictError(MESSAGES.teachers)
        return { status: 'ativo' }
      },
    )
    this.deps.logger.info('institutions.school.contract_activated', {
      institutionId,
      contractId,
      actorId: actor.id,
    })
    await this.deps.licenses?.contractChanged(institutionId, contractId)
    return contractView(updated)
  }

  /**
   * O aviso para sair: em vigor → em aviso, com o fim 90 dias depois do aviso. O aviso nunca estica
   * o fim já combinado (fica o que vier antes) e o fim nunca fica antes do começo. Sem a data, o
   * aviso é de hoje (São Paulo). Já em aviso devolve igual.
   */
  async notice(
    institutionId: string,
    contractId: string,
    input: { noticeOn?: string },
    actor: StaffActor,
  ): Promise<SchoolContractView> {
    const current = await this.contract(institutionId, contractId)
    if (current.status === 'em_aviso') return contractView(current)
    if (current.status !== 'ativo')
      throw new SchoolConflictError('Só se dá o aviso num contrato em vigor.')
    const noticeOn = input.noticeOn === undefined ? this.today() : dayOf(input.noticeOn)
    const updated = await this.changed(institutionId, contractId, ['ativo'], (fresh) => ({
      status: 'em_aviso',
      noticeOn,
      endsOn: schoolContractEndAfterNotice(noticeOn, fresh),
    }))
    this.deps.logger.info('institutions.school.contract_notice', {
      institutionId,
      contractId,
      noticeOn,
      endsOn: updated.endsOn,
      actorId: actor.id,
    })
    await this.deps.licenses?.contractChanged(institutionId, contractId)
    return contractView(updated)
  }

  /**
   * Encerra o contrato em vigor (ou em aviso). O fim vira hoje, ou fica o que já era se veio antes;
   * nunca antes do começo. Já encerrado devolve igual. O rascunho não se encerra: se descarta
   * (`discard`), e assim `encerrado` sempre quer dizer que o contrato esteve em vigor.
   */
  async end(
    institutionId: string,
    contractId: string,
    actor: StaffActor,
  ): Promise<SchoolContractView> {
    const current = await this.contract(institutionId, contractId)
    if (current.status === 'encerrado') return contractView(current)
    if (current.status === 'rascunho') throw new SchoolConflictError(MESSAGES.endDraft)
    const today = this.today()
    const updated = await this.changed(
      institutionId,
      contractId,
      ['ativo', 'em_aviso'],
      (fresh) => {
        const until = fresh.endsOn !== null && fresh.endsOn < today ? fresh.endsOn : today
        return { status: 'encerrado', endsOn: laterDay(until, fresh.startsOn) }
      },
    )
    this.deps.logger.info('institutions.school.contract_ended', {
      institutionId,
      contractId,
      actorId: actor.id,
    })
    await this.deps.licenses?.contractChanged(institutionId, contractId)
    return contractView(updated)
  }

  /**
   * Descarta o rascunho: apaga o contrato, com as bibliotecas e os passos dele (o rascunho nunca é
   * cobrado). O contrato que já entrou em vigor não se descarta: se encerra.
   */
  async discard(institutionId: string, contractId: string, actor: StaffActor): Promise<void> {
    const current = await this.contract(institutionId, contractId)
    if (current.status !== 'rascunho') throw new SchoolConflictError(MESSAGES.discardOnly)
    if (!(await this.deps.repo.discardContract(institutionId, contractId))) {
      const now = await this.deps.repo.contract(institutionId, contractId)
      if (!now) throw new SchoolNotFoundError(MESSAGES.contract)
      throw new SchoolConflictError(
        now.status === 'rascunho' ? MESSAGES.discardCharged : MESSAGES.discardOnly,
      )
    }
    this.deps.logger.info('institutions.school.contract_discarded', {
      institutionId,
      contractId,
      actorId: actor.id,
    })
  }

  /**
   * Troca os módulos do contrato (Biblioteca Escolar e Oficinas) e as turmas cobertas. As Oficinas
   * trazem os limites contratados (régua `schoolWorkshopLimitsIssue` no Core, dentro do contrato).
   */
  async setModules(
    institutionId: string,
    contractId: string,
    input: ModulesInput,
    actor: StaffActor,
  ): Promise<{ modules: SchoolContractModuleView[] }> {
    const current = await this.contract(institutionId, contractId)
    if (current.status === 'encerrado') throw new SchoolConflictError(MESSAGES.ended)
    const seen = new Set<string>()
    const modules: ContractModuleRecord[] = []
    let known: Set<string> | null = null
    for (const item of input.modules) {
      if (!isSchoolModule(item.module) || seen.has(item.module))
        throw new SchoolInvalidError(MESSAGES.modules)
      seen.add(item.module)
      const classIds = [...new Set((item.classIds ?? []).map((id) => id.toLowerCase()))]
      if (item.allClasses ? classIds.length > 0 : classIds.length === 0)
        throw new SchoolInvalidError(MESSAGES.moduleClasses)
      if (classIds.length > MAX_MODULE_CLASSES || classIds.some((id) => !UUID.test(id)))
        throw new SchoolInvalidError(MESSAGES.moduleForeign)
      known ??= new Set(await this.deps.repo.classIds(institutionId))
      if (classIds.some((id) => !known?.has(id)))
        throw new SchoolInvalidError(MESSAGES.moduleForeign)
      let workshopLimits: SchoolWorkshopLimits | null = null
      if (item.module === 'oficinas') {
        const issue = schoolWorkshopLimitsIssue(item.workshopLimits, current)
        if (issue) throw new SchoolInvalidError(issue)
        workshopLimits = schoolWorkshopLimitsOf(item.workshopLimits as SchoolWorkshopLimits)
      } else if (item.workshopLimits !== undefined && item.workshopLimits !== null)
        throw new SchoolInvalidError(MESSAGES.modules)
      modules.push({
        module: item.module,
        allClasses: item.allClasses,
        classIds,
        ...(workshopLimits ? { workshopLimits } : {}),
      })
    }
    const saved = await this.deps.repo.setModules(institutionId, contractId, modules)
    if (!saved) throw new SchoolNotFoundError(MESSAGES.contract)
    this.deps.logger.info('institutions.school.modules_set', {
      institutionId,
      contractId,
      modules: saved.map((m) => m.module),
      actorId: actor.id,
    })
    await this.deps.licenses?.contractChanged(institutionId, contractId)
    return { modules: saved.map(moduleView) }
  }

  // ── As cobranças ──────────────────────────────────────────────────────────────────────────

  /**
   * A cobrança do mês (o valor sai das faixas congeladas e das vagas do contrato agora) ou a
   * implantação (o valor do contrato, uma vez). De contrato em vigor ou encerrado (encerrado sempre
   * esteve em vigor: os últimos meses e a implantação ainda se cobram); o rascunho, nunca. A
   * mensalidade, só num mês da vigência. O vencimento padrão é o dia 10 do mês ou, se ele já
   * passou, hoje: a cobrança nunca nasce vencida. O valor nunca passa do que uma cobrança guarda.
   */
  async createCharge(
    institutionId: string,
    contractId: string,
    input: ChargeInput,
    actor: StaffActor,
  ): Promise<SchoolChargeView> {
    const contract = await this.contract(institutionId, contractId)
    if (contract.status === 'rascunho') throw new SchoolConflictError(MESSAGES.charge_contract)
    if (!isSchoolChargeKind(input.kind)) throw new SchoolInvalidError('Tipo de cobrança inválido.')
    const today = this.today()
    const month = input.month ?? (input.kind === 'implantacao' ? today.slice(0, 7) : '')
    if (!isSchoolMonth(month)) throw new SchoolInvalidError(MESSAGES.month)
    let seats: number | null = null
    let amountCents: number
    if (input.kind === 'mensal') {
      const outside =
        month < contract.startsOn.slice(0, 7) ||
        (contract.endsOn !== null && month > contract.endsOn.slice(0, 7))
      if (outside) throw new SchoolInvalidError(MESSAGES.outside)
      seats = contract.seats
      amountCents = schoolMonthlyPrice(contract.seats, contract.priceBands).totalCents
    } else {
      if (contract.implantationCents <= 0) throw new SchoolInvalidError(MESSAGES.noImplantation)
      amountCents = contract.implantationCents
    }
    if (amountCents > SCHOOL_MAX_CHARGE_CENTS) throw new SchoolConflictError(MESSAGES.chargeTooBig)
    const charge = await this.deps.repo.createCharge({
      institutionId,
      contractId,
      kind: input.kind,
      month,
      seats,
      amountCents,
      dueOn:
        input.dueOn === undefined ? schoolChargeDefaultDueOn(month, today) : dayOf(input.dueOn),
      pixText: pixOf(input.pixText ?? null),
      createdBy: actor.id,
    })
    this.deps.logger.info('institutions.school.charge_created', {
      institutionId,
      contractId,
      chargeId: charge.id,
      kind: charge.kind,
      month: charge.month,
      actorId: actor.id,
    })
    return chargeView(charge)
  }

  /**
   * O texto do Pix e o vencimento (só em aberto) e a chave do arquivo da nota (em aberto ou paga;
   * o envio do arquivo é do Admin). `null` apaga.
   */
  async updateCharge(
    institutionId: string,
    chargeId: string,
    input: ChargePatchInput,
    actor: StaffActor,
  ): Promise<SchoolChargeView> {
    const current = await this.charge(institutionId, chargeId)
    if (current.status === 'cancelada') throw new SchoolConflictError(MESSAGES.charge_cancelled)
    const change: ChargeChange = {}
    if (input.pixText !== undefined) change.pixText = pixOf(input.pixText)
    if (input.dueOn !== undefined) change.dueOn = dayOf(input.dueOn)
    if (input.invoiceStorageKey !== undefined)
      change.invoiceStorageKey = invoiceKeyOf(input.invoiceStorageKey)
    if (current.status === 'paga' && (change.pixText !== undefined || change.dueOn !== undefined))
      throw new SchoolConflictError(MESSAGES.charge_paid_pix)
    const updated = await this.deps.repo.changeCharge(
      institutionId,
      chargeId,
      [current.status],
      change,
    )
    if (!updated) throw new SchoolConflictError('A cobrança mudou enquanto isso. Abra de novo.')
    this.deps.logger.info('institutions.school.charge_updated', {
      institutionId,
      chargeId,
      fields: Object.keys(change),
      actorId: actor.id,
    })
    return chargeView(updated)
  }

  /** Em aberto → paga (agora, ou na data dita). Já paga devolve igual. */
  async markPaid(
    institutionId: string,
    chargeId: string,
    input: { paidAt?: string },
    actor: StaffActor,
  ): Promise<SchoolChargeView> {
    const current = await this.charge(institutionId, chargeId)
    if (current.status === 'paga') return chargeView(current)
    if (current.status === 'cancelada') throw new SchoolConflictError(MESSAGES.charge_cancelled)
    const paidAt =
      input.paidAt === undefined ? this.clock() : instantOf(input.paidAt, MESSAGES.paidAt)
    const updated = await this.deps.repo.changeCharge(institutionId, chargeId, ['aberta'], {
      status: 'paga',
      paidAt,
    })
    if (!updated) throw new SchoolConflictError('A cobrança mudou enquanto isso. Abra de novo.')
    this.deps.logger.info('institutions.school.charge_paid', {
      institutionId,
      chargeId,
      actorId: actor.id,
    })
    return chargeView(updated)
  }

  /** Em aberto → cancelada (a do mesmo mês pode ser feita de novo). Já cancelada devolve igual. */
  async cancelCharge(
    institutionId: string,
    chargeId: string,
    actor: StaffActor,
  ): Promise<SchoolChargeView> {
    const current = await this.charge(institutionId, chargeId)
    if (current.status === 'cancelada') return chargeView(current)
    if (current.status === 'paga') throw new SchoolConflictError(MESSAGES.paid_cancel)
    const updated = await this.deps.repo.changeCharge(institutionId, chargeId, ['aberta'], {
      status: 'cancelada',
    })
    if (!updated) throw new SchoolConflictError('A cobrança mudou enquanto isso. Abra de novo.')
    this.deps.logger.info('institutions.school.charge_cancelled', {
      institutionId,
      chargeId,
      actorId: actor.id,
    })
    return chargeView(updated)
  }

  // ── A implantação ─────────────────────────────────────────────────────────────────────────

  async createStep(
    institutionId: string,
    contractId: string,
    input: StepInput,
    actor: StaffActor,
  ): Promise<SchoolImplantationStepView> {
    await this.contract(institutionId, contractId)
    if (!isSchoolImplantationStepKind(input.kind))
      throw new SchoolInvalidError('Tipo de passo inválido.')
    const title = normalizeSchoolStepTitle(input.title)
    if (!title) throw new SchoolInvalidError(MESSAGES.stepTitle)
    const sort =
      input.sort === undefined
        ? Math.min((await this.deps.repo.steps(institutionId)).length, 999)
        : this.sortOf(input.sort)
    const step = await this.deps.repo.createStep({
      institutionId,
      contractId,
      kind: input.kind,
      title,
      detail: this.detailOf(input.detail ?? null),
      scheduledAt: input.scheduledAt ? instantOf(input.scheduledAt, MESSAGES.stepWhen) : null,
      sort,
    })
    this.deps.logger.info('institutions.school.step_created', {
      institutionId,
      stepId: step.id,
      actorId: actor.id,
    })
    return stepView(step)
  }

  /** Muda o passo; `done: true` marca feito agora (o já feito fica com a data), `false` desmarca. */
  async updateStep(
    institutionId: string,
    stepId: string,
    input: StepPatchInput,
    actor: StaffActor,
  ): Promise<SchoolImplantationStepView> {
    await this.school(institutionId)
    const current = (await this.deps.repo.steps(institutionId)).find((s) => s.id === stepId)
    if (!current) throw new SchoolNotFoundError(MESSAGES.step)
    const change: ImplantationStepChange = {}
    if (input.kind !== undefined) {
      if (!isSchoolImplantationStepKind(input.kind))
        throw new SchoolInvalidError('Tipo de passo inválido.')
      change.kind = input.kind
    }
    if (input.title !== undefined) {
      const title = normalizeSchoolStepTitle(input.title)
      if (!title) throw new SchoolInvalidError(MESSAGES.stepTitle)
      change.title = title
    }
    if (input.detail !== undefined) change.detail = this.detailOf(input.detail)
    if (input.scheduledAt !== undefined)
      change.scheduledAt =
        input.scheduledAt === null ? null : instantOf(input.scheduledAt, MESSAGES.stepWhen)
    if (input.sort !== undefined) change.sort = this.sortOf(input.sort)
    if (input.done === true && current.doneAt === null) change.doneAt = this.clock()
    if (input.done === false) change.doneAt = null
    const updated = await this.deps.repo.changeStep(institutionId, stepId, change)
    if (!updated) throw new SchoolNotFoundError(MESSAGES.step)
    this.deps.logger.info('institutions.school.step_updated', {
      institutionId,
      stepId,
      fields: Object.keys(change),
      actorId: actor.id,
    })
    return stepView(updated)
  }

  async deleteStep(institutionId: string, stepId: string, actor: StaffActor): Promise<void> {
    await this.school(institutionId)
    if (!(await this.deps.repo.deleteStep(institutionId, stepId)))
      throw new SchoolNotFoundError(MESSAGES.step)
    this.deps.logger.info('institutions.school.step_deleted', {
      institutionId,
      stepId,
      actorId: actor.id,
    })
  }

  private sortOf(value: unknown): number {
    if (!Number.isSafeInteger(value) || (value as number) < 0 || (value as number) > 999)
      throw new SchoolInvalidError(MESSAGES.stepSort)
    return value as number
  }

  private detailOf(value: string | null): string | null {
    if (value === null) return null
    const detail = normalizeSchoolStepDetail(value)
    if (detail !== null && detail.length > SCHOOL_STEP_DETAIL_MAX)
      throw new SchoolInvalidError(MESSAGES.stepDetail)
    return detail
  }
}
