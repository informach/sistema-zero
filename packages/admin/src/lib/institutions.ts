import {
  ASSIGNMENT_PHASES,
  type AssignmentPhase,
  COURTESY_INVITE_TTL_DAYS,
  COURTESY_PAYERS_PER_SLOT,
  type CourtesyGrantStatus,
  courtesyDayLabel,
  type InstitutionAssignmentsAdminView,
  type InstitutionCodeView,
  type InstitutionCourtesyAdminView,
  type InstitutionCourtesyItemView,
  type InstitutionCourtesyView,
  type InstitutionKind,
  type InstitutionPersonStatus,
  type InstitutionPersonView,
  type InstitutionStaffRole,
  type InstitutionStatus,
  institutionPhrase,
  isAssignmentKind,
  isInstitutionStaffRole,
} from '@sistemazero/core/institutions'

/**
 * As réguas puras das telas de Instituições (Admin, Famílias e Escolas, lote 11). O vocabulário
 * (tipos, modos, situações, papéis e os rótulos) mora em `@sistemazero/core/institutions`, assim
 * como os tipos do contrato do lote 11 (`docs/familias-e-escolas/contratos/lote-11-api.md`); aqui
 * fica só o que é desta tela.
 */

/** O filtro da lista (prancha A1): os tipos no plural, na ordem da prancha. */
export const KIND_FILTERS: readonly { kind: InstitutionKind | null; label: string }[] = [
  { kind: null, label: 'Todas' },
  { kind: 'escola', label: 'Escolas' },
  { kind: 'clinica', label: 'Clínicas' },
  { kind: 'parceira', label: 'Projetos educativos' },
]

/**
 * Quem cuida do espaço, convidado junto com a criação: a gestão na escola; a coordenação na
 * clínica e no projeto parceiro (que não têm gestão).
 */
export function stewardRoleFor(kind: InstitutionKind): InstitutionStaffRole {
  return kind === 'escola' ? 'gestao' : 'coordenacao'
}

/** O que a equipe pode fazer com cada pessoa da lista. */
export type PersonAction = 'resend' | 'cancel' | 'remove'

export const PERSON_ACTION_LABELS: Readonly<Record<PersonAction, string>> = {
  resend: 'Reenviar',
  cancel: 'Cancelar convite',
  remove: 'Retirar',
}

/**
 * Convite pendente ou vencido: reenviar (token e prazo novos) ou cancelar. Pessoa ativa: retirar
 * da instituição. Retirada e cancelado são histórico, sem ação.
 */
export function personActions(status: InstitutionPersonStatus): PersonAction[] {
  if (status === 'pending' || status === 'expired') return ['resend', 'cancel']
  if (status === 'active') return ['remove']
  return []
}

/** O tom do selo da situação da instituição. */
export const INSTITUTION_STATUS_TONE: Readonly<
  Record<InstitutionStatus, 'success' | 'warning' | 'muted'>
> = {
  em_uso: 'success',
  preparando: 'warning',
  pausada: 'muted',
  encerrada: 'muted',
}

/** O tom do selo da situação de uma pessoa. */
export const PERSON_STATUS_TONE: Readonly<
  Record<InstitutionPersonStatus, 'success' | 'warning' | 'muted' | 'destructive'>
> = {
  pending: 'warning',
  expired: 'destructive',
  active: 'success',
  ended: 'muted',
  revoked: 'muted',
}

/** A situação de um código da instituição. */
export const CODE_STATUS_LABELS: Readonly<Record<'active' | 'disabled', string>> = {
  active: 'Ativo',
  disabled: 'Desligado',
}

/**
 * O CNPJ guardado (14 caracteres, sem pontuação, letras nas 12 primeiras posições no
 * alfanumérico) com a pontuação de leitura. Fora do formato, volta como veio.
 */
export function formatCnpj(document: string): string {
  const m = /^([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})([0-9]{2})$/.exec(document)
  return m ? `${m[1]}.${m[2]}.${m[3]}/${m[4]}-${m[5]}` : document
}

/** O convite pendente ou vencido de um e-mail (para oferecer "Reenviar" no lugar de convidar). */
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

interface ErrorLike {
  status?: number
  code?: string
  message?: string
}

