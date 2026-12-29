import {
  INSTITUTION_PERSON_STATUS_LABELS,
  type InstitutionDetailView,
  type InstitutionPersonStatus,
  type InstitutionPersonView,
  type InstitutionStatus,
  type InstitutionView,
  isSchoolContractInForce,
  SCHOOL_CHARGE_STATUS_LABELS,
  type SchoolAdminClassView,
  type SchoolAdminSummaryView,
  type SchoolAdminView,
  type SchoolChargeStatus,
  type SchoolChargeView,
  type SchoolContractModuleView,
  type SchoolContractStatus,
  type SchoolContractView,
  schoolInvoiceKeyRefusal,
} from '@sistemazero/core/institutions'
import { SCHOOL_MAX_SEATS, SCHOOL_MIN_SEATS } from '@sistemazero/core/school-pricing'

/**
 * As réguas puras das telas de Escolas no Admin (Sistema Zero Escola, lote G, 05/12/2026). O
 * vocabulário (situações, rótulos, preço por faixa) mora no core (`@sistemazero/core/institutions`
 * e `@sistemazero/core/school-pricing`); aqui fica só o que é desta tela. Sem nada de servidor.
 */

type Tone = 'success' | 'warning' | 'muted' | 'destructive' | 'default'

/** O tom do selo da situação da escola (o texto vem sempre junto). */
export const SCHOOL_STATUS_TONE: Readonly<Record<InstitutionStatus, Tone>> = {
  em_uso: 'success',
  preparando: 'warning',
  pausada: 'muted',
  encerrada: 'muted',
}

export const CONTRACT_STATUS_TONE: Readonly<Record<SchoolContractStatus, Tone>> = {
  rascunho: 'warning',
  ativo: 'success',
  em_aviso: 'warning',
  encerrado: 'muted',
}

export const CHARGE_STATUS_TONE: Readonly<Record<SchoolChargeStatus, Tone>> = {
  aberta: 'warning',
  paga: 'success',
  cancelada: 'muted',
}

export const PERSON_STATUS_TONE: Readonly<Record<InstitutionPersonStatus, Tone>> = {
  pending: 'warning',
  expired: 'destructive',
  active: 'success',
  ended: 'muted',
  revoked: 'muted',
}

/** As abas da página de uma escola, na ordem da tela. */
export const SCHOOL_TABS = [
  { value: 'contrato', label: 'Contrato' },
  { value: 'bibliotecas', label: 'Bibliotecas' },
  { value: 'oficinas', label: 'Oficinas' },
  { value: 'cobrancas', label: 'Cobranças' },
  { value: 'implantacao', label: 'Implantação' },
  { value: 'gestao', label: 'Gestão' },
  { value: 'encerramento', label: 'Encerramento' },
] as const
export type SchoolTab = (typeof SCHOOL_TABS)[number]['value']

export function isSchoolTab(value: unknown): value is SchoolTab {
  return SCHOOL_TABS.some((tab) => tab.value === value)
}

/** Quantas escolas por página da lista (o resumo de todas vem na própria lista do serviço). */
export const SCHOOLS_PAGE_SIZE = 20

/** A página de uma escola: o cadastro e o bloco da escola, lidos juntos pelo BFF. */
export interface SchoolDetail {
  institution: InstitutionDetailView
  school: SchoolAdminView
}

/** O que cada aba recebe da página. */
export interface SchoolTabProps {
  schoolId: string
  detail: SchoolDetail
  canWrite: boolean
  /** Lê a escola de novo depois de uma mudança. */
  onChanged: () => void | Promise<void>
}

// ── O contrato ──────────────────────────────────────────────────────────────────────────────

/** O contrato em vigor (ativo ou em aviso), ou `null`. */
export function contractInForce(
  contracts: readonly SchoolContractView[],
): SchoolContractView | null {
  return contracts.find((contract) => isSchoolContractInForce(contract.status)) ?? null
}

/**
 * O contrato que a tela mostra: o em vigor; sem ele, o rascunho mais novo; sem rascunho, o
 * encerrado mais novo. Os contratos chegam do mais novo para o mais antigo.
 */
