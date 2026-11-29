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
