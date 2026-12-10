import type { CORSRule } from '@aws-sdk/client-s3'

const UPLOAD_RULE_ID = 'learner-creations-upload'
const UPLOAD_HEADERS = ['content-type', 'if-none-match', 'x-amz-checksum-sha256']
const UPLOAD_METHODS = ['GET', 'PUT', 'HEAD']

function uploadHeaders(headers: string[] = []): string[] {
  const lower = new Set(headers.map((header) => header.toLowerCase()))
  if (lower.has('*')) return headers
  const missing = UPLOAD_HEADERS.filter((header) => !lower.has(header))
  return missing.length ? [...headers, ...missing] : headers
}

/** Amplia somente os uploads dos apps selecionados; regras de outras origens ficam intactas. */
export function mergeUgcUploadRules(current: CORSRule[], origins: readonly string[]): CORSRule[] {
  const matchesOrigin = (rule: CORSRule, origin: string) =>
    rule.AllowedOrigins?.some((allowed) => allowed === origin || allowed === '*') ?? false
  const rules = current.map((rule) => {
    if (!rule.AllowedMethods?.includes('PUT') || !origins.some((o) => matchesOrigin(rule, o)))
      return rule
    const headers = uploadHeaders(rule.AllowedHeaders)
    return headers === rule.AllowedHeaders ? rule : { ...rule, AllowedHeaders: headers }
  })
  const missing = [...new Set(origins)].filter(
    (origin) =>
      !rules.some(
        (rule) =>
          matchesOrigin(rule, origin) &&
          UPLOAD_METHODS.every((method) => rule.AllowedMethods?.includes(method)),
      ),
  )
  if (!missing.length) return rules
  const managed = rules.find((rule) => rule.ID === UPLOAD_RULE_ID)
  if (managed)
    return rules.map((rule) =>
      rule === managed
        ? {
            ...rule,
            AllowedOrigins: [...new Set([...(rule.AllowedOrigins ?? []), ...missing])],
            AllowedMethods: [...new Set([...(rule.AllowedMethods ?? []), ...UPLOAD_METHODS])],
            AllowedHeaders: uploadHeaders(rule.AllowedHeaders),
          }
        : rule,
    )
  return [
    ...rules,
    {
      ID: UPLOAD_RULE_ID,
      AllowedOrigins: missing,
      AllowedMethods: [...UPLOAD_METHODS],
      AllowedHeaders: [...UPLOAD_HEADERS],
      ExposeHeaders: ['ETag'],
      MaxAgeSeconds: 3600,
    },
  ]
}
