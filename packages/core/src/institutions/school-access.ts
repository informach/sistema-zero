/**
 * Sistema Zero Escola, lote E5 (04/12/2026): o acesso do aluno da escola. O Auth guarda o perfil
 * provisório de cada aluno (sem conta dona), o bilhete que vai para casa (o primeiro acesso da
 * família), o tablet da escola e o crachá que abre a sessão no tablet. Aqui ficam as réguas que o
 * Auth, o serviço das escolas e os apps (Escola, Kids e Família) usam juntos: o formato de cada
 * código, os prazos, o apelido do crachá e o fio entre o serviço das escolas e o Auth.
 *
 * Os códigos usam o alfabeto sem letras e números que se confundem (sem 0, O, 1 e I). O banco
 * guarda só o hash de cada código; o código aparece uma vez, na resposta de quem emitiu.
 *
 * Sem zod e sem nada de servidor: roda no navegador.
 */

/** Letras e números que não se confundem no papel (sem 0, O, 1 e I). */
export const SCHOOL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Bilhete da família: 8 letras e números ("K7QM-4P2X"), vale 30 dias e uma vez só. */
export const SCHOOL_TICKET_CODE_LENGTH = 8
export const SCHOOL_TICKET_VALID_DAYS = 30
/** Nascimento errado com o código certo: na 5ª vez o bilhete trava e a escola emite outro. */
export const SCHOOL_TICKET_MAX_BIRTH_DATE_FAILURES = 5

/** Crachá do aluno: 6 letras e números ("QM7 4P2"), vale o ano letivo. */
export const SCHOOL_BADGE_CODE_LENGTH = 6
/** O QR do crachá leva um segredo mais longo que o código digitado. */
export const SCHOOL_BADGE_QR_PREFIX = 'SZE1-'
export const SCHOOL_BADGE_QR_TOKEN_LENGTH = 32
/** O apelido do crachá ("Bruno T."), nunca o nome completo. */
export const SCHOOL_BADGE_NICKNAME_MAX = 24

/** Código para preparar o tablet: 7 letras e números ("ES4-8273"), vale 10 minutos e uma vez só. */
export const SCHOOL_DEVICE_CODE_LENGTH = 7
export const SCHOOL_DEVICE_CODE_TTL_MINUTES = 10
export const SCHOOL_DEVICE_LABEL_MIN = 2
export const SCHOOL_DEVICE_LABEL_MAX = 40
export const SCHOOL_DEVICE_LOCATION_MAX = 60
/** O tablet preparado vale um ano; depois a escola prepara de novo. */
export const SCHOOL_DEVICE_VALID_DAYS = 365
/** Sem entrada há mais que isto, o tablet aparece "Sem uso" na lista da escola. */
export const SCHOOL_DEVICE_IDLE_DAYS = 7

/** A sessão do crachá: parado 10 minutos, sai sozinho; no máximo 4 horas seguidas. */
export const SCHOOL_SESSION_IDLE_MINUTES = 10
export const SCHOOL_SESSION_MAX_HOURS = 4

/** Tentativas erradas de crachá por tablet (não por IP: a sala inteira usa a mesma internet). */
export const SCHOOL_ACCESS_ATTEMPT_LIMIT = 10
export const SCHOOL_ACCESS_ATTEMPT_WINDOW_MINUTES = 10

/** Até quantos alunos cabem num pedido de bilhetes ou crachás (uma turma inteira). */
export const SCHOOL_ACCESS_BATCH_MAX = 40
/** Até quantos alunos cabem numa consulta do perfil de agora. */
export const SCHOOL_PROFILE_RESOLVE_MAX = 200

/** Como a família fica com o perfil da escola no resgate do bilhete. */
export const SCHOOL_TICKET_REDEMPTION_MODES = ['link_existing', 'take_provisional'] as const
export type SchoolTicketRedemptionMode = (typeof SCHOOL_TICKET_REDEMPTION_MODES)[number]

/**
 * Situação do tablet na lista da escola (G11), sempre com texto. `vencido`: o prazo do aparelho
 * acabou e ele não entra mais até ser preparado de novo com outro código.
 */
