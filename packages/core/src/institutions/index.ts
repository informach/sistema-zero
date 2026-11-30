/**
 * O vocabulário das instituições (Famílias e Escolas, Fase 2): escolas, clínicas e projetos
 * parceiros. Uma lista só, usada pelo serviço `institutions`, pelo Admin e, a partir do lote 10,
 * pelos vínculos do Auth. Os ids são gravados no banco e viajam no token: id nunca muda nem sai
 * (valor novo é acréscimo, com CHECK novo no banco).
 */

import { COURTESY_GRACE_DAYS, type FamilyPlanProductSku } from '../family-tier'
import { saoPauloDayKey, saoPauloMidnight } from '../time/sao-paulo'
import type { EnrollmentMuralView } from './walls'

export * from './identity-sync'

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
  /**
   * O tipo da instituição (revisão do lote 19): a tela do aceite decide por ele se mostra "Abrir a
   * área da instituição". Opcional: o serviço de antes não manda.
   */
  institutionKind?: InstitutionKind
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

// ── O código da instituição e a inscrição da família (lote 14) ──────────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-14-codigo.md` (seção 9.3): o serviço
// `institutions` responde nestes formatos; o funil, o member-shell e o app Kids os leem.

/**
 * A instituição vende o plano pelo código? Só em uso e com o modo `codigo`. É a parte da
 * instituição do "vendável" (a inscrição esperando o pagamento e o código ativo são do serviço).
 */
export function institutionSellsCodePlan(i: {
  status: InstitutionStatus
  contractModes: readonly InstitutionContractMode[]
}): boolean {
  return i.status === 'em_uso' && i.contractModes.includes('codigo')
}

/**
 * A situação do código para quem o abriu: `disponivel` (a família se inscreve), `preparando`,
 * `pausada` e `encerrada` (pela situação da instituição) e `sem-plano` (em uso, mas sem o modo
 * `codigo`). Código desconhecido ou desativado não tem estado: é "não encontramos" (404).
 */
export const INSTITUTION_CODE_PUBLIC_STATES = [
  'disponivel',
  'preparando',
  'pausada',
  'encerrada',
  'sem-plano',
] as const
export type InstitutionCodePublicState = (typeof INSTITUTION_CODE_PUBLIC_STATES)[number]

/** preparando, pausada e encerrada pela situação; em_uso sem `codigo` = sem-plano; senão disponivel. */
export function institutionCodePublicState(i: {
  status: InstitutionStatus
  contractModes: readonly InstitutionContractMode[]
}): InstitutionCodePublicState {
  if (i.status === 'preparando' || i.status === 'pausada' || i.status === 'encerrada')
    return i.status
  return i.contractModes.includes('codigo') ? 'disponivel' : 'sem-plano'
}

/** Aparado e com os espaços juntados (nomes que entram no meio de uma frase). */
function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

/**
 * O artigo do nome da instituição sai da PRIMEIRA palavra, sem acento e minúscula, numa tabela
 * curta. Fora dela, o nome fica sem artigo ("de Girassol", "em Girassol").
 */
const FEMININE_INSTITUTION_WORDS: ReadonlySet<string> = new Set([
  'clinica',
  'escola',
  'associacao',
  'fundacao',
  'casa',
  'ong',
  'creche',
  'comunidade',
  'rede',
  'oficina',
  'academia',
  'sociedade',
  'cooperativa',
  'organizacao',
  'instituicao',
  'biblioteca',
  'brinquedoteca',
])
const MASCULINE_INSTITUTION_WORDS: ReadonlySet<string> = new Set([
  'colegio',
  'instituto',
  'projeto',
  'centro',
  'espaco',
  'nucleo',
  'grupo',
  'programa',
  'consultorio',
  'atelie',
  'clube',
  'lar',
  'coletivo',
  'laboratorio',
  'polo',
  'estudio',
])

/** As formas do nome da instituição numa frase: sujeito ("A Clínica…"), "de" e "em". */
export type InstitutionPhraseForm = 'sujeito' | 'de' | 'em'

/**
 * O nome da instituição com o artigo certo: feminino "A …", "da …", "na …"; masculino "O …",
 * "do …", "no …"; fora da tabela, o nome, "de …", "em …". O sujeito sai com a inicial maiúscula
 * (começo de frase).
 */
export function institutionPhrase(name: string, form: InstitutionPhraseForm): string {
  const clean = oneLine(name)
  const first =
    clean
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/u)?.[0] ?? ''
  if (FEMININE_INSTITUTION_WORDS.has(first))
    return form === 'sujeito' ? `A ${clean}` : form === 'de' ? `da ${clean}` : `na ${clean}`
  if (MASCULINE_INSTITUTION_WORDS.has(first))
    return form === 'sujeito' ? `O ${clean}` : form === 'de' ? `do ${clean}` : `no ${clean}`
  return form === 'sujeito' ? clean : `${form} ${clean}`
}

/** A frase de cada situação do código que não é `disponivel` (funil e Kids). */
export function institutionCodeStateMessage(
  state: Exclude<InstitutionCodePublicState, 'disponivel'>,
  institutionName: string,
): string {
  const name = oneLine(institutionName)
  switch (state) {
    case 'preparando':
      return `As inscrições pelo código ${institutionPhrase(name, 'de')} ainda não começaram. ${institutionPhrase(name, 'sujeito')} avisa quando começarem.`
    case 'pausada':
      // "Fale com" sem artigo, de propósito.
      return `As inscrições pelo código ${institutionPhrase(name, 'de')} estão pausadas. Fale com ${name} para saber quando voltam.`
    case 'encerrada':
      return 'Este código não vale mais.'
    case 'sem-plano':
      return 'Este código não dá acesso ao plano da família. Fale com quem passou o código para você.'
  }
}

