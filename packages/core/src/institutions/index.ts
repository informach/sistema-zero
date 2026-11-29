/**
 * O vocabulário das instituições (Famílias e Escolas, Fase 2): escolas, clínicas e projetos
 * parceiros. Uma lista só, usada pelo serviço `institutions`, pelo Admin e, a partir do lote 10,
 * pelos vínculos do Auth. Os ids são gravados no banco e viajam no token: id nunca muda nem sai
 * (valor novo é acréscimo, com CHECK novo no banco).
 */

export const INSTITUTION_KINDS = ['escola', 'clinica', 'parceira'] as const
export type InstitutionKind = (typeof INSTITUTION_KINDS)[number]

export const INSTITUTION_KIND_LABELS: Readonly<Record<InstitutionKind, string>> = {
  escola: 'Escola',
  clinica: 'Clínica',
  parceira: 'Projeto educativo',
}

/**
 * Como a instituição contrata. Uma instituição pode ter mais de um modo (a escola com a grade e o
 * contraturno, por exemplo):
 * - `grade`: a escola paga a sala de aula (todos os alunos das turmas da grade);
 * - `codigo`: a família paga o plano pelo código da instituição (contraturno, clínica, parceira);
 * - `vagas`: a instituição paga as vagas das crianças que indica;
 * - `programa`: programa próprio da instituição, sobre os conjuntos de aulas.
 */
export const INSTITUTION_CONTRACT_MODES = ['grade', 'codigo', 'vagas', 'programa'] as const
export type InstitutionContractMode = (typeof INSTITUTION_CONTRACT_MODES)[number]

export const INSTITUTION_CONTRACT_MODE_LABELS: Readonly<Record<InstitutionContractMode, string>> = {
  grade: 'Grade, paga pela escola',
  codigo: 'A família paga pelo código',
  vagas: 'Vagas pagas pela instituição',
  programa: 'Programa próprio',
}

/** A grade (a escola paga a sala de aula) só existe na escola. */
export function contractModesFor(kind: InstitutionKind): readonly InstitutionContractMode[] {
  return kind === 'escola' ? INSTITUTION_CONTRACT_MODES : ['codigo', 'vagas', 'programa']
}

export const INSTITUTION_STATUSES = ['preparando', 'em_uso', 'pausada', 'encerrada'] as const
export type InstitutionStatus = (typeof INSTITUTION_STATUSES)[number]

export const INSTITUTION_STATUS_LABELS: Readonly<Record<InstitutionStatus, string>> = {
  preparando: 'Preparando',
  em_uso: 'Em uso',
  pausada: 'Pausada',
  encerrada: 'Encerrada',
}

/** Os papéis de quem trabalha na instituição (o aluno tem vínculo próprio, no lote 28). */
export const INSTITUTION_STAFF_ROLES = [
  'gestao',
  'coordenacao',
  'professor',
  'profissional',
] as const
export type InstitutionStaffRole = (typeof INSTITUTION_STAFF_ROLES)[number]

export const INSTITUTION_STAFF_ROLE_LABELS: Readonly<Record<InstitutionStaffRole, string>> = {
  gestao: 'Gestão',
  coordenacao: 'Coordenação',
  professor: 'Professor',
  profissional: 'Profissional',
}

/** Na escola há gestão, coordenação e professores; na clínica e na parceira, coordenação e profissionais. */
export function staffRolesFor(kind: InstitutionKind): readonly InstitutionStaffRole[] {
  return kind === 'escola'
    ? ['gestao', 'coordenacao', 'professor']
    : ['coordenacao', 'profissional']
}

export function isInstitutionKind(value: unknown): value is InstitutionKind {
  return typeof value === 'string' && (INSTITUTION_KINDS as readonly string[]).includes(value)
}

export function isInstitutionStatus(value: unknown): value is InstitutionStatus {
  return typeof value === 'string' && (INSTITUTION_STATUSES as readonly string[]).includes(value)
}

export function isInstitutionContractMode(value: unknown): value is InstitutionContractMode {
  return (
    typeof value === 'string' && (INSTITUTION_CONTRACT_MODES as readonly string[]).includes(value)
  )
}

export function isInstitutionStaffRole(value: unknown): value is InstitutionStaffRole {
  return typeof value === 'string' && (INSTITUTION_STAFF_ROLES as readonly string[]).includes(value)
}

/** O código que a família digita (ex.: `GIRASSOL-CRIAR`): maiúsculas, números e hífen, 4 a 32. */
export const INSTITUTION_CODE_PATTERN = /^[A-Z0-9](?:[A-Z0-9-]{2,30})[A-Z0-9]$/