export function currentContract(
  contracts: readonly SchoolContractView[],
): SchoolContractView | null {
  return (
    contractInForce(contracts) ??
    contracts.find((contract) => contract.status === 'rascunho') ??
    contracts[0] ??
    null
  )
}

/**
 * O contrato que recebe a cobrança: o em vigor ou, sem ele, o encerrado mais novo (os últimos
 * meses e a implantação ainda se cobram). O rascunho nunca é cobrado.
 */
export function billableContract(
  contracts: readonly SchoolContractView[],
): SchoolContractView | null {
  return (
    contractInForce(contracts) ??
    contracts.find((contract) => contract.status === 'encerrado') ??
    null
  )
}

/** A faixa escrita como no canvas: "1ª a 20ª" ou "201ª em diante". */
export function bandRangeLabel(band: { from: number; to: number | null }): string {
  return band.to === null ? `${band.from}ª em diante` : `${band.from}ª a ${band.to}ª`
}

/**
 * O CNPJ guardado (14 caracteres, sem pontuação, letras nas 12 primeiras posições no
 * alfanumérico) com a pontuação de leitura. Fora do formato, volta como veio.
 */
export function formatCnpj(document: string): string {
  const m = /^([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})([0-9]{2})$/.exec(document)
  return m ? `${m[1]}.${m[2]}.${m[3]}/${m[4]}-${m[5]}` : document
}

/** "88 vagas" / "1 vaga". */
export function seatsLabel(seats: number): string {
  return `${seats.toLocaleString('pt-BR')} ${seats === 1 ? 'vaga' : 'vagas'}`
}

/** As vagas digitadas: inteiro de 20 a 5.000; senão `null`. */
export function parseSeats(raw: string): number | null {
  const text = raw.trim()
  if (!/^\d+$/.test(text)) return null
  const seats = Number(text)
  return seats >= SCHOOL_MIN_SEATS && seats <= SCHOOL_MAX_SEATS ? seats : null
}

/** Reais digitados ("1.490,00", "1490", "1490.5") em centavos; vazio ou torto vira `null`. */
export function parseReais(raw: string): number | null {
  const text = raw.trim().replace(/^R\$\s*/i, '')
  if (!text) return null
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  return Math.round(Number(normalized) * 100)
}

/** Centavos como o campo de reais mostra ("1490,00"). */
export function centsToReaisInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}

// ── Datas ───────────────────────────────────────────────────────────────────────────────────

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const

/** "2027-03" → "Março de 2027". Fora do formato, volta como veio. */
export function monthLabel(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month)
  const name = m ? MONTHS[Number(m[2]) - 1] : undefined
  return m && name ? `${name} de ${m[1]}` : month
}

/** "2027-03-10" → "10/03/2027". Fora do formato, volta como veio. */
export function formatDay(day: string | null): string {
  if (!day) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : day
}

const SP_DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const SP_DATE = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** Um instante no relógio de São Paulo: "27/01/2027, 14:00". */
export function formatInstant(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : SP_DATE_TIME.format(date)
}

/** O dia de um instante no relógio de São Paulo: "09/02/2027". */
export function formatInstantDay(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : SP_DATE.format(date)
}

/**
 * O `datetime-local` ("2027-01-27T14:00") como instante de São Paulo, com o fuso que o serviço
 * exige ("2027-01-27T14:00:00-03:00"). São Paulo não tem horário de verão desde 2019.
 */
export function localDateTimeToSaoPaulo(value: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value.trim())
  return m ? `${m[1]}T${m[2]}:00-03:00` : null
}

// ── As cobranças ────────────────────────────────────────────────────────────────────────────

/** A situação da cobrança sempre com texto: "Em aberto, vence em 10/03/2027", "Paga em 09/02/2027". */
export function chargeStateText(charge: SchoolChargeView, today: string): string {
  if (charge.status === 'paga') {
    const day = formatInstantDay(charge.paidAt)
    return day ? `Paga em ${day}` : SCHOOL_CHARGE_STATUS_LABELS.paga
  }
  if (charge.status === 'cancelada') return SCHOOL_CHARGE_STATUS_LABELS.cancelada
  if (charge.dueOn < today) return `Vencida em ${formatDay(charge.dueOn)}`
  return `Em aberto, vence em ${formatDay(charge.dueOn)}`
}

