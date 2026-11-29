/**
 * O vocabulário das instituições (Famílias e Escolas, Fase 2): escolas, clínicas e projetos
 * parceiros. Uma lista só, usada pelo serviço `institutions`, pelo Admin e, a partir do lote 10,
 * pelos vínculos do Auth. Os ids são gravados no banco e viajam no token: id nunca muda nem sai
 * (valor novo é acréscimo, com CHECK novo no banco).
 */

import type { FamilyPlanProductSku } from '../family-tier'
import { saoPauloDayKey } from '../time/sao-paulo'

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

/** De onde veio o plano da inscrição confirmada (a instituição não lê). */
export const ENROLLMENT_PLAN_SOURCES = ['pagamento', 'plano-existente'] as const
export type EnrollmentPlanSource = (typeof ENROLLMENT_PLAN_SOURCES)[number]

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
}

/** O que a página da inscrição precisa (`GET /institutions/enrollments/options?code=`). */
export interface InstitutionEnrollmentOptionsView {
  code: InstitutionCodePublicView
  professionals: { ref: string; shortName: string }[] // vazio fora de clínica e parceira ou fora de `disponivel`
  asksGrade: boolean // escola
  authorizationVersion: string
  enrollments: InstitutionEnrollmentView[] // desta conta nesta instituição, abertas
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
  planSource: EnrollmentPlanSource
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