/**
 * Normaliza o que a pessoa digitou: maiúsculas, sem acento, espaços e sublinhados viram hífen,
 * hífens repetidos viram um e os das pontas saem. Devolve `null` se o resultado não for um código
 * válido.
 */
export function normalizeInstitutionCode(raw: string): string | null {
  const code = raw
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
  return INSTITUTION_CODE_PATTERN.test(code) ? code : null
}

/** O nome da instituição: aparado, espaços juntados, de 2 a 160 caracteres. */
export function normalizeInstitutionName(raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim()
  return name.length >= 2 && name.length <= 160 ? name : null
}

/** O CNPJ guardado: 12 letras ou números e os 2 dígitos verificadores, sem pontuação. */
export const CNPJ_PATTERN = /^[0-9A-Z]{12}[0-9]{2}$/

/**
 * CNPJ sem a pontuação e com os dois dígitos verificadores conferidos. Aceita o CNPJ alfanumérico
 * que a Receita Federal emite desde julho de 2026 (IN RFB 2.229/2024): as 12 primeiras posições
 * podem ter letras, e cada caractere vale o código ASCII menos 48 na conta dos verificadores (nos
 * números, o próprio número). O CNPJ só de números segue igual.
 */
export function normalizeCnpj(raw: string): string | null {
  const value = raw.toUpperCase().replace(/[\s./-]/g, '')
  if (!CNPJ_PATTERN.test(value) || /^(.)\1{13}$/.test(value)) return null
  const check = (length: number): number => {
    const weights =
      length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const sum = weights.reduce((acc, weight, i) => acc + (value.charCodeAt(i) - 48) * weight, 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  return check(12) === Number(value[12]) && check(13) === Number(value[13]) ? value : null
}

/** Instituição como o Admin da equipe a lê. */
export interface InstitutionView {
  id: string
  kind: InstitutionKind
  name: string
  slug: string
  contractModes: InstitutionContractMode[]
  status: InstitutionStatus
  /** CNPJ sem pontuação (pode ser alfanumérico), ou `null`. */
  document: string | null
  createdAt: string
  updatedAt: string
}

export interface InstitutionCodeView {
  id: string
  code: string
  status: 'active' | 'disabled'
  createdAt: string
}

/** Entrada de alguém da equipe do Sistema Zero no espaço da instituição, com o motivo. */
export interface InstitutionStaffEntryView {
  id: string
  actorId: string
  actorName: string | null
  reason: string
  createdAt: string
}

export interface InstitutionDetailView extends InstitutionView {
  codes: InstitutionCodeView[]
  pendingInvitations: number
  /** As entradas mais recentes da equipe (até 20). */
  staffEntries: InstitutionStaffEntryView[]
}

/** O motivo da entrada da equipe no espaço: aparado, de 10 a 500 caracteres. */
export function normalizeStaffEntryReason(raw: string): string | null {
  const reason = raw.replace(/\s+/g, ' ').trim()
  return reason.length >= 10 && reason.length <= 500 ? reason : null
}

// ── Vínculos com a instituição (lote 10) ────────────────────────────────────────────────────
// O vínculo mora no Auth (`auth.institution_links`), entra no token como a claim `inst` e chega
// aos serviços no cabeçalho `x-auth-institutions`. Quem grava e encerra é o serviço
// `institutions`, pelas rotas internas do Auth.

/** Os papéis de um vínculo: a equipe da instituição e o aluno. */
export const INSTITUTION_LINK_ROLES = [...INSTITUTION_STAFF_ROLES, 'aluno'] as const
export type InstitutionLinkRole = (typeof INSTITUTION_LINK_ROLES)[number]

export const INSTITUTION_LINK_ROLE_LABELS: Readonly<Record<InstitutionLinkRole, string>> = {
  ...INSTITUTION_STAFF_ROLE_LABELS,
  aluno: 'Aluno',
}

/** Os papéis que cabem em cada tipo de instituição: os da equipe dela e o aluno. */
export function linkRolesFor(kind: InstitutionKind): readonly InstitutionLinkRole[] {
  return [...staffRolesFor(kind), 'aluno']
}

export function isInstitutionLinkRole(value: unknown): value is InstitutionLinkRole {
  return typeof value === 'string' && (INSTITUTION_LINK_ROLES as readonly string[]).includes(value)
}

/** Ano escolar do aluno (só no vínculo de aluno, opcional): ensino fundamental e médio. */
export const INSTITUTION_GRADES = [
  'ef1',
  'ef2',
  'ef3',
  'ef4',
  'ef5',
  'ef6',
  'ef7',
  'ef8',
  'ef9',
  'em1',
  'em2',
  'em3',
] as const
export type InstitutionGrade = (typeof INSTITUTION_GRADES)[number]

export const INSTITUTION_GRADE_LABELS: Readonly<Record<InstitutionGrade, string>> = {
  ef1: '1º ano',
  ef2: '2º ano',
  ef3: '3º ano',
  ef4: '4º ano',
  ef5: '5º ano',
  ef6: '6º ano',
  ef7: '7º ano',
  ef8: '8º ano',
  ef9: '9º ano',
  em1: '1ª série do ensino médio',
  em2: '2ª série do ensino médio',
  em3: '3ª série do ensino médio',
}

export function isInstitutionGrade(value: unknown): value is InstitutionGrade {
  return typeof value === 'string' && (INSTITUTION_GRADES as readonly string[]).includes(value)
}

/**
 * Estado do vínculo: `pending` (o aluno antes do bilhete do primeiro acesso: não entra no
 * token), `active` (vale enquanto estiver no prazo) e `ended` (encerrado; fica de histórico).
 */
export const INSTITUTION_LINK_STATUSES = ['pending', 'active', 'ended'] as const
export type InstitutionLinkStatus = (typeof INSTITUTION_LINK_STATUSES)[number]

export function isInstitutionLinkStatus(value: unknown): value is InstitutionLinkStatus {
  return (
    typeof value === 'string' && (INSTITUTION_LINK_STATUSES as readonly string[]).includes(value)
  )
}

/**
 * Um vínculo como viaja no token (claim `inst`), com nomes curtos para o token não crescer:
 * `i` = id da instituição, `k` = tipo, `r` = papel, `g` = ano escolar (só no aluno).
 */
export interface InstitutionLinkClaim {
  i: string
  k: InstitutionKind
  r: InstitutionLinkRole
  g?: InstitutionGrade
}

/** No máximo 10 vínculos no token (e no cabeçalho); o resto fica de fora. */
export const MAX_INSTITUTION_LINK_CLAIMS = 10

/**
 * Cabeçalho de identidade com os vínculos da sessão (borda → serviço). A borda o REMOVE do que
 * o navegador mandar e o preenche a partir da claim `inst`, no formato de
 * `formatInstitutionLinksHeader`.
 */
export const INSTITUTION_LINKS_HEADER = 'x-auth-institutions'

const LINK_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function toLinkClaim(i: unknown, k: unknown, r: unknown, g: unknown): InstitutionLinkClaim | null {
  if (typeof i !== 'string' || !LINK_ID_PATTERN.test(i)) return null
  if (!isInstitutionKind(k) || !isInstitutionLinkRole(r)) return null
  if (g === undefined) return { i: i.toLowerCase(), k, r }
  // O ano escolar só existe no vínculo de aluno.
  if (r !== 'aluno' || !isInstitutionGrade(g)) return null
  return { i: i.toLowerCase(), k, r, g }
}

function collectLinkClaims(candidates: Iterable<InstitutionLinkClaim | null>) {
  const out: InstitutionLinkClaim[] = []
  const seen = new Set<string>()
  for (const claim of candidates) {
    if (!claim) continue
    const key = `${claim.i}:${claim.r}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(claim)
    if (out.length === MAX_INSTITUTION_LINK_CLAIMS) break
  }
  return out
}

/**
 * Lê a claim `inst` do token: recusa o que não for uma lista, descarta a entrada fora do formato
 * (id que não é uuid, tipo ou papel fora do vocabulário, ano escolar fora do aluno), junta a
 * repetida (mesma instituição e papel) e corta em 10. Nunca lança.
 */
export function parseInstitutionLinkClaims(value: unknown): InstitutionLinkClaim[] {
  if (!Array.isArray(value)) return []
  return collectLinkClaims(
    value.map((entry) => {
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return null
      const c = entry as Record<string, unknown>
      return toLinkClaim(c.i, c.k, c.r, c.g)
    }),
  )
}

/** O cabeçalho: `id:tipo:papel[:ano]`, separados por vírgula (`''` sem vínculo). */
export function formatInstitutionLinksHeader(claims: readonly InstitutionLinkClaim[]): string {
  return parseInstitutionLinkClaims(claims)
    .map((c) => (c.g ? `${c.i}:${c.k}:${c.r}:${c.g}` : `${c.i}:${c.k}:${c.r}`))
    .join(',')
}

/** Lê o cabeçalho, tolerante: ignora a entrada inválida, junta a repetida e corta em 10. */
export function parseInstitutionLinksHeader(
  value: string | null | undefined,
): InstitutionLinkClaim[] {
  if (!value) return []
  return collectLinkClaims(
    value.split(',').map((entry) => {
      const parts = entry.trim().split(':')
      if (parts.length < 3 || parts.length > 4) return null
      return toLinkClaim(parts[0], parts[1], parts[2], parts[3])
    }),
  )
}

// ── Convites e pessoas da instituição (lote 11) ─────────────────────────────────────────────
// Contrato da API em `docs/familias-e-escolas/contratos/lote-11-api.md`: o serviço
// `institutions` responde nestes formatos e as telas (Admin e comunidade adulta) os leem.

/**
 * A instituição recebe pessoas (convidar, reenviar e aceitar)? Só preparando ou em uso; pausada ou
 * encerrada, não. Quem já está ativo continua (pausar ou encerrar não retira ninguém).
 */
export function institutionReceivesPeople(status: InstitutionStatus): boolean {
  return status === 'preparando' || status === 'em_uso'
}

/** Prazo do convite para trabalhar na instituição, em dias (também no reenvio). */
export const INSTITUTION_INVITATION_TTL_DAYS = 14

/**
 * A situação de cada pessoa convidada, como o Admin a lê:
 * - `pending`: convite enviado, ainda não aceito e no prazo;
 * - `expired`: convite pendente com o prazo vencido;
 * - `active`: aceito, vínculo ativo no auth;
 * - `ended`: aceito e depois retirado da instituição;
 * - `revoked`: convite cancelado antes do aceite.
 */
export const INSTITUTION_PERSON_STATUSES = [
  'pending',
  'expired',
  'active',
  'ended',
  'revoked',
] as const
export type InstitutionPersonStatus = (typeof INSTITUTION_PERSON_STATUSES)[number]

export const INSTITUTION_PERSON_STATUS_LABELS: Readonly<Record<InstitutionPersonStatus, string>> = {
  pending: 'Convite enviado',
  expired: 'Convite vencido',
  active: 'Ativa',
  ended: 'Retirada',
  revoked: 'Convite cancelado',
}

/** Uma pessoa convidada para a equipe da instituição (`GET …/:id/people`). */
export interface InstitutionPersonView {
  invitationId: string
  /** O e-mail convidado (minúsculo). */
  email: string
  role: InstitutionStaffRole
  status: InstitutionPersonStatus
  /** A conta que aceitou. */
  userId: string | null
  /** O nome da conta no aceite (retrato daquele momento). */
  name: string | null
  invitedAt: string
  expiresAt: string
  acceptedAt: string | null
  endedAt: string | null
}

/**
 * A situação do convite para quem abriu o link: `valid` (pendente e no prazo), `expired` (pendente
 * vencido), `used` (aceito), `revoked` (cancelado antes do aceite), `ended` (a pessoa foi retirada
 * da instituição: o convite não vale mais) e `unavailable` (pendente, mas a instituição está
 * pausada ou encerrada). Cada um tem recado próprio na página de aceite.
 */
export const INVITATION_PUBLIC_STATES = [
  'valid',
  'expired',
  'used',
  'revoked',
  'ended',
  'unavailable',
] as const
export type InvitationPublicState = (typeof INVITATION_PUBLIC_STATES)[number]

/** O convite como a página pública o lê: nunca o e-mail inteiro nem ids. */
export interface InvitationPublicView {
  institutionName: string
  institutionKind: InstitutionKind
  role: InstitutionStaffRole
  /** E-mail mascarado: `pa***@exemplo.com.br`. */
  emailHint: string
  state: InvitationPublicState
}

/** O que o aceite devolve. */
export interface InvitationAcceptedView {
  institutionId: string
  institutionName: string
  role: InstitutionStaffRole
}

/**
 * O e-mail do convite como é guardado e comparado: aparado e minúsculo. Devolve `null` quando não
 * parece um e-mail (um `@` com algo antes e um domínio com ponto depois, sem espaço, até 254).
 */
export function normalizeInvitationEmail(raw: string): string | null {
  const email = raw.normalize('NFC').trim().toLowerCase()
  if (email.length > 254) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null
}

/**
 * A dica do e-mail do convite: as duas primeiras letras do nome (uma só quando o nome é curto),
 * três asteriscos e o domínio inteiro (`paula@exemplo.com.br` vira `pa***@exemplo.com.br`).
 */
export function maskInvitationEmail(email: string): string {
  const at = email.lastIndexOf('@')
  if (at < 1) return '***'
  const local = email.slice(0, at)
  const visible = local.length > 2 ? 2 : 1
  return `${local.slice(0, visible)}***${email.slice(at)}`
}