/** As cobranças em aberto (quantas, a soma e as vencidas). */
export function openChargesOf(
  charges: readonly SchoolChargeView[],
  today: string,
): { count: number; cents: number; overdue: number } {
  const open = charges.filter((charge) => charge.status === 'aberta')
  return {
    count: open.length,
    cents: open.reduce((sum, charge) => sum + charge.amountCents, 0),
    overdue: open.filter((charge) => charge.dueOn < today).length,
  }
}

/** O tipo do arquivo da nota fiscal: só PDF (G, revisão). */
export const INVOICE_FILE_TYPE = 'application/pdf'

/**
 * A chave do arquivo da nota a partir da referência do upload privado (`r2priv:<chave>`), no
 * formato que o serviço das escolas aceita (a régua do core: termina em `.pdf`). Fora disso, `null`.
 */
export function invoiceKeyFromReference(reference: string): string | null {
  const key = reference.startsWith('r2priv:') ? reference.slice('r2priv:'.length) : ''
  return key && schoolInvoiceKeyRefusal(key) === null ? key : null
}

// ── As bibliotecas ──────────────────────────────────────────────────────────────────────────

/** A Biblioteca Escolar do contrato, ou `null` quando não está contratada. */
export function libraryOf(contract: SchoolContractView | null): SchoolContractModuleView | null {
  return contract?.modules.find((m) => m.module === 'biblioteca_escolar') ?? null
}

/** O módulo Oficinas do contrato, com os limites contratados. */
export function workshopsOf(contract: SchoolContractView | null): SchoolContractModuleView | null {
  return contract?.modules.find((m) => m.module === 'oficinas') ?? null
}

/**
 * Os outros módulos do contrato, como o `PUT …/modules` os pede: a troca é da lista inteira, então
 * salvar um módulo manda os demais como estão (sem isso, salvar a biblioteca apagaria as oficinas).
 */
export function otherModulesPayload(
  contract: SchoolContractView | null,
  except: SchoolContractModuleView['module'],
) {
  return (contract?.modules ?? [])
    .filter((m) => m.module !== except)
    .map((m) => ({
      module: m.module,
      allClasses: m.allClasses,
      classIds: m.allClasses ? [] : [...m.classIds],
      ...(m.module === 'oficinas' ? { workshopLimits: m.workshopLimits ?? null } : {}),
    }))
}

/** As turmas que a Biblioteca Escolar alcança (todas as ativas, ou as escolhidas). */
export function coveredClasses(
  library: SchoolContractModuleView,
  classes: readonly SchoolAdminClassView[],
): SchoolAdminClassView[] {
  if (library.allClasses) return classes.filter((c) => c.status === 'ativa')
  const wanted = new Set(library.classIds)
  return classes.filter((c) => wanted.has(c.id))
}

/** "5º A" / "5º A e 5º B" / "4º A, 5º A e 5º B". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}

/** A frase do canvas: "44 alunos do 5º A e do 5º B" (ou "Todas as turmas · 88 alunos"). */
export function librarySentence(
  library: SchoolContractModuleView,
  classes: readonly SchoolAdminClassView[],
): string {
  const covered = coveredClasses(library, classes)
  const students = covered.reduce((sum, c) => sum + c.students, 0)
  const alunos = `${students} ${students === 1 ? 'aluno' : 'alunos'}`
  if (library.allClasses) return `Todas as turmas, hoje com ${alunos}`
  if (covered.length === 0) return 'Nenhuma turma escolhida ainda'
  return `${alunos} ${joinNames(covered.map((c) => `do ${c.name}`))}`
}

// ── As pessoas (a gestão) ───────────────────────────────────────────────────────────────────

/** O que a equipe pode fazer com cada pessoa da lista. */
export type PersonAction = 'resend' | 'cancel' | 'remove'

export const PERSON_ACTION_LABELS: Readonly<Record<PersonAction, string>> = {
  resend: 'Reenviar',
  cancel: 'Cancelar convite',
  remove: 'Retirar',
}