/** O código como a página pública o lê: nunca ids nem pessoas. */
export interface InstitutionCodePublicView {
  kind: 'instituicao' // o Lote 28 acrescenta 'bilhete'
  code: string // normalizado
  institutionName: string
  institutionKind: InstitutionKind
  state: InstitutionCodePublicState
}

/**
 * A situação da inscrição da família:
 * - `aguardando_pagamento`: a família autorizou e ainda não tem plano (não vence sozinha e nunca
 *   aparece para a instituição);
 * - `aguardando_crianca`: o plano foi confirmado, mas o perfil da criança não pôde ser criado; a
 *   família escolhe uma criança da conta;
 * - `confirmada`: perfil, vínculo e plano gravados;
 * - `cancelada` (a pendente que a família cancelou) e `encerrada` (o acompanhamento encerrado):
 *   finais.
 * Os ids viram CHECK no banco do serviço: valor novo exige migration lá.
 */
export const INSTITUTION_ENROLLMENT_STATUSES = [
  'aguardando_pagamento',
  'aguardando_crianca',
  'confirmada',
  'cancelada',
  'encerrada',
] as const
export type InstitutionEnrollmentStatus = (typeof INSTITUTION_ENROLLMENT_STATUSES)[number]

/** As abertas: uma só por criança em cada instituição (o único parcial do banco). */
export const INSTITUTION_ENROLLMENT_OPEN_STATUSES = [
  'aguardando_pagamento',
  'aguardando_crianca',
  'confirmada',
] as const
export type InstitutionEnrollmentOpenStatus = (typeof INSTITUTION_ENROLLMENT_OPEN_STATUSES)[number]

/** Quem encerrou ou cancelou (no lote 14, só a família). */
export const INSTITUTION_ENROLLMENT_ENDED_BY = ['familia', 'instituicao', 'equipe'] as const
export type InstitutionEnrollmentEndedBy = (typeof INSTITUTION_ENROLLMENT_ENDED_BY)[number]

/**
 * De onde veio o plano da inscrição confirmada (a instituição não lê). Lote 16: `cortesia` (o
 * aceite do plano de cortesia, gravado pelo próprio serviço). Viram CHECK no banco do serviço.
 */
export const ENROLLMENT_PLAN_SOURCES = ['pagamento', 'plano-existente', 'cortesia'] as const
export type EnrollmentPlanSource = (typeof ENROLLMENT_PLAN_SOURCES)[number]

/** O que o funil pode mandar na confirmação (a cortesia nunca vem dele). */
export const FUNNEL_ENROLLMENT_PLAN_SOURCES = ['pagamento', 'plano-existente'] as const
export type FunnelEnrollmentPlanSource = (typeof FUNNEL_ENROLLMENT_PLAN_SOURCES)[number]

/** O resultado da confirmação (idempotente): `ignorada` = cancelada, encerrada ou de outra conta. */
export const ENROLLMENT_CONFIRM_OUTCOMES = [
  'confirmada',
  'aguardando_crianca',
  'ja_confirmada',
  'ignorada',
] as const
export type EnrollmentConfirmOutcome = (typeof ENROLLMENT_CONFIRM_OUTCOMES)[number]

export function isInstitutionEnrollmentStatus(
  value: unknown,
): value is InstitutionEnrollmentStatus {
  return (
    typeof value === 'string' &&
    (INSTITUTION_ENROLLMENT_STATUSES as readonly string[]).includes(value)
  )
}

export function isEnrollmentPlanSource(value: unknown): value is EnrollmentPlanSource {
  return typeof value === 'string' && (ENROLLMENT_PLAN_SOURCES as readonly string[]).includes(value)
}

/** A origem do plano que o funil pode mandar na confirmação (lote 16: nunca a `cortesia`). */
export function isFunnelEnrollmentPlanSource(value: unknown): value is FunnelEnrollmentPlanSource {
  return (
    typeof value === 'string' &&
    (FUNNEL_ENROLLMENT_PLAN_SOURCES as readonly string[]).includes(value)
  )
}

/**
 * A versão do texto da autorização. Mudou o texto de `enrollmentAuthorization`? Suba a versão: a
 * inscrição grava a versão e o texto que a pessoa leu, e o serviço recusa a versão antiga
 * (`AUTHORIZATION_CHANGED`).
 */
export const ENROLLMENT_AUTHORIZATION_VERSION = 'inscricao-2026-12-v1'

/**
 * A caixa ("Sou responsável por <nome>.") e o texto da autorização (seção 7.5 do contrato),
 * montados no SERVIDOR com os nomes que ele conhece. O sistema não sabe o gênero da criança nem do
 * profissional: nenhuma frase usa artigo ou pronome para eles (repete o nome, "de <nome>").
 * - clínica e parceira com profissional: autoriza o profissional;
 * - clínica e parceira sem profissional ("Ainda não sei"): autoriza a equipe;
 * - escola (contraturno): o que a escola vê.
 */
