import type { CORSRule } from '@aws-sdk/client-s3'
import { STUDENT_APP_ORIGINS } from './student-app-origins'

// ID da regra de download dos apps de aluno (já existia só com o community adulto).
const DOWNLOAD_RULE_ID = 'community-direct-download'

// Origens dos apps de ALUNO que LEEM o bucket privado via fetch (livro 3D do e-book +
// download de anexo). A lista é compartilhada com o `r2-cors-public.ts`.

// Regra canônica de download: GET/HEAD nas origens dos apps de aluno. ExposeHeaders =
// SUPERCONJUNTO do que a regra adulta já expunha (Content-Disposition p/ o filename do
// anexo baixado por fetch) + Content-Range/Accept-Ranges (futuro: pdf.js por faixas).
export const DOWNLOAD_RULE: CORSRule = {
  ID: DOWNLOAD_RULE_ID,
  AllowedOrigins: STUDENT_APP_ORIGINS,
  AllowedMethods: ['GET', 'HEAD'],
  AllowedHeaders: ['range', 'content-type'],
  ExposeHeaders: [
    'ETag',
    'Content-Length',
    'Content-Type',
    'Content-Disposition',
    'Content-Range',
    'Accept-Ranges',
  ],
  MaxAgeSeconds: 3600,
}

function subsetOf(a: string[] = [], whole: string[]): boolean {
  const set = new Set(whole)
  return a.every((x) => set.has(x))
}

// Uma regra é a "nossa" de download (versão antiga, a ser substituída pela canônica)
// se casar o ID OU for SÓ GET/HEAD em origens ⊆ apps de aluno. NÃO casa a
// `admin-direct-upload` (tem PUT) — ela é preservada intacta.
function isOurRule(rule: CORSRule): boolean {
  if (rule.ID === DOWNLOAD_RULE_ID) return true
  const methods = [...(rule.AllowedMethods ?? [])].sort()
  return (
    methods.length === 2 &&
    methods[0] === 'GET' &&
    methods[1] === 'HEAD' &&
    subsetOf(rule.AllowedOrigins, STUDENT_APP_ORIGINS)
  )
}

// O material das bibliotecas (P1-10) manda o SHA-256 assinado no PUT. Só acrescenta; nunca tira.
const ADMIN_UPLOAD_RULE_ID = 'admin-direct-upload'
const CHECKSUM_HEADER = 'x-amz-checksum-sha256'
function withChecksumHeader(rule: CORSRule): CORSRule {
  if (rule.ID !== ADMIN_UPLOAD_RULE_ID) return rule
  const headers = rule.AllowedHeaders ?? []
  const lower = headers.map((header) => header.toLowerCase())
  if (lower.includes('*') || lower.includes(CHECKSUM_HEADER)) return rule
  return { ...rule, AllowedHeaders: [...headers, CHECKSUM_HEADER] }
}

export function mergePrivateCorsRules(current: CORSRule[]): CORSRule[] {
  const existing = current.filter(isOurRule)
  const union = (values: (string[] | undefined)[]) => [
    ...new Set(values.flatMap((value) => value ?? [])),
  ]
  const download: CORSRule = {
    ...DOWNLOAD_RULE,
    AllowedOrigins: union([DOWNLOAD_RULE.AllowedOrigins, ...existing.map((r) => r.AllowedOrigins)]),
    AllowedMethods: union([DOWNLOAD_RULE.AllowedMethods, ...existing.map((r) => r.AllowedMethods)]),
    AllowedHeaders: union([DOWNLOAD_RULE.AllowedHeaders, ...existing.map((r) => r.AllowedHeaders)]),
    ExposeHeaders: union([DOWNLOAD_RULE.ExposeHeaders, ...existing.map((r) => r.ExposeHeaders)]),
    MaxAgeSeconds: existing[0]?.MaxAgeSeconds ?? DOWNLOAD_RULE.MaxAgeSeconds,
  }
  return [...current.filter((r) => !isOurRule(r)).map(withChecksumHeader), download]
}

/** Compara o conteúdo efetivo; a API S3 pode reordenar chaves e listas. */
export function privateCorsRulesMatch(actual: CORSRule[], expected: CORSRule[]): boolean {
  const normalize = (rules: CORSRule[]) =>
    rules
      .map((rule) => ({
        ID: rule.ID ?? null,
        MaxAgeSeconds: rule.MaxAgeSeconds ?? null,
        AllowedOrigins: [...(rule.AllowedOrigins ?? [])].sort(),
        AllowedMethods: [...(rule.AllowedMethods ?? [])].sort(),
        AllowedHeaders: [...(rule.AllowedHeaders ?? [])].sort(),
        ExposeHeaders: [...(rule.ExposeHeaders ?? [])].sort(),
      }))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  return JSON.stringify(normalize(actual)) === JSON.stringify(normalize(expected))
}
