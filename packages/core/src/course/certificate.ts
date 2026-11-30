/**
 * Dados que o CERTIFICADO de conclusão precisa para ser aceito no abatimento de horas
 * (faculdade, trabalho), decididos com a dona em 30/11/2026:
 *
 * - a carga horária do curso, em horas inteiras (1 a 200; padrão e mínimo 1 hora);
 * - quem emite (razão social e CNPJ), embaixo da assinatura da empresa;
 * - quem ministrou, com a formação e o registro, embaixo da assinatura do ministrante.
 *
 * Fonte única para o members (validação da autoria), o member-shell (PDF e página de validação)
 * e o Admin (formulários). Puro: sem IO.
 */

export const MIN_WORKLOAD_HOURS = 1
export const MAX_WORKLOAD_HOURS = 200
export const DEFAULT_WORKLOAD_HOURS = 1

/** Inteiro de 1 a 200. */
export function isWorkloadHours(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_WORKLOAD_HOURS &&
    value <= MAX_WORKLOAD_HOURS
  )
}

/** `1` → "1 hora"; `12` → "12 horas". Valor inválido → texto vazio (a linha não aparece). */
export function formatWorkloadHours(hours: number | null | undefined): string {
  if (!isWorkloadHours(hours)) return ''
  return hours === 1 ? '1 hora' : `${hours} horas`
}

/** A empresa que emite os certificados (a mesma do rodapé do site e da nota fiscal). */
export const CERTIFICATE_ISSUER = {
  legalName: 'Informach – Núcleo de Aprendizagem Ltda.',
  cnpj: '43.588.758/0001-03',
} as const

/** Quem assina: pela empresa ou como ministrante do curso. Sem papel = só o nome (legado). */
export const CERTIFICATE_SIGNATURE_ROLES = ['company', 'instructor'] as const
export type CertificateSignatureRole = (typeof CERTIFICATE_SIGNATURE_ROLES)[number]

export function isCertificateSignatureRole(value: unknown): value is CertificateSignatureRole {
  return CERTIFICATE_SIGNATURE_ROLES.some((role) => role === value)
}

/**
 * Formação e registro do ministrante: até 2 linhas (separadas por `\n`), 200 caracteres no total e
 * 60 por linha (a linha cabe embaixo do nome no PDF; mais que isso passava por cima da outra
 * assinatura, full review de 30/11/2026).
 */
export const MAX_SIGNATURE_CREDENTIALS_CHARS = 200
export const MAX_SIGNATURE_CREDENTIALS_LINES = 2
export const MAX_SIGNATURE_CREDENTIALS_LINE_CHARS = 60

/** As linhas não vazias da formação, aparadas. */
export function signatureCredentialLines(credentials: string | null | undefined): string[] {
  return (credentials ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Motivo da recusa da formação, ou `null` quando ela serve. */
export function signatureCredentialsIssue(credentials: string): string | null {
  if (credentials.length > MAX_SIGNATURE_CREDENTIALS_CHARS)
    return `A formação e o registro cabem em ${MAX_SIGNATURE_CREDENTIALS_CHARS} caracteres.`
  const lines = signatureCredentialLines(credentials)
  if (lines.length > MAX_SIGNATURE_CREDENTIALS_LINES)
    return `A formação e o registro cabem em ${MAX_SIGNATURE_CREDENTIALS_LINES} linhas.`
  if (lines.some((line) => line.length > MAX_SIGNATURE_CREDENTIALS_LINE_CHARS))
    return `Cada linha da formação cabe em ${MAX_SIGNATURE_CREDENTIALS_LINE_CHARS} caracteres. Divida em duas linhas.`
  return null
}

export interface CertificateSignatureCaption {
  role?: CertificateSignatureRole
  credentials?: string
}

/**
 * As linhas pequenas que saem embaixo do nome de quem assina:
 * - empresa: "Pela <razão social>" e "CNPJ <cnpj>";
 * - ministrante: "Ministrante · <1ª linha da formação>" e as demais linhas;
 * - sem papel: nenhuma (o certificado de sempre).
 */
export function certificateSignatureCaption(signature: CertificateSignatureCaption): string[] {
  if (signature.role === 'company')
    return [`Pela ${CERTIFICATE_ISSUER.legalName}`, `CNPJ ${CERTIFICATE_ISSUER.cnpj}`]
  if (signature.role === 'instructor') {
    const [first, ...rest] = signatureCredentialLines(signature.credentials)
    return [first ? `Ministrante · ${first}` : 'Ministrante', ...rest]
  }
  return []
}