export function enrollmentAuthorization(input: {
  institutionKind: InstitutionKind
  institutionName: string
  childName: string
  professionalName: string | null
}): { responsibility: string; text: string } {
  const child = oneLine(input.childName)
  const institution = oneLine(input.institutionName)
  const responsibility = `Sou responsável por ${child}.`
  const closing = 'Posso encerrar quando quiser, na área dos pais.'
  if (input.institutionKind === 'escola')
    return {
      responsibility,
      text: `${institutionPhrase(institution, 'sujeito')} vê o posto de ${child} e o que ${child} fizer nas aulas do contraturno, mesmo quando fizer em casa. O resto do que ${child} criar continua sendo só da família. ${closing}`,
    }
  const sees = `a ver o posto de ${child}, o plano combinado com a nossa família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas.`
  const limits = `não vê pagamentos, tempo de uso nem os recados de ${child} com a escola, e não conversa com ${child} pela plataforma.`
  const from = institutionPhrase(institution, 'de')
  const professional = input.professionalName === null ? '' : oneLine(input.professionalName)
  const text = professional
    ? `Autorizo ${professional}, ${from}, ${sees} ${professional} ${limits} ${closing}`
    : `Autorizo a equipe ${from} ${sees} A equipe ${limits} ${closing}`
  return { responsibility, text }
}

/**
 * O nome curto de uma pessoa da equipe (o que a família vê): o primeiro nome e a inicial do
 * último (`Camila Souza Lima` → `Camila L.`). Uma palavra só fica inteira; vazio ou `null` →
 * `null`.
 */
export function shortPersonName(name: string | null): string | null {
  if (name === null) return null
  const words = oneLine(name).split(' ').filter(Boolean)
  const first = words[0]
  if (first === undefined) return null
  const last = words.length > 1 ? words[words.length - 1] : undefined
  const initial = last?.match(/[\p{L}\p{N}]/u)?.[0]
  return initial ? `${first} ${initial.toLocaleUpperCase('pt-BR')}.` : first
}

/**
 * O nome da criança nova na inscrição: de 3 a 60 caracteres, a MESMA régua do cadastro de perfil de
 * sempre (`PROFILE_NAME` do auth). O serviço cria o perfil com este nome depois do pagamento.
 */
export const CHILD_NAME_MIN = 3
export const CHILD_NAME_MAX = 60

/** A recusa do nome da criança (o serviço devolve com `ENROLLMENT_INVALID`). */
export const CHILD_NAME_ISSUE = `Escreva como a criança é chamada, com ${CHILD_NAME_MIN} a ${CHILD_NAME_MAX} caracteres.`

/**
 * O nome da criança nova: NFC, aparado, espaços juntados, de 3 a 60 caracteres (contados como o
 * `PROFILE_NAME` do auth conta, por unidade de texto). Caractere de controle → `null`.
 */
export function normalizeChildName(raw: string): string | null {
  const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (/\p{Cc}/u.test(name)) return null
  return name.length >= CHILD_NAME_MIN && name.length <= CHILD_NAME_MAX ? name : null
}

/** AAAA-MM-DD: data real, não futura e menos de 18 anos pelo dia civil de São Paulo (a régua do auth). `null` = ok. */
export function childBirthDateIssue(value: string, now: Date): string | null {
  if (value.trim() === '') return 'Informe a data de nascimento da criança.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Confira a data de nascimento.'
  const parsed = new Date(`${value}T00:00:00Z`)
  // 2021-02-29 vira 2021-03-01 e não bate de volta com o texto.
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value)
    return 'Confira a data de nascimento.'
  const today = saoPauloDayKey(now)
  if (value > today) return 'A data de nascimento não pode ser depois de hoje.'
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  const day = Number(today.slice(8, 10))
  const birthMonth = parsed.getUTCMonth() + 1
  const birthDay = parsed.getUTCDate()
  const hadBirthday = month > birthMonth || (month === birthMonth && day >= birthDay)
  const age = year - parsed.getUTCFullYear() - (hadBirthday ? 0 : 1)
  // Sem piso, como no auth: o perfil de um filho mais novo também pode ser preparado.
  if (age >= 18) return 'A inscrição é para crianças e adolescentes com menos de 18 anos.'
  return null
}

/** A inscrição como a família a lê (nada do plano: de onde veio o plano a instituição não vê). */
export interface InstitutionEnrollmentView {
  id: string
  code: string
  institutionName: string
  institutionKind: InstitutionKind
  status: InstitutionEnrollmentStatus
  /** aguardando_pagamento + instituição vendendo o plano pelo código + código ativo. */
  payable: boolean
  /**
   * A instituição vende o plano pelo código agora (`institutionSellsCodePlan`: em uso e com
   * `codigo`)? Lote 15: a Conta e a janela de encerrar a última inscrição elegível leem daqui.
   */
  institutionSellsCodePlan: boolean
  child: { profileId: string | null; name: string }
  grade: InstitutionGrade | null
  professionalName: string | null
  authorization: { version: string; text: string; at: string }
  confirmedAt: string | null
  endedAt: string | null
  createdAt: string
  /**
   * Lote 17: o mural da clínica e a autorização da família (inscrição `confirmada` de clínica;
   * `null` nas outras). Ausente = serviço antigo.
   */
  mural?: EnrollmentMuralView | null
  /**
   * Lote 19: quem encerrou ou cancelou (`instituicao` = "Tirar do espaço"); `null` enquanto aberta.
   * Ausente = serviço antigo.
   */
  endedBy?: InstitutionEnrollmentEndedBy | null
}

