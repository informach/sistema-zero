import {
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
  SCHOOL_INVOICE_KEY_MAX,
  SCHOOL_PIX_TEXT_MAX,
  SCHOOL_STEP_DETAIL_MAX,
  type SchoolAdminView,
  type SchoolChargeView,
  type SchoolContractModuleView,
  type SchoolContractStatus,
  type SchoolContractView,
  type SchoolImplantationStepView,
  schoolChargeDefaultDueOn,
  schoolContractEndAfterNotice,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  SCHOOL_IMPLANTATION_CENTS,
  SCHOOL_MAX_SEATS,
  SCHOOL_MAX_TEACHERS,
  SCHOOL_MIN_SEATS,
  SCHOOL_PRICE_BANDS,
  type SchoolPriceBand,
  schoolMonthlyPrice,
  schoolPriceBandsRefusal,
} from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { InstitutionNotFoundError, type StaffActor } from '../domain/institution'
import {
  type ChargeChange,
  type ChargeRecord,
  type ContractChange,
  type ContractModuleRecord,
  type ContractRecord,
  chargeView,
  contractView,
  type ImplantationStepChange,
  moduleView,
  SchoolConflictError,
  type SchoolCounts,
  type SchoolInstitution,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolStaffRepository,
  stepView,
} from '../domain/school'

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
  implantation: 'O valor da implantação precisa ser em centavos, zero ou mais.',
  day: 'Use uma data de verdade, no formato AAAA-MM-DD.',
  ends: 'O fim do contrato não pode vir antes do começo.',
  bands: `O contrato tem de 1 a ${MAX_BANDS} faixas de preço.`,
  ended: 'Este contrato já foi encerrado e não muda mais.',
  inForceFields: 'Depois de ativo, o contrato só muda as vagas, os professores e o fim.',
  noticeFields: 'Em aviso, o contrato só muda as vagas e os professores.',
  seatsUsed: 'Não dá para ter menos vagas do que alunos com matrícula ativa.',
  teachers:
    'Não dá para ter menos professores no plano do que os convidados e os que já aceitaram.',
  charge_contract: 'Só se cobra um contrato em vigor.',
  month: 'Use o mês no formato AAAA-MM.',
  outside: 'Este mês fica fora da vigência do contrato.',
  noImplantation: 'Este contrato não tem implantação a cobrar.',
  pix: `O texto do Pix tem até ${SCHOOL_PIX_TEXT_MAX} caracteres.`,
  invoice: 'A chave do arquivo da nota não vale.',
  charge_cancelled: 'Esta cobrança foi cancelada e não muda mais.',
  charge_paid_pix: 'O Pix só muda enquanto a cobrança está em aberto.',
  paid_cancel: 'Uma cobrança paga não é cancelada.',
  paidAt: 'Use uma data e hora de verdade para o pagamento.',
  modules: 'Cada biblioteca aparece uma vez só.',
  moduleClasses: 'Escolha as turmas cobertas ou marque todas as turmas.',
  moduleForeign: 'Uma das turmas não é desta escola.',
  stepTitle: 'O título do passo precisa ter de 2 a 120 caracteres.',
  stepDetail: `A explicação do passo tem até ${SCHOOL_STEP_DETAIL_MAX} caracteres.`,
  stepWhen: 'Use uma data e hora de verdade para o encontro.',
  stepSort: 'A ordem do passo vai de 0 a 999.',
  onlySchools: 'O contrato é só de escola.',
} as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const INVOICE_KEY = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/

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
  modules: { module: string; allClasses: boolean; classIds?: string[] }[]
}

export interface SchoolAdminServiceDeps {
  repo: SchoolStaffRepository
  logger: Logger
  clock?: () => Date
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
  if (!Number.isSafeInteger(value) || (value as number) < 0)
    throw new SchoolInvalidError(MESSAGES.implantation)
  return value as number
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
  const time = Date.parse(value)
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || !Number.isFinite(time))
    throw new SchoolInvalidError(message)
  return new Date(time)
}

