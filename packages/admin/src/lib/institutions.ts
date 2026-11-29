import type {
  InstitutionKind,
  InstitutionPersonStatus,
  InstitutionPersonView,
  InstitutionStaffRole,
  InstitutionStatus,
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
  VALIDATION_ERROR: 'Confira os campos e tente de novo.',
  FORBIDDEN: 'Só Admin pode fazer isto.',
  NOT_FOUND: 'As instituições ainda não estão ligadas neste ambiente.',
}

/** Os erros cuja frase vem do servidor (a regra escrita lá) e é mostrada como veio. */
const SERVER_PHRASE_CODES = new Set(['INSTITUTION_INVALID', 'INSTITUTION_UNAVAILABLE'])

const SERVER_PHRASE_FALLBACK: Readonly<Record<string, string>> = {
  INSTITUTION_UNAVAILABLE: 'Esta instituição não está recebendo pessoas agora.',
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