/** O que a página da inscrição precisa (`GET /institutions/enrollments/options?code=`). */
export interface InstitutionEnrollmentOptionsView {
  code: InstitutionCodePublicView
  professionals: { ref: string; shortName: string }[] // vazio fora de clínica e parceira ou fora de `disponivel`
  asksGrade: boolean // escola
  authorizationVersion: string
  enrollments: InstitutionEnrollmentView[] // desta conta nesta instituição, abertas
  /**
   * Lote 16: a indicação `indicada` desta instituição para o e-mail da conta (o passo "Plano de
   * cortesia" no lugar do pagamento). Ausente ou `null` = nenhuma.
   */
  courtesy?: CourtesyOfferView | null
}

/** O corpo de `POST /institutions/enrollments`. */
export interface CreateInstitutionEnrollmentInput {
  code: string
  child: { profileId: string } | { name: string; birthDate: string }
  grade?: InstitutionGrade
  professionalRef?: string | null
  authorizationVersion: string
  responsible: true
}

/** Por que a inscrição não é pagável (`null` = é). */
export type InstitutionEnrollmentCheckReason =
  | null
  | 'nao-aguarda-pagamento'
  | 'instituicao-indisponivel'
  | 'codigo-desativado'
  | 'sem-plano-pelo-codigo'

/** A conferência do funil antes de cobrar (`POST /institutions/internal/enrollments/check`). */
export interface InstitutionEnrollmentCheckView {
  enrollment: {
    id: string
    status: InstitutionEnrollmentStatus
    institutionKind: InstitutionKind
  }
  payable: boolean
  reason: InstitutionEnrollmentCheckReason
}

/** O corpo de `POST /institutions/internal/enrollments/confirm` (o funil, depois do plano). */
export interface ConfirmInstitutionEnrollmentInput {
  enrollmentId: string
  accountId: string
  planSource: FunnelEnrollmentPlanSource // lote 16: a cortesia nunca vem do funil
  planSku: FamilyPlanProductSku // texto: 'plano-familia-codigo' | 'comunidade-dos-criadores'
  offerSlug: string | null // pagamento
  leadId: string | null // pagamento
}

export interface InstitutionEnrollmentConfirmView {
  outcome: EnrollmentConfirmOutcome
  enrollment: InstitutionEnrollmentView | null
}

// ── O preço do código na tela Planos (lote 15) ──────────────────────────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-15-planos.md` (seções 7 e 8.5).

/**
 * As inscrições que dão o preço do código à conta (regra adotada 30): `confirmada` ou
 * `aguardando_crianca`, numa instituição que vende o plano pelo código
 * (`institutionSellsCodePlan`). O código desativado depois não tira o preço de quem já entrou.
 */
export const CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES = ['confirmada', 'aguardando_crianca'] as const
export type CodePlanEligibleEnrollmentStatus =
  (typeof CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES)[number]

/**
 * A elegibilidade da conta ao preço do código (`POST
 * /institutions/internal/families/code-plan-eligibility`, só o funil, sempre com a conta pedida).
 * `eligible` = ao menos uma inscrição elegível.
 */
export interface CodePlanEligibilityView {
  eligible: boolean
  /** As instituições das inscrições elegíveis, em ordem de confirmação (a mais antiga primeiro). */
  institutions: { id: string; name: string; kind: InstitutionKind }[]
  enrollments: {
    id: string
    institutionId: string
    status: CodePlanEligibleEnrollmentStatus
    profileId: string | null
  }[]
}

// ── O plano de cortesia e a contagem das famílias pagantes (lote 16) ────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seções 2, 3, 10 e 12.3): o
// serviço `institutions` conta, indica, libera e renova com estas réguas; o Admin (e, no lote 19, a
// E6) escreve as frases daqui. "Dia" e "mês" são de São Paulo.

/** Um plano de cortesia a cada 20 famílias pagantes pelo código (regra adotada 49). */
export const COURTESY_PAYERS_PER_SLOT = 20
/** O teto de vagas por instituição (o CHECK de `courtesies.slot`, de 1 a 50). */
export const COURTESY_MAX_SLOTS = 50
/** A renovação acontece nos últimos 5 dias do mês liberado (ou depois, com o ciclo atrasado). */
export const COURTESY_RENEWAL_WINDOW_DAYS = 5
/**
 * Os dias de folga depois do fim do mês liberado, para a rotina renovar sem corte (regra 47). Nasce
 * no `family-tier` (a régua da tela Planos, no `family-plan`, também lê) e é reexportada aqui.
 */
export { COURTESY_GRACE_DAYS }
/** A indicação sem aceite vence em 30 dias (regra adotada 46). */
export const COURTESY_INVITE_TTL_DAYS = 30

/**
 * A situação de cada cortesia (`courtesies.status`, CHECK no banco do serviço):
 * - `indicada`: a instituição (ou a equipe a pedido dela) indicou a família pelo e-mail;
 * - `ativa`: aceita, com o mês liberado e a validade;
 * - `encerrada` (a `ativa` que não renovou) e `cancelada` (a `indicada` que não seguiu): finais.
 * Valor novo exige migration lá.
 */
export const COURTESY_STATUSES = ['indicada', 'ativa', 'encerrada', 'cancelada'] as const
export type CourtesyStatus = (typeof COURTESY_STATUSES)[number]

/** As abertas ocupam uma vaga (os únicos parciais do banco). */
export const COURTESY_OPEN_STATUSES = ['indicada', 'ativa'] as const
export type CourtesyOpenStatus = (typeof COURTESY_OPEN_STATUSES)[number]