export const SCHOOL_DEVICE_STATUSES = ['pronto', 'sem_uso', 'vencido', 'desligado'] as const
export type SchoolDeviceStatus = (typeof SCHOOL_DEVICE_STATUSES)[number]
export const SCHOOL_DEVICE_STATUS_LABELS: Readonly<Record<SchoolDeviceStatus, string>> = {
  pronto: 'Pronto',
  sem_uso: 'Sem uso',
  vencido: 'Precisa preparar de novo',
  desligado: 'Desligado',
}

const TICKET = new RegExp(`^[${SCHOOL_CODE_ALPHABET}]{${SCHOOL_TICKET_CODE_LENGTH}}$`)
const BADGE = new RegExp(`^[${SCHOOL_CODE_ALPHABET}]{${SCHOOL_BADGE_CODE_LENGTH}}$`)
const DEVICE = new RegExp(`^[${SCHOOL_CODE_ALPHABET}]{${SCHOOL_DEVICE_CODE_LENGTH}}$`)
const QR_TOKEN = new RegExp(`^[${SCHOOL_CODE_ALPHABET}]{${SCHOOL_BADGE_QR_TOKEN_LENGTH}}$`)

/** Tira espaços e traços e passa para maiúsculas: o papel pode ser digitado de qualquer jeito. */
function compact(value: unknown): string {
  return typeof value === 'string' ? value.replace(/[\s-]/g, '').toUpperCase() : ''
}

/** O código do bilhete como o banco confere ("K7QM4P2X"), ou `null` fora do formato. */
export function normalizeSchoolTicketCode(value: unknown): string | null {
  const code = compact(value)
  return TICKET.test(code) ? code : null
}

/** O código do crachá ("QM74P2"), ou `null` fora do formato. */
export function normalizeSchoolBadgeCode(value: unknown): string | null {
  const code = compact(value)
  return BADGE.test(code) ? code : null
}

/** O código de preparar o tablet ("ES48273"), ou `null` fora do formato. */
export function normalizeSchoolDeviceCode(value: unknown): string | null {
  const code = compact(value)
  return DEVICE.test(code) ? code : null
}

/** O segredo do QR do crachá (`SZE1-` e 32 letras e números), ou `null` fora do formato. */
export function parseSchoolBadgeQr(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const raw = value.trim().toUpperCase()
  if (!raw.startsWith(SCHOOL_BADGE_QR_PREFIX)) return null
  const token = raw.slice(SCHOOL_BADGE_QR_PREFIX.length)
  return QR_TOKEN.test(token) ? token : null
}

/** "K7QM-4P2X": o bilhete impresso. */
export function formatSchoolTicketCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`
}

/** "QM7 4P2": o crachá impresso. */
export function formatSchoolBadgeCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`
}