const FIXED_MESSAGES: Readonly<Record<string, string>> = {
  INVITATION_EXISTS:
    'Já existe um convite para este e-mail nesta instituição. Use Reenviar na lista de pessoas.',
  PERSON_ALREADY_ACTIVE: 'Esta pessoa já faz parte da instituição com este e-mail.',
  INVITATION_NOT_FOUND:
    'Este convite não é desta instituição ou não existe mais. Atualize a lista de pessoas.',
  INVITATION_UNAVAILABLE:
    'Este convite já foi aceito, retirado ou cancelado. Atualize a lista de pessoas.',
  INSTITUTION_CODE_TAKEN:
    'Este código já está em uso. Escolha outro, ou deixe o campo vazio para o sistema propor um.',
  INSTITUTION_NOT_FOUND: 'Esta instituição não existe mais.',
  // Lote 17: escola e projeto ficam sempre com o mural ligado.
  MURAL_NOT_CLINIC: 'Só o mural da clínica liga e desliga.',
  VALIDATION_ERROR: 'Confira os campos e tente de novo.',
  FORBIDDEN: 'Só Admin pode fazer isto.',
  NOT_FOUND: 'As instituições ainda não estão ligadas neste ambiente.',
}

/**
 * Os erros cuja frase vem do servidor (a regra escrita lá) e é mostrada como veio. Lote 16: os da
 * cortesia (seção 6.10 do contrato), com a frase do contrato de reserva quando o servidor não manda.
 */
const SERVER_PHRASE_CODES = new Set([
  'INSTITUTION_INVALID',
  'INSTITUTION_UNAVAILABLE',
  'COURTESY_INVALID',
  'COURTESY_NO_SLOT',
  'COURTESY_EXISTS',
  'COURTESY_UNAVAILABLE',
  'COURTESY_NOT_FOUND',
  'COURTESY_STATE',
  'COURTESY_COUNT_BUSY',
])

const SERVER_PHRASE_FALLBACK: Readonly<Record<string, string>> = {
  INSTITUTION_UNAVAILABLE: 'Esta instituição não está recebendo pessoas agora.',
  COURTESY_INVALID: 'Confira os campos e tente de novo.',
  COURTESY_NO_SLOT: `Ainda não há plano de cortesia livre. Um plano chega a cada ${COURTESY_PAYERS_PER_SLOT} famílias pagantes pelo código.`,
  COURTESY_EXISTS: 'Já existe uma indicação aberta para este e-mail.',
  COURTESY_UNAVAILABLE: 'Esta instituição não está oferecendo o plano pelo código agora.',
  COURTESY_NOT_FOUND: 'Não encontramos esta cortesia.',
  COURTESY_STATE: 'Esta cortesia mudou de situação. Veja a lista de novo.',
  COURTESY_COUNT_BUSY: 'A contagem está rodando agora. Tente de novo em instantes.',
}

/**
 * O recado em português para um erro das rotas de instituições. `INSTITUTION_INVALID` (ex.:
 * "CNPJ inválido.") e `INSTITUTION_UNAVAILABLE` (instituição pausada ou encerrada, ao convidar ou
 * reenviar) trazem a frase escrita pelo servidor, que é mostrada como veio.
 */
export function institutionErrorMessage(
  error: unknown,
  fallback = 'Não deu certo agora. Tente de novo.',
): string {
  const e = (error ?? {}) as ErrorLike
  if (e.code && SERVER_PHRASE_CODES.has(e.code)) {
    const phrase = e.message?.trim()
    if (phrase) return phrase
    if (SERVER_PHRASE_FALLBACK[e.code]) return SERVER_PHRASE_FALLBACK[e.code] as string
  }
  if (e.code && FIXED_MESSAGES[e.code]) return FIXED_MESSAGES[e.code] as string
  if (e.status === 429) return 'Muitas ações seguidas. Espere um minuto e tente de novo.'
  if (e.status === 502 || e.status === 503 || e.status === 504)
    return 'O serviço não respondeu agora. Tente de novo em instantes.'
  return fallback
}

// ── O plano de cortesia (lote 16) ───────────────────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seção 10.2. A contagem e a
// situação de cada cortesia saem do core (`courtesyCountSentence`, `courtesyItemSentence`), as
// mesmas frases que a tela da instituição usará no Lote 19; aqui fica só o que é do Admin. Nenhuma
// frase usa artigo ou pronome para a criança.