/**
 * Por que a cortesia terminou (`courtesies.ended_reason`, CHECK no banco do serviço):
 * - a `ativa` encerrada: `parada` (a renovação foi parada), `instituicao` (encerrada ou sem o modo
 *   `codigo`), `inscricao` (a inscrição da cortesia foi encerrada) e `contagem` (abaixo de 20·k);
 * - a `indicada` cancelada: `prazo` (30 dias sem aceite), `cancelada` (a instituição ou a equipe) e
 *   `inscricao` (a inscrição presa no aceite foi cancelada no meio).
 */
export const COURTESY_END_REASONS = [
  'contagem',
  'parada',
  'inscricao',
  'instituicao',
  'prazo',
  'cancelada',
] as const
export type CourtesyEndReason = (typeof COURTESY_END_REASONS)[number]

/** Os motivos de fim da `ativa` (o `avisar-fim` e o `encerrar` da régua da renovação). */
export type CourtesyActiveEndReason = Exclude<CourtesyEndReason, 'prazo' | 'cancelada'>

/** Quem indicou: a instituição, pelo espaço dela, ou a equipe do Sistema Zero, com motivo. */
export const COURTESY_INDICATED_VIA = ['instituicao', 'equipe'] as const
export type CourtesyIndicatedVia = (typeof COURTESY_INDICATED_VIA)[number]

/** Cada mês liberado no members (`courtesy_grants.status`, CHECK no banco do serviço). */
export const COURTESY_GRANT_STATUSES = ['pendente', 'liberada', 'recusada'] as const
export type CourtesyGrantStatus = (typeof COURTESY_GRANT_STATUSES)[number]

/** Quem vê a contagem e indica pelo vínculo: a gestão (escola) e a coordenação (regra adotada 55). */
export const COURTESY_STAFF_ROLES = [
  'gestao',
  'coordenacao',
] as const satisfies readonly InstitutionStaffRole[]
export type CourtesyStaffRole = (typeof COURTESY_STAFF_ROLES)[number]

export function isCourtesyStaffRole(value: unknown): value is CourtesyStaffRole {
  return typeof value === 'string' && (COURTESY_STAFF_ROLES as readonly string[]).includes(value)
}

/** Número de famílias como contagem: inteiro e não negativo (o que não é número vira 0). */
function familyCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

/** As vagas da instituição: `min(floor(pagantes / 20), 50)`. */
export function courtesySlots(payingFamilies: number): number {
  return Math.min(
    Math.floor(familyCount(payingFamilies) / COURTESY_PAYERS_PER_SLOT),
    COURTESY_MAX_SLOTS,
  )
}

/** Quantas famílias pagantes faltam para a próxima vaga; `null` no teto de 50. */
export function courtesyMissingForNext(payingFamilies: number): number | null {
  const families = familyCount(payingFamilies)
  const slots = courtesySlots(families)
  if (slots >= COURTESY_MAX_SLOTS) return null
  return (slots + 1) * COURTESY_PAYERS_PER_SLOT - families
}

const COURTESY_MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Ano e mês (1 a 12) de um `AAAA-MM`; fora do formato LANÇA `RangeError`. */
function courtesyMonthParts(month: string): { year: number; month: number } {
  const match = COURTESY_MONTH_PATTERN.exec(month)
  if (match === null) throw new RangeError(`Mês inválido: ${month}`)
  return { year: Number(match[1]), month: Number(match[2]) }
}

/** O dia civil `AAAA-MM-DD` (mês de 0 a 11, dia que transborda vira o mês vizinho). */
function utcDayKey(year: number, monthIndex: number, day: number): string {
  return new Date(Date.UTC(year, monthIndex, day, 12)).toISOString().slice(0, 10)
}

/** O mês de São Paulo do instante (`AAAA-MM`): o mês que o aceite e a renovação atrasada liberam. */
export function courtesyMonthOf(now: Date): string {
  return saoPauloDayKey(now).slice(0, 7)
}

/** O mês seguinte (`2026-12` → `2027-01`). */
export function nextCourtesyMonth(month: string): string {
  const { year, month: m } = courtesyMonthParts(month)
  return utcDayKey(year, m, 1).slice(0, 7)
}

/** O último dia do mês liberado (`AAAA-MM-DD`): o que a tela e os e-mails mostram. */
export function courtesyLastDay(month: string): string {
  const { year, month: m } = courtesyMonthParts(month)
  return utcDayKey(year, m, 0)
}

/**
 * A validade do mês liberado: 00:00 de São Paulo do dia 1º do mês seguinte, mais
 * `COURTESY_GRACE_DAYS` dias de folga (o `expiresAt` mandado ao `grant-manual`).
 */
export function courtesyAccessUntil(month: string): Date {
  const { year, month: m } = courtesyMonthParts(month)
  return saoPauloMidnight(utcDayKey(year, m, 1 + COURTESY_GRACE_DAYS))
}

/** A janela da renovação está aberta? Nos últimos 5 dias do mês liberado, ou depois. */
export function courtesyRenewalWindowOpen(month: string, now: Date): boolean {
  const { year, month: m } = courtesyMonthParts(month)
  const opensOn = utcDayKey(year, m, 1 - COURTESY_RENEWAL_WINDOW_DAYS)
  return saoPauloDayKey(now) >= opensOn
}

/** Uma inscrição elegível de uma conta, como a contagem a lê (o papel da equipe, todas as instituições). */
export interface CodePlanPayerCandidate {
  accountId: string
  institutionId: string
  enrollmentId: string
  confirmedAt: string
  paidHere: boolean // enrollment_plans.plan_source = 'pagamento'
}

