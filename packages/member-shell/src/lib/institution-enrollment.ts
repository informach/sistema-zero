import {
  type CourtesyOfferView,
  type EnrollmentMuralView,
  INSTITUTION_CODE_PATTERN,
  INSTITUTION_CODE_PUBLIC_STATES,
  type InstitutionCodePublicView,
  type InstitutionEnrollmentConfirmView,
  type InstitutionEnrollmentOptionsView,
  type InstitutionEnrollmentView,
  isInstitutionEnrollmentStatus,
  isInstitutionGrade,
  isInstitutionKind,
} from '@sistemazero/core/institutions'

/**
 * A leitura das respostas do serviço `institutions` na inscrição pelo código (29/11/2026, Famílias e
 * Escolas, lote 14; contrato em `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seção 9.3).
 * Puro e sem `zod` (o Kids usa no navegador): o BFF e as páginas só confiam no que passa por aqui.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}
const text = (value: unknown): value is string => typeof value === 'string'
const textOrNull = (value: unknown): value is string | null => value === null || text(value)

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

/**
 * O código como a página pública o lê. `kind` diferente de `instituicao` (o bilhete do lote 28, que
 * esta versão ainda não conhece) não passa: quem chama trata como "não encontramos".
 */
export function isInstitutionCodePublicView(value: unknown): value is InstitutionCodePublicView {
  const v = record(value)
  return (
    v !== null &&
    v.kind === 'instituicao' &&
    text(v.code) &&
    INSTITUTION_CODE_PATTERN.test(v.code) &&
    text(v.institutionName) &&
    v.institutionName.trim() !== '' &&
    isInstitutionKind(v.institutionKind) &&
    (INSTITUTION_CODE_PUBLIC_STATES as readonly unknown[]).includes(v.state)
  )
}

/**
 * A inscrição com o bloco do mural (lote 17; contrato em
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seção 10.3): `mural` vem só na inscrição
 * confirmada da clínica; `null` nas outras; ausente com o serviço de antes. O tipo do core ainda
 * não tem o campo, por isso o acréscimo mora aqui.
 */
export type InstitutionEnrollmentWithMural = InstitutionEnrollmentView & {
  mural?: EnrollmentMuralView | null
}

/** O estado do mural da clínica e a autorização da família (`{on, consent, consentAt}`). */
export function isEnrollmentMuralView(value: unknown): value is EnrollmentMuralView {
  const v = record(value)
  return (
    v !== null &&
    typeof v.on === 'boolean' &&
    typeof v.consent === 'boolean' &&
    textOrNull(v.consentAt)
  )
}

/** O bloco do mural de uma inscrição (`null` quando não há: escola, projeto, serviço antigo). */
export function enrollmentMuralOf(
  view: InstitutionEnrollmentWithMural,
): EnrollmentMuralView | null {
  return view.mural ?? null
}

/** A inscrição como a família a lê (`GET /institutions/enrollments/:id` e a lista). */
export function isInstitutionEnrollmentView(
  value: unknown,
): value is InstitutionEnrollmentWithMural {
  const v = record(value)
  if (!v) return false
  const child = record(v.child)
  const authorization = record(v.authorization)
  return (
    isUuid(v.id) &&
    text(v.code) &&
    text(v.institutionName) &&
    isInstitutionKind(v.institutionKind) &&
    isInstitutionEnrollmentStatus(v.status) &&
    typeof v.payable === 'boolean' &&
    child !== null &&
    (child.profileId === null || isUuid(child.profileId)) &&
    text(child.name) &&
    (v.grade === null || isInstitutionGrade(v.grade)) &&
    textOrNull(v.professionalName) &&
    authorization !== null &&
    text(authorization.version) &&
    text(authorization.text) &&
    text(authorization.at) &&
    textOrNull(v.confirmedAt) &&
    textOrNull(v.endedAt) &&
    text(v.createdAt) &&
    // Lote 17: ausente (serviço antigo), `null` ou o bloco do mural da clínica.
    (v.mural === undefined || v.mural === null || isEnrollmentMuralView(v.mural))
  )
}

/**
 * A indicação para o plano de cortesia que a família vê nas opções (lote 16; contrato
 * `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seção 3.4): o id e o nome que a
 * instituição escreveu.
 */
export function isCourtesyOfferView(value: unknown): value is CourtesyOfferView {
  const v = record(value)
  return v !== null && isUuid(v.id) && text(v.childName) && v.childName.trim() !== ''
}

/**
 * O que a página da inscrição precisa (`GET /institutions/enrollments/options?code=`). Lote 16:
 * `courtesy` ausente (o serviço de antes), `null` (nenhuma indicação) ou a indicação.
 */
export function isInstitutionEnrollmentOptionsView(
  value: unknown,
): value is InstitutionEnrollmentOptionsView {
  const v = record(value)
  return (
    v !== null &&
    isInstitutionCodePublicView(v.code) &&
    Array.isArray(v.professionals) &&
    v.professionals.every((p) => {
      const item = record(p)
      return item !== null && text(item.ref) && text(item.shortName)
    }) &&
    typeof v.asksGrade === 'boolean' &&
    text(v.authorizationVersion) &&
    Array.isArray(v.enrollments) &&
    v.enrollments.every(isInstitutionEnrollmentView) &&
    (v.courtesy === undefined || v.courtesy === null || isCourtesyOfferView(v.courtesy))
  )
}

/** A resposta da confirmação (o caso c, "inscrever sem pagar"). */
export function isInstitutionEnrollmentConfirmView(
  value: unknown,
): value is InstitutionEnrollmentConfirmView {
  const v = record(value)
  return (
    v !== null &&
    (v.outcome === 'confirmada' ||
      v.outcome === 'aguardando_crianca' ||
      v.outcome === 'ja_confirmada' ||
      v.outcome === 'ignorada') &&
    (v.enrollment === null || isInstitutionEnrollmentView(v.enrollment))
  )
}

/** O código e a frase de um envelope `{error: {code, message}}` (o que não for texto fica de fora). */
export function upstreamError(body: unknown): { code?: string; message?: string } {
  const error = record(record(body)?.error)
  const code = error?.code
  const message = error?.message
  return { code: text(code) ? code : undefined, message: text(message) ? message : undefined }
}