/** Uma cortesia como o Admin a lê (com quem indicou e os meses liberados). */
export type AdminCourtesyItem = InstitutionCourtesyAdminView['courtesies'][number]

/**
 * O código do link do e-mail da indicação: o ativo mais antigo (regra adotada 56). `null` quando
 * a instituição não tem código ativo.
 */
export function oldestActiveCode(codes: readonly InstitutionCodeView[]): string | null {
  const active = codes
    .filter((code) => code.status === 'active')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.code.localeCompare(b.code))
  return active[0]?.code ?? null
}

/** As vagas livres (cortesias que ainda dá para indicar). */
export function courtesyFreeSlots(view: Pick<InstitutionCourtesyView, 'slots' | 'open'>): number {
  return Math.max(0, view.slots - view.open)
}

/** "Bolsista ainda não indicado." (prancha A7), no plural quando há mais de uma vaga livre. */
export function courtesyFreeSlotsText(free: number): string | null {
  if (free <= 0) return null
  return free === 1 ? 'Bolsista ainda não indicado.' : `${free} bolsistas ainda não indicados.`
}

/** Por que a instituição não pode indicar agora (a vaga cheia já está na frase da contagem). */
export function courtesyBlockedText(
  blocked: InstitutionCourtesyView['indicateBlocked'],
  institutionName: string,
): string | null {
  const inst = institutionPhrase(institutionName, 'sujeito')
  if (blocked === 'instituicao-indisponivel')
    return `${inst} não está oferecendo o plano pelo código agora.`
  if (blocked === 'sem-codigo') return `${inst} ainda não tem um código ativo para as famílias.`
  return null
}

/** O recado abaixo do formulário de indicar. */
export function courtesyFormNote(institutionName: string): string {
  return `A família recebe um e-mail com o link do código ${institutionPhrase(institutionName, 'de')}. Ela entra com este e-mail e faz a inscrição sem pagar. A indicação vale por ${COURTESY_INVITE_TTL_DAYS} dias.`
}

/** Depois de indicar: o e-mail saiu, ou a equipe avisa a família pelo código e pelo e-mail. */
export function courtesyIndicatedMessage(input: {
  emailSent: boolean
  email: string
  code: string | null
}): string {
  if (input.emailSent) return `Indicação feita. Mandamos o e-mail para ${input.email}.`
  const code = input.code ? `pelo código ${input.code}` : 'pelo código da instituição'
  return `Indicação feita, mas o e-mail não saiu. Avise a família para entrar ${code} com o e-mail ${input.email}.`
}

/** Quem indicou (só no Admin): a instituição ou a equipe, com o nome quando há. */
export function courtesyIndicatedByText(
  item: Pick<AdminCourtesyItem, 'indicatedVia' | 'indicatedByName'>,
): string {
  const who = item.indicatedVia === 'equipe' ? 'pela equipe' : 'pela instituição'
  const name = item.indicatedByName?.replace(/\s+/g, ' ').trim()
  return name ? `Indicada ${who} (${name}).` : `Indicada ${who}.`
}

const MONTH_LABEL = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** `2026-12` → "dezembro de 2026" (fora do formato, como veio). */
export function courtesyMonthLabel(month: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month)
  if (!m) return month
  return MONTH_LABEL.format(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15)))
}

type CourtesyGrant = { month: string; status: CourtesyGrantStatus; attempts: number }

/** "Meses liberados: dezembro de 2026 e janeiro de 2027." (só no Admin); nenhum, `null`. */
export function courtesyGrantsText(grants: readonly CourtesyGrant[]): string | null {
  const months = grants
    .filter((grant) => grant.status === 'liberada')
    .map((grant) => grant.month)
    .sort()
    .map(courtesyMonthLabel)
  const last = months.pop()
  if (last === undefined) return null
  if (months.length === 0) return `Mês liberado: ${last}.`
  return `Meses liberados: ${months.join(', ')} e ${last}.`
}

/**
 * A última falha da liberação (só no Admin): o mês mais recente que não foi liberado. Pendente
 * depois de tentar = o members não respondeu (o ciclo tenta de novo); recusada = o members recusou
 * aquele mês (alguém revogou a matrícula no Admin do members). Pendente sem tentativa ainda: nada.
 */