/** O instante da confirmação em ms; sem data legível, vai para o fim da fila. */
function confirmedAtMs(candidate: CodePlanPayerCandidate): number {
  const at = Date.parse(candidate.confirmedAt)
  return Number.isFinite(at) ? at : Number.POSITIVE_INFINITY
}

/** `a` vence `b` na atribuição: onde pagou, depois a confirmada há mais tempo, depois o id. */
function attributionPrecedes(a: CodePlanPayerCandidate, b: CodePlanPayerCandidate): boolean {
  if (a.paidHere !== b.paidHere) return a.paidHere
  const atA = confirmedAtMs(a)
  const atB = confirmedAtMs(b)
  if (atA !== atB) return atA < atB
  return a.enrollmentId < b.enrollmentId
}

/**
 * Cada conta pagante conta para UMA instituição (2.3). Devolve instituição → número.
 *
 * `candidates` = as inscrições ELEGÍVEIS (`confirmada` ou `aguardando_crianca`) de todas as
 * instituições; `payers` = as contas que o members disse que pagam o plano pelo código. A conta
 * conta para a inscrição mais antiga (`confirmedAt`, depois o id) onde pagou pelo código
 * (`paidHere`); sem ela, para a inscrição elegível mais antiga. Dois filhos da mesma conta contam
 * uma vez; a conta que paga sem inscrição elegível não conta em lugar nenhum. Só aparecem as
 * instituições com ao menos uma família (quem grava põe zero nas outras).
 */
export function attributeCodePlanPayers(
  candidates: readonly CodePlanPayerCandidate[],
  payers: ReadonlySet<string>,
): Map<string, number> {
  const chosen = new Map<string, CodePlanPayerCandidate>()
  for (const candidate of candidates) {
    if (!payers.has(candidate.accountId)) continue
    const current = chosen.get(candidate.accountId)
    if (current === undefined || attributionPrecedes(candidate, current))
      chosen.set(candidate.accountId, candidate)
  }
  const counts = new Map<string, number>()
  for (const { institutionId } of chosen.values())
    counts.set(institutionId, (counts.get(institutionId) ?? 0) + 1)
  return counts
}

/** A instituição continua renovando? Em uso ou pausada, com o modo `codigo` (regra adotada 51). */
function courtesyInstitutionRenews(i: {
  status: InstitutionStatus
  contractModes: readonly InstitutionContractMode[]
}): boolean {
  return (i.status === 'em_uso' || i.status === 'pausada') && i.contractModes.includes('codigo')
}

/**
 * Por que a `ativa` não renovaria HOJE, na ordem `parada`, `instituicao`, `inscricao`, `contagem`;
 * `null` = renova. É o `renews` das views e o motivo da régua da renovação.
 */
export function courtesyNoRenewalReason(input: {
  renewalStopped: boolean
  rank: number // posição entre as ativas da instituição, pela vaga (1 = a primeira)
  payingFamilies: number
  institution: { status: InstitutionStatus; contractModes: readonly InstitutionContractMode[] }
  enrollmentStatus: InstitutionEnrollmentStatus
}): CourtesyActiveEndReason | null {
  if (input.renewalStopped) return 'parada'
  if (!courtesyInstitutionRenews(input.institution)) return 'instituicao'
  if (
    !(CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES as readonly string[]).includes(input.enrollmentStatus)
  )
    return 'inscricao'
  if (!(input.rank >= 1 && input.rank <= courtesySlots(input.payingFamilies))) return 'contagem'
  return null
}

/** O que o ciclo diário faz com uma `ativa` (3.7). */
export type CourtesyRenewalDecision =
  | { action: 'renovar'; month: string }
  | { action: 'manter' }
  | { action: 'avisar-fim'; reason: Exclude<CourtesyEndReason, 'prazo' | 'cancelada'> }
  | { action: 'encerrar'; reason: Exclude<CourtesyEndReason, 'prazo' | 'cancelada'> }

/**
 * A régua da renovação de uma `ativa` (3.7, regras adotadas 49 a 51), com a contagem de HOJE:
 * 1. a validade (`accessUntil`) passou: com motivo (`courtesyNoRenewalReason`), `encerrar`; sem
 *    motivo, `renovar` o mês corrente (o ciclo ficou parado: os meses perdidos são pulados);
 * 2. fora da janela (antes dos últimos 5 dias do mês liberado): `manter`;
 * 3. na janela, sem motivo: `renovar` o mês seguinte (nos dias de folga, o mês corrente, que é o
 *    mesmo);
 * 4. na janela, com motivo: `avisar-fim` do último dia do mês liberado em diante (quem chama manda
 *    o e-mail uma vez, pelo `ending_notified_at`); antes dele, `manter`.
 * Nada é cortado no meio do mês: `encerrar` só depois da validade, e nada é revogado.
 * Mês, validade ou posição inválidos LANÇAM `RangeError` (o ciclo registra e segue).
 */
