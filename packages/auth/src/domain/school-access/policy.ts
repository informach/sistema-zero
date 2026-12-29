import { randomBytes, randomInt } from 'node:crypto'
import {
  SCHOOL_ACCESS_ATTEMPT_LIMIT,
  SCHOOL_ACCESS_ATTEMPT_WINDOW_MINUTES,
  SCHOOL_BADGE_QR_TOKEN_LENGTH,
  SCHOOL_CODE_ALPHABET,
  SCHOOL_DEVICE_CODE_TTL_MINUTES,
  SCHOOL_DEVICE_VALID_DAYS,
  SCHOOL_RECORDS_RETENTION_DAYS,
  SCHOOL_SESSION_IDLE_MINUTES,
  SCHOOL_SESSION_MAX_HOURS,
  SCHOOL_TICKET_VALID_DAYS,
} from '@sistemazero/core/institutions'
import { sha256Hex } from '@sistemazero/core/security'

// E5 (Sistema Zero Escola): prazos, códigos e chaves de tentativa do acesso da escola. Os códigos
// saem do alfabeto do core (sem 0, O, 1 e I); o banco guarda só o sha256 de cada um.

export const SCHOOL_TICKET_TTL_MS = SCHOOL_TICKET_VALID_DAYS * 86_400_000
export const SCHOOL_DEVICE_CODE_TTL_MS = SCHOOL_DEVICE_CODE_TTL_MINUTES * 60_000
export const SCHOOL_DEVICE_TTL_MS = SCHOOL_DEVICE_VALID_DAYS * 86_400_000
export const SCHOOL_SESSION_IDLE_MS = SCHOOL_SESSION_IDLE_MINUTES * 60_000
export const SCHOOL_SESSION_MAX_MS = SCHOOL_SESSION_MAX_HOURS * 3_600_000
export const SCHOOL_ATTEMPT_LIMIT = SCHOOL_ACCESS_ATTEMPT_LIMIT
export const SCHOOL_ATTEMPT_WINDOW_MS = SCHOOL_ACCESS_ATTEMPT_WINDOW_MINUTES * 60_000
/** Os 90 dias do serviço das escolas depois do fim da matrícula (a purga do provisório sem conta). */
export const SCHOOL_LEARNER_RETENTION_MS = SCHOOL_RECORDS_RETENTION_DAYS * 86_400_000

/** Um código do alfabeto da escola, do tamanho pedido (bilhete 8, crachá 6, tablet 7, QR 32). */
export function createSchoolCode(length: number): string {
  return Array.from(
    { length },
    () => SCHOOL_CODE_ALPHABET[randomInt(SCHOOL_CODE_ALPHABET.length)],
  ).join('')
}

/** O segredo do QR do crachá (32 letras e números do alfabeto da escola). */
export function createSchoolBadgeQrToken(): string {
  return createSchoolCode(SCHOOL_BADGE_QR_TOKEN_LENGTH)
}

/** O token do tablet: 32 bytes aleatórios em base64url (43 caracteres), o mesmo do estudo. */
export function createSchoolDeviceToken(): string {
  return randomBytes(32).toString('base64url')
}

export function isSchoolDeviceToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)
}

/** Hash de um código ou token. O prefixo separa os tipos: o mesmo texto nunca casa entre eles. */
export function schoolSecretHash(
  kind: 'ticket' | 'badge' | 'qr' | 'device-code' | 'device',
  value: string,
) {
  return sha256Hex(`school-${kind}:${value}`)
}

/**
 * O crachá vale até o fim do último dia do ano letivo, no dia de São Paulo (UTC-3): a meia-noite
 * seguinte é 03:00 UTC do dia depois.
 */
export function schoolBadgeValidUntil(validThrough: string): Date {
  const [year, month, day] = validThrough.split('-').map(Number)
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, (day ?? 1) + 1, 3))
}

/** O nome como o pedido de perfil compara: NFC, espaços juntados e aparados. */
export function normalizeSchoolLearnerName(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim()
}

/** O hash do pedido do perfil (o mesmo aluno com outro nome ou nascimento é conflito). */
export function schoolLearnerRequestHash(fullName: string, birthDate: string): string {
  return sha256Hex(JSON.stringify([normalizeSchoolLearnerName(fullName), birthDate]))
}

/** As chaves das tentativas (na tabela do estudo, `study_attempts`), sempre como hash. */
export const schoolAttemptKey = {
  /** Crachá errado: por tablet, nunca por IP (a sala inteira usa a mesma internet). */
  badge: (deviceId: string) => sha256Hex(`school-badge:${deviceId}`),
  /** Código de preparar o tablet errado: por IP (o tablet ainda não tem credencial). */
  deviceCode: (ip: string) => sha256Hex(`school-device-code:${ip}`),
  /** Bilhete errado: pela conta do adulto que tenta. */
  ticket: (accountId: string) => sha256Hex(`school-ticket:${accountId}`),
}