function pixOf(value: string | null): string | null {
  if (value === null) return null
  const text = value.trim()
  if (!text) return null
  if (text.length > SCHOOL_PIX_TEXT_MAX) throw new SchoolInvalidError(MESSAGES.pix)
  return text
}

function invoiceKeyOf(value: string | null): string | null {
  if (value === null) return null
  const key = value.trim()
  if (!key) return null
  if (key.length > SCHOOL_INVOICE_KEY_MAX || !INVOICE_KEY.test(key) || key.includes('..'))
    throw new SchoolInvalidError(MESSAGES.invoice)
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

  /** A mudança que a situação do contrato não aceita (o 409 com a frase). */
  private changed(
    institutionId: string,
    contractId: string,
    expected: readonly SchoolContractStatus[],
    change: ContractChange,
    guard?: (counts: SchoolCounts) => void,
  ): Promise<ContractRecord> {
    return this.deps.repo
      .changeContract(institutionId, contractId, expected, change, guard)
      .then(async (record) => {
        if (record) return record
        const current = await this.deps.repo.contract(institutionId, contractId)
        if (!current) throw new SchoolNotFoundError(MESSAGES.contract)
        throw new SchoolConflictError(
          `O contrato mudou para "${SCHOOL_CONTRACT_STATUS_LABELS[current.status]}" enquanto isso. Abra de novo.`,
        )
      })
  }

  /** O bloco da escola na página da instituição no Admin. */
  async view(institutionId: string): Promise<SchoolAdminView> {
    const institution = await this.school(institutionId)
    const [contracts, charges, steps, seatsUsed, teachers] = await Promise.all([
      this.deps.repo.contracts(institutionId),
      this.deps.repo.charges(institutionId),
      this.deps.repo.steps(institutionId),
      this.deps.repo.seatsUsed(institutionId),
      this.deps.repo.teacherCounts(institutionId),
    ])
    return {
      unitName: institution.unitName,
      contracts: contracts.map(contractView),
      charges: charges.map(chargeView),
      steps: steps.map(stepView),
      seatsUsed,
      teachers,
    }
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
    const contract = await this.deps.repo.createContract({
      institutionId,
      seats: seatsOf(input.seats),
      maxTeachers:
        input.maxTeachers === undefined ? SCHOOL_MAX_TEACHERS : maxTeachersOf(input.maxTeachers),
      priceBands: bandsOf(input.priceBands ?? SCHOOL_PRICE_BANDS),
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
   * implantação ficam congeladas); em aviso, só as vagas e os professores; encerrado, nada. As vagas
   * nunca ficam abaixo dos alunos com matrícula ativa, e o limite de professores nunca abaixo dos
   * convidados e aceitos (conferido na mesma transação).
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
    const startsOn = change.startsOn ?? current.startsOn
    const endsOn = change.endsOn === undefined ? current.endsOn : change.endsOn
    if (endsOn !== null && endsOn < startsOn) throw new SchoolInvalidError(MESSAGES.ends)
    const inForce = isSchoolContractInForce(current.status)
    const seats = change.seats
    const maxTeachers = change.maxTeachers
    const guard =
      inForce && (seats !== undefined || maxTeachers !== undefined)
        ? (counts: SchoolCounts) => {
            if (seats !== undefined && seats < counts.seatsUsed)
              throw new SchoolConflictError(MESSAGES.seatsUsed)
            if (maxTeachers !== undefined && maxTeachers < counts.professors)
              throw new SchoolConflictError(MESSAGES.teachers)
          }
        : undefined
    const updated = await this.changed(institutionId, contractId, [current.status], change, guard)
    this.deps.logger.info('institutions.school.contract_updated', {
      institutionId,
      contractId,
      fields: Object.keys(change),
      actorId: actor.id,
    })
    return contractView(updated)
  }

  /** Rascunho → em vigor (um só por escola). Já em vigor devolve igual. */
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
      { status: 'ativo' },
      (counts) => {
        if (current.seats < counts.seatsUsed) throw new SchoolConflictError(MESSAGES.seatsUsed)
        if (current.maxTeachers < counts.professors)
          throw new SchoolConflictError(MESSAGES.teachers)
      },
    )
    this.deps.logger.info('institutions.school.contract_activated', {
      institutionId,
      contractId,
      actorId: actor.id,
    })
    return contractView(updated)
  }

  /**
   * O aviso para sair: em vigor → em aviso, com o fim 90 dias depois do aviso (nunca antes do
   * começo). Sem a data, o aviso é de hoje (São Paulo). Já em aviso devolve igual.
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
    const endsOn = laterDay(schoolContractEndAfterNotice(noticeOn), current.startsOn)
    const updated = await this.changed(institutionId, contractId, ['ativo'], {
      status: 'em_aviso',
      noticeOn,
      endsOn,
    })
    this.deps.logger.info('institutions.school.contract_notice', {
      institutionId,
      contractId,
      noticeOn,
      endsOn,
      actorId: actor.id,
    })
    return contractView(updated)
  }

  /**
   * Encerra (também o rascunho, que é deixado de lado). O fim vira hoje, ou fica o que já era se veio
   * antes; nunca antes do começo. Já encerrado devolve igual.
   */
  async end(
    institutionId: string,
    contractId: string,
    actor: StaffActor,
  ): Promise<SchoolContractView> {
    const current = await this.contract(institutionId, contractId)
    if (current.status === 'encerrado') return contractView(current)
    const today = this.today()
    const until = current.endsOn !== null && current.endsOn < today ? current.endsOn : today
    const updated = await this.changed(institutionId, contractId, [current.status], {
      status: 'encerrado',
      endsOn: laterDay(until, current.startsOn),
    })
    this.deps.logger.info('institutions.school.contract_ended', {
      institutionId,
      contractId,
      actorId: actor.id,
    })
    return contractView(updated)
  }

  /** Troca as bibliotecas do contrato (hoje, só a Biblioteca Escolar) e as turmas cobertas. */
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
      modules.push({ module: item.module, allClasses: item.allClasses, classIds })
    }
    const saved = await this.deps.repo.setModules(institutionId, contractId, modules)
    if (!saved) throw new SchoolNotFoundError(MESSAGES.contract)
    this.deps.logger.info('institutions.school.modules_set', {
      institutionId,
      contractId,
      modules: saved.map((m) => m.module),
      actorId: actor.id,
    })
    return { modules: saved.map(moduleView) }
  }

  // ── As cobranças ──────────────────────────────────────────────────────────────────────────

  /**
   * A cobrança do mês (o valor sai das faixas congeladas e das vagas do contrato agora) ou a
   * implantação (o valor do contrato, uma vez). Só de contrato em vigor; a mensalidade, só num mês
   * da vigência. O vencimento padrão é o dia 10 do mês.
   */
  async createCharge(
    institutionId: string,
    contractId: string,
    input: ChargeInput,
    actor: StaffActor,
  ): Promise<SchoolChargeView> {
    const contract = await this.contract(institutionId, contractId)
    if (!isSchoolContractInForce(contract.status))
      throw new SchoolConflictError(MESSAGES.charge_contract)
    if (!isSchoolChargeKind(input.kind)) throw new SchoolInvalidError('Tipo de cobrança inválido.')
    const month = input.month ?? (input.kind === 'implantacao' ? this.today().slice(0, 7) : '')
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
    const charge = await this.deps.repo.createCharge({
      institutionId,
      contractId,
      kind: input.kind,
      month,
      seats,
      amountCents,
      dueOn: input.dueOn === undefined ? schoolChargeDefaultDueOn(month) : dayOf(input.dueOn),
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