export function courtesyRenewalDecision(input: {
  now: Date
  grantedMonth: string
  accessUntil: string
  renewalStopped: boolean
  rank: number // posição entre as ativas da instituição, pela vaga (1 = a primeira)
  payingFamilies: number
  institution: { status: InstitutionStatus; contractModes: readonly InstitutionContractMode[] }
  enrollmentStatus: InstitutionEnrollmentStatus
}): CourtesyRenewalDecision {
  const nowMs = input.now.getTime()
  const untilMs = Date.parse(input.accessUntil)
  if (!Number.isFinite(nowMs) || !Number.isFinite(untilMs))
    throw new RangeError('Data inválida na renovação da cortesia.')
  if (!Number.isSafeInteger(input.rank) || input.rank < 1)
    throw new RangeError('Posição inválida na renovação da cortesia.')
  const next = nextCourtesyMonth(input.grantedMonth)
  const current = courtesyMonthOf(input.now)
  const renewMonth = current > next ? current : next
  const reason = courtesyNoRenewalReason(input)

  if (nowMs >= untilMs)
    return reason === null
      ? { action: 'renovar', month: renewMonth }
      : { action: 'encerrar', reason }
  if (!courtesyRenewalWindowOpen(input.grantedMonth, input.now)) return { action: 'manter' }
  if (reason === null) return { action: 'renovar', month: renewMonth }
  return saoPauloDayKey(input.now) >= courtesyLastDay(input.grantedMonth)
    ? { action: 'avisar-fim', reason }
    : { action: 'manter' }
}

/** Uma cortesia como a instituição e a equipe a leem. */
export interface InstitutionCourtesyItemView {
  id: string
  status: CourtesyStatus
  childName: string // ativa: nome curto da criança inscrita; senão, o que foi indicado
  email: string
  indicatedVia: CourtesyIndicatedVia
  indicatedAt: string
  acceptedAt: string | null
  lastDay: string | null // AAAA-MM-DD do mês liberado
  renews: boolean
  renewalStopped: boolean
  endedAt: string | null
  endedReason: CourtesyEndReason | null
  /**
   * Acréscimo ao contrato: a posição entre as ativas da instituição, pela vaga (1 = a primeira),
   * a mesma da régua da renovação. `null` fora da `ativa` (o banco não guarda a posição de quem
   * terminou). A frase "enquanto houver <20·k>" sai daqui.
   */
  rank: number | null
}

/** O plano de cortesia da instituição (`GET /institutions/space/:id/courtesy`): nunca quem paga. */
export interface InstitutionCourtesyView {
  institution: { id: string; name: string; kind: InstitutionKind }
  payingFamilies: number
  countedOn: string | null
  slots: number
  open: number
  canIndicate: boolean
  indicateBlocked: null | 'sem-vaga' | 'instituicao-indisponivel' | 'sem-codigo'
  courtesies: InstitutionCourtesyItemView[] // abertas + as 10 últimas fechadas
}

/** O bloco do Admin: a mesma vista, com quem indicou e os meses liberados de cada cortesia. */
export interface InstitutionCourtesyAdminView extends Omit<InstitutionCourtesyView, 'courtesies'> {
  courtesies: (InstitutionCourtesyItemView & {
    indicatedByName: string | null
    grants: {
      month: string
      status: CourtesyGrantStatus
      grantedAt: string | null
      attempts: number
    }[]
  })[]
}

/** O corpo da indicação pelo espaço da instituição. */
export interface IndicateCourtesyInput {
  email: string
  childName: string
}

/** O corpo da indicação pela equipe (com o motivo, de 10 a 500 caracteres). */
export interface StaffIndicateCourtesyInput extends IndicateCourtesyInput {
  reason: string
}

export interface IndicateCourtesyResult {
  courtesy: InstitutionCourtesyItemView
  emailSent: boolean
}

/** A indicação que a família vê nas opções da inscrição (`InstitutionEnrollmentOptionsView.courtesy`). */
export interface CourtesyOfferView {
  id: string
  childName: string
}

// ── As frases da cortesia (seção 10) ────────────────────────────────────────────────────────
// Nenhuma frase usa artigo ou pronome para a criança; a instituição vai por `institutionPhrase`.

const COURTESY_MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/**
 * O dia por extenso, sem o ano (`2026-12-03` → `3 de dezembro`, `1º de dezembro`). Recebe o dia
 * civil `AAAA-MM-DD` ou um instante ISO (lido no dia de São Paulo, nunca no fuso do aparelho).
 * `null` quando não é data. Serve também ao `data` do e-mail de fim.
 */
export function courtesyDayLabel(value: string | null): string | null {
  if (value === null) return null
  let day = value
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // 2026-02-31 não é dia (vira 3 de março e não bate de volta).
    const noon = new Date(`${value}T12:00:00.000Z`)
    if (!Number.isFinite(noon.getTime()) || noon.toISOString().slice(0, 10) !== value) return null
  } else {
    const at = Date.parse(value)
    if (!Number.isFinite(at)) return null
    day = saoPauloDayKey(new Date(at))
  }
  const monthName = COURTESY_MONTH_NAMES[Number(day.slice(5, 7)) - 1]
  const dayOfMonth = Number(day.slice(8, 10))
  if (monthName === undefined) return null
  return `${dayOfMonth === 1 ? '1º' : dayOfMonth} de ${monthName}`
}

function payingFamiliesLabel(n: number): string {
  return n === 1 ? '1 família pagante' : `${n} famílias pagantes`
}

function missingLabel(n: number): string {
  return n === 1 ? 'Falta 1' : `Faltam ${n}`
}

/** O rodapé da contagem (10.1). */
export const COURTESY_COUNT_FOOTNOTE =
  'A instituição vê só quantas famílias pagam pelo código, nunca quem paga.'

/**
 * A frase da contagem (10.1), com o dia: abaixo de 20, "7 famílias pagantes. Faltam 13 para o
 * primeiro plano de cortesia."; com vagas, "40 famílias pagantes pelo código. A Clínica Girassol
 * tem 2 planos de cortesia. Faltam 20 para o próximo." (sem o "Faltam" no teto). Depois, "Contagem
 * de 3 de dezembro.". Sem contagem ainda: só "A primeira contagem sai amanhã de manhã.". O rodapé
 * é `COURTESY_COUNT_FOOTNOTE`.
 */