/** "ES4-8213": o código mostrado no app Escola para preparar o tablet. */
export function formatSchoolDeviceCode(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3)}`
}

/** O conteúdo do QR do crachá. */
export function formatSchoolBadgeQr(token: string): string {
  return `${SCHOOL_BADGE_QR_PREFIX}${token}`
}

/**
 * O apelido do crachá a partir do nome do cadastro: o primeiro nome e a inicial do último
 * ("Bruno Tavares" vira "Bruno T."). Um nome só fica como está. Nunca o nome completo.
 */
export function schoolBadgeNickname(fullName: string): string {
  const words = fullName.normalize('NFC').trim().split(/\s+/).filter(Boolean)
  const first = [...(words[0] ?? '')].slice(0, SCHOOL_BADGE_NICKNAME_MAX - 3).join('')
  const last = words.length > 1 ? [...(words.at(-1) ?? '')][0] : undefined
  const initial = last && /\p{L}/u.test(last) ? last.toLocaleUpperCase('pt-BR') : undefined
  return initial ? `${first} ${initial}.` : first
}

/** `AAAA-MM-DD` de um dia que existe no calendário. */
export function isSchoolBirthDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const at = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === value
}

/**
 * A situação do tablet na lista (G11): desligado quando a escola ou o próprio tablet desligou;
 * vencido quando o prazo do aparelho acabou (o Auth não o aceita mais); sem uso quando ninguém
 * entrou nos últimos 7 dias; pronto no resto.
 */
export function schoolDeviceStatus(
  device: {
    revokedAt: string | null
    lastEntryAt: string | null
    createdAt: string
    expiresAt: string
  },
  now: Date,
): SchoolDeviceStatus {
  if (device.revokedAt) return 'desligado'
  // Prazo ilegível vale como vencido (o tablet que o Auth recusa nunca aparece pronto).
  const expiresAt = Date.parse(device.expiresAt)
  if (!(expiresAt > now.getTime())) return 'vencido'
  const last = Date.parse(device.lastEntryAt ?? device.createdAt)
  return now.getTime() - last > SCHOOL_DEVICE_IDLE_DAYS * 86_400_000 ? 'sem_uso' : 'pronto'
}

// ── O fio entre o serviço das escolas e o Auth (rotas internas, HMAC do `institutions`) ─────────

/** `POST /auth/internal/school/profiles`: o perfil do aluno, pela matrícula (cadastro). */
export interface SchoolLearnerProfileRequest {
  /** A chave de idempotência: o id do cadastro do aluno no serviço das escolas. */
  requestId: string
  institutionId: string
  registrationId: string
  fullName: string
  birthDate: string
}

/**
 * O perfil que representa o aluno hoje (o provisório ou o da família que ligou). Repetir o pedido
 * com outro nome ou nascimento corrige o provisório (ainda sem família); o perfil da família nunca
 * muda por aqui.
 */
export interface SchoolLearnerProfileReceipt {
  profileId: string
  provisional: boolean
  created: boolean
}

/** `POST /auth/internal/school/profiles/resolve`: o perfil de agora de cada cadastro. */
export type SchoolProfileResolveRequest =
  | { institutionId: string; registrationIds: string[] }
  | { profileId: string; institutionId?: string }

export interface SchoolProfileLink {
  institutionId: string
  registrationId: string
  profileId: string
  provisional: boolean
}

/** Um aluno num pedido de bilhetes ou crachás. */
export interface SchoolAccessItem {
  registrationId: string
  className: string
}

/**
 * `POST /auth/internal/school/tickets`: bilhetes novos (cada um cancela o anterior do aluno). Cada
 * aluno vai com o nome e o nascimento de agora no cadastro: o perfil provisório (ainda sem família)
 * acompanha a correção da secretaria, e o nascimento que a família digita é o do cadastro.
 */
export interface SchoolTicketIssueRequest {
  institutionId: string
  institutionName: string
  issuedBy: string
  items: (SchoolAccessItem & { fullName: string; birthDate: string })[]
}

export type SchoolTicketIssued =
  | {
      registrationId: string
      outcome: 'issued'
      code: string
      expiresAt: string
    }
  /** O primeiro acesso já foi feito, ou o aluno ainda não tem perfil: nada a imprimir. */
  | { registrationId: string; outcome: 'redeemed' | 'no_profile' }

/** `POST /auth/internal/school/badges`: crachás novos (cada um cancela o anterior do aluno). */
export interface SchoolBadgeIssueRequest {
  institutionId: string
  institutionName: string
  issuedBy: string
  /** O último dia do ano letivo (`AAAA-MM-DD`): o crachá vale até o fim dele. */
  validThrough: string
  items: (SchoolAccessItem & { fullName: string })[]
}

export type SchoolBadgeIssued =
  | {
      registrationId: string
      outcome: 'issued'
      badgeId: string
      nickname: string
      code: string
      qr: string
      validThrough: string
    }
  | { registrationId: string; outcome: 'no_profile' }

/** `POST /auth/internal/school/device-codes`: o código de 10 minutos para preparar um tablet. */
export interface SchoolDeviceCodeRequest {
  institutionId: string
  institutionName: string
  createdBy: string
  label: string
  location: string | null
}

export interface SchoolDeviceCodeIssued {
  code: string
  expiresAt: string
}

/** Um tablet na lista da escola (G11). */
export interface SchoolDeviceView {
  id: string
  label: string
  location: string | null
  status: SchoolDeviceStatus
  statusLabel: string
  lastEntryAt: string | null
  lastClassName: string | null
  revokedAt: string | null
  createdAt: string
}