/** Convite enviado ou vencido: reenviar ou cancelar. Pessoa ativa: retirar. O resto é histórico. */
export function personActions(status: InstitutionPersonStatus): PersonAction[] {
  if (status === 'pending' || status === 'expired') return ['resend', 'cancel']
  if (status === 'active') return ['remove']
  return []
}

/**
 * A situação da pessoa sempre com texto: o rótulo do core e a data que importa ("Convite enviado,
 * vale até 18/12/2026"; "Ativa, aceitou em 04/12/2026").
 */
export function personStateText(person: InstitutionPersonView): string {
  const label = INSTITUTION_PERSON_STATUS_LABELS[person.status]
  const at = (iso: string | null, prefix: string) => {
    const day = formatInstantDay(iso)
    return day ? `${label}, ${prefix} ${day}` : label
  }
  if (person.status === 'pending') return at(person.expiresAt, 'vale até')
  if (person.status === 'expired') return at(person.expiresAt, 'venceu em')
  if (person.status === 'active') return at(person.acceptedAt, 'aceitou em')
  if (person.status === 'ended') return at(person.endedAt, 'em')
  return label
}

/** O convite enviado ou vencido de um e-mail (para oferecer "Reenviar" no lugar de convidar). */
export function openInvitationFor(
  people: readonly InstitutionPersonView[],
  email: string,
): InstitutionPersonView | null {
  const wanted = email.trim().toLowerCase()
  return (
    people.find(
      (p) => p.email.toLowerCase() === wanted && (p.status === 'pending' || p.status === 'expired'),
    ) ?? null
  )
}

// ── A lista ─────────────────────────────────────────────────────────────────────────────────

export interface SchoolListItem {
  institution: InstitutionView
  /** `null` quando o resumo não veio (a linha diz "Não carregou", sem inventar número). */
  summary: SchoolAdminSummaryView | null
}

export interface SchoolListPage {
  items: SchoolListItem[]
  total: number
  page: number
  pageSize: number
}

// ── Os erros ────────────────────────────────────────────────────────────────────────────────

interface ErrorLike {
  status?: number
  code?: string
  message?: string
}

const FIXED_MESSAGES: Readonly<Record<string, string>> = {
  INVITATION_EXISTS:
    'Já existe um convite para este e-mail nesta escola. Use Reenviar na lista de pessoas.',
  PERSON_ALREADY_ACTIVE: 'Esta pessoa já faz parte da escola com este e-mail.',
  INVITATION_NOT_FOUND:
    'Este convite não é desta escola ou não existe mais. Atualize a lista de pessoas.',
  INSTITUTION_NOT_FOUND: 'Esta escola não existe mais.',
  VALIDATION_ERROR: 'Confira os campos e tente de novo.',
  FORBIDDEN: 'Só Admin pode fazer isto.',
  NOT_FOUND: 'As escolas ainda não estão ligadas neste ambiente.',
}

/** Os erros cuja frase vem do servidor (a regra escrita lá) e aparece como veio. */
const SERVER_PHRASE_CODES = new Set([
  'INSTITUTION_INVALID',
  'INSTITUTION_UNAVAILABLE',
  'INVITATION_UNAVAILABLE',
  'SCHOOL_INVALID',
  'SCHOOL_NOT_FOUND',
  'SCHOOL_CONFLICT',
  'TEACHER_LIMIT',
])

/** O recado em português para um erro das rotas de escolas. */
export function schoolErrorMessage(
  error: unknown,
  fallback = 'Não deu certo agora. Tente de novo.',
): string {
  const e = (error ?? {}) as ErrorLike
  if (e.code && SERVER_PHRASE_CODES.has(e.code)) {
    const phrase = e.message?.trim()
    if (phrase) return phrase
  }
  if (e.code && FIXED_MESSAGES[e.code]) return FIXED_MESSAGES[e.code] as string
  if (e.status === 429) return 'Muitas ações seguidas. Espere um minuto e tente de novo.'
  if (e.status === 502 || e.status === 503 || e.status === 504)
    return 'O serviço não respondeu agora. Tente de novo em instantes.'
  return fallback
}