export function courtesyCountSentence(input: {
  payingFamilies: number
  countedOn: string | null
  institutionName: string
}): string {
  const countedOn = courtesyDayLabel(input.countedOn)
  if (countedOn === null) return 'A primeira contagem sai amanhã de manhã.'
  const families = familyCount(input.payingFamilies)
  const slots = courtesySlots(families)
  const parts: string[] = []
  if (slots === 0) {
    parts.push(
      `${payingFamiliesLabel(families)}.`,
      `${missingLabel(COURTESY_PAYERS_PER_SLOT - families)} para o primeiro plano de cortesia.`,
    )
  } else {
    parts.push(
      `${payingFamiliesLabel(families)} pelo código.`,
      `${institutionPhrase(input.institutionName, 'sujeito')} tem ${slots} ${slots === 1 ? 'plano' : 'planos'} de cortesia.`,
    )
    const missing = courtesyMissingForNext(families)
    if (missing !== null) parts.push(`${missingLabel(missing)} para o próximo.`)
  }
  parts.push(`Contagem de ${countedOn}.`)
  return parts.join(' ')
}

const COURTESY_ACTIVE_END_TEXT: Readonly<
  Record<Exclude<CourtesyActiveEndReason, 'contagem'>, string>
> = {
  parada: 'a renovação foi parada',
  inscricao: 'a inscrição foi encerrada',
  instituicao: 'a instituição deixou de oferecer o plano pelo código',
}

/**
 * A situação de uma cortesia (10.2). `payersPerRank` = as famílias pagantes que cada posição exige
 * (`COURTESY_PAYERS_PER_SLOT`): a k-ésima ativa renova enquanto houver `payersPerRank · k`.
 * - indicada: "Ana · esperando a família (ana@x.com), indicada em 3 de dezembro.";
 * - ativa: "Ana S. · em uso desde 3 de dezembro, vale até 31 de dezembro." e "Renova no fim do mês
 *   enquanto houver 40 famílias pagantes." ou "Não será renovado: termina em 31 de dezembro.";
 * - encerrada: "Ana · encerrado em 2 de janeiro: a renovação foi parada." (cada motivo);
 * - cancelada: "Ana · indicação cancelada em 2 de janeiro." (": a família não aceitou em 30 dias."
 *   no prazo).
 */
export function courtesyItemSentence(
  item: InstitutionCourtesyItemView,
  payersPerRank: number,
): string {
  const name = oneLine(item.childName)
  const threshold =
    item.rank !== null &&
    Number.isSafeInteger(item.rank) &&
    item.rank >= 1 &&
    Number.isSafeInteger(payersPerRank) &&
    payersPerRank >= 1
      ? payersPerRank * item.rank
      : null
  switch (item.status) {
    case 'indicada': {
      const on = courtesyDayLabel(item.indicatedAt)
      return `${name} · esperando a família (${item.email})${on === null ? '' : `, indicada em ${on}`}.`
    }
    case 'ativa': {
      const since = courtesyDayLabel(item.acceptedAt)
      const last = courtesyDayLabel(item.lastDay)
      const head = `${name} · em uso${since === null ? '' : ` desde ${since}`}${last === null ? '' : `, vale até ${last}`}.`
      if (item.renews)
        return threshold === null
          ? `${head} Renova no fim do mês.`
          : `${head} Renova no fim do mês enquanto houver ${payingFamiliesLabel(threshold)}.`
      return last === null
        ? `${head} Não será renovado.`
        : `${head} Não será renovado: termina em ${last}.`
    }
    case 'encerrada': {
      const on = courtesyDayLabel(item.endedAt)
      const base = `${name} · encerrado${on === null ? '' : ` em ${on}`}`
      const reason = item.endedReason
      if (reason === 'contagem')
        return threshold === null
          ? `${base}: a contagem ficou abaixo do necessário para renovar.`
          : `${base}: a contagem ficou abaixo de ${threshold}.`
      if (reason === 'parada' || reason === 'inscricao' || reason === 'instituicao')
        return `${base}: ${COURTESY_ACTIVE_END_TEXT[reason]}.`
      return `${base}.`
    }
    case 'cancelada': {
      const on = courtesyDayLabel(item.endedAt)
      const base = `${name} · indicação cancelada${on === null ? '' : ` em ${on}`}`
      if (item.endedReason === 'prazo')
        return `${base}: a família não aceitou em ${COURTESY_INVITE_TTL_DAYS} dias.`
      if (item.endedReason === 'inscricao') return `${base}: a inscrição foi cancelada.`
      return `${base}.`
    }
  }
}

// ── O mural (lote 17), a tarefa e o plano combinado (lote 18) e a área (lote 19) ─────────────
// Contratos em `docs/familias-e-escolas/contratos/lote-17-mural.md` (seção 15.3),
// `lote-18-tarefas.md` (seção 14.3) e `lote-19-area.md` (seção 14.4). Moram em `walls.ts` e em
// `area.ts`, que leem deste arquivo só dentro das funções, e em `assignments.ts`, que importa daqui
// só TIPOS: o ciclo de import é seguro. O Biome põe as três linhas em ordem alfabética (o `area.ts`
// é avaliado antes dos outros dois): nenhum deles lê valor de outro no nível do módulo.
export * from './area'
export * from './assignments'
export * from './walls'