export function courtesyGrantIssue(grants: readonly CourtesyGrant[]): string | null {
  const latest = [...grants]
    .filter((grant) => grant.status !== 'liberada')
    .sort((a, b) => b.month.localeCompare(a.month))[0]
  if (!latest) return null
  if (latest.status === 'recusada')
    return `O members recusou a liberação de ${courtesyMonthLabel(latest.month)}.`
  return latest.attempts > 0 ? 'O members não respondeu na última tentativa.' : null
}

/** A janela de "Parar a renovação" (10.2). */
export function courtesyStopDialog(
  item: Pick<InstitutionCourtesyItemView, 'childName' | 'lastDay'>,
): {
  title: string
  message: string
} {
  const name = item.childName.replace(/\s+/g, ' ').trim()
  const last = courtesyDayLabel(item.lastDay)
  return {
    title: `Parar a renovação do plano de cortesia de ${name}?`,
    message: `O plano vale até ${last ?? 'o fim do mês'} e não é renovado. Depois disso, a vaga volta e dá para indicar outra família.`,
  }
}

// ── Tarefas e planos (lote 18) ──────────────────────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 4.7, 10 e 12.2. A equipe
// vê só a lista: sem nomes de crianças, sem o objetivo do plano e sem fatos (regra adotada 86). As
// frases da linha, do vazio e do rodapé saem do core (`assignmentAdminRowText`,
// `ASSIGNMENT_ADMIN_EMPTY_MESSAGE`, `ASSIGNMENT_ADMIN_FOOTNOTE`).

type AdminAssignmentItem = InstitutionAssignmentsAdminView['items'][number]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isInstantOrNull(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)))
}

function isAssignmentPhase(value: unknown): value is AssignmentPhase {
  return typeof value === 'string' && (ASSIGNMENT_PHASES as readonly string[]).includes(value)
}

function adminAssignmentItemOf(raw: unknown): AdminAssignmentItem | null {
  if (!isRecord(raw)) return null
  const { id, kind, lessonSetTitle, recipients, phase, startsAt, dueAt } = raw
  const { resultsRecordedAt, createdByRole } = raw
  if (typeof id !== 'string' || !isAssignmentKind(kind) || typeof lessonSetTitle !== 'string')
    return null
  if (!isCount(recipients) || !isAssignmentPhase(phase)) return null
  if (!isInstantOrNull(startsAt) || !isInstantOrNull(dueAt) || !isInstantOrNull(resultsRecordedAt))
    return null
  if (!isInstitutionStaffRole(createdByRole)) return null
  return {
    id,
    kind,
    lessonSetTitle,
    recipients,
    phase,
    startsAt,
    dueAt,
    resultsRecordedAt,
    createdByRole,
  }
}

/**
 * A vista do bloco "Tarefas e planos" remontada campo a campo: o BFF guarda a regra adotada 86
 * também do lado do Admin. Passam só as contagens por fase (a fase ausente conta 0) e, de cada
 * item, o tipo, o nome do conjunto, quantas crianças, a fase, as datas e o papel de quem passou.
 * Campo a mais (um nome, o objetivo, os fatos) nunca chega à tela; item ou contagem fora da forma
 * recusa a vista inteira (`null`, que o BFF devolve como 502).
 */
export function institutionAssignmentsAdminViewOf(
  body: unknown,
): InstitutionAssignmentsAdminView | null {
  if (!isRecord(body) || !Array.isArray(body.items)) return null
  const rawCounts = isRecord(body.counts) ? body.counts : {}
  const counts: Record<AssignmentPhase, number> = {
    rascunho: 0,
    agendada: 0,
    em_andamento: 0,
    prazo_encerrado: 0,
    encerrada: 0,
  }
  for (const phase of ASSIGNMENT_PHASES) {
    const value = rawCounts[phase] ?? 0
    if (!isCount(value)) return null
    counts[phase] = value
  }
  const items: AdminAssignmentItem[] = []
  for (const raw of body.items) {
    const item = adminAssignmentItemOf(raw)
    if (item === null) return null
    items.push(item)
  }
  return { counts, items }
}

/** Quantas tarefas e planos a instituição tem, somando as fases (o rascunho conta). */
export function assignmentsTotal(counts: Readonly<Record<AssignmentPhase, number>>): number {
  return ASSIGNMENT_PHASES.reduce((total, phase) => total + counts[phase], 0)
}
