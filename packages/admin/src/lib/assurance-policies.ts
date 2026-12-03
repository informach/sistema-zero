import type { AssurancePolicyDocument, AssurancePurpose } from '@sistemazero/core/assurance'
import { CONSENT_PURPOSE_LABELS } from './consent-policies'

export const ASSURANCE_PURPOSE_LABELS: Record<AssurancePurpose, string> = {
  ...CONSENT_PURPOSE_LABELS,
  educational_access: 'Acesso à aprendizagem',
  profile_administration: 'Administração do perfil',
  guardian_transfer: 'Troca de responsabilidade',
  profile_claim: 'Associação de uma criança',
}
export const ASSURANCE_SUBJECT_LABELS = {
  account: 'Pessoa com conta',
  profile: 'Perfil da criança',
}
export const ASSURANCE_METHOD_LABELS = {
  declared_age: 'Declaração de idade',
  manual_age_review: 'Revisão humana pela equipe',
}
export const ASSURANCE_BAND_LABELS = {
  under_13: 'Até 12 anos',
  '13_to_15': '13 a 15 anos',
  '16_to_17': '16 a 17 anos',
  adult: '18 anos ou mais',
}
export const ASSURANCE_STATE_LABELS = {
  draft: 'Rascunho',
  published: 'Em uso',
  withdrawn: 'Retirada',
}
export const ASSURANCE_WITHDRAW_LABELS = {
  correction: 'Correção das regras',
  normative_review: 'Revisão da política',
  retired: 'Encerramento desta versão',
}
export function assuranceErrorCode(error: unknown): string | null {
  return error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : null
}
export function assuranceTerminalError(error: unknown) {
  return [
    'ASSURANCE_POLICY_CONFLICT',
    'ASSURANCE_POLICY_REVIEW_REQUIRED',
    'ASSURANCE_POLICY_NOT_FOUND',
    'VALIDATION_ERROR',
    'PAYLOAD_TOO_LARGE',
    'FORBIDDEN',
    'COMMUNITY_REQUIRED',
  ].includes(assuranceErrorCode(error) ?? '')
}
export function assuranceError(error: unknown): string {
  switch (assuranceErrorCode(error)) {
    case 'ASSURANCE_POLICY_CONFLICT':
      return 'A versão ou a regra em uso mudou. Atualize os dados e revise antes de confirmar novamente.'
    case 'ASSURANCE_POLICY_REVIEW_REQUIRED':
      return 'A revisão não corresponde às regras atuais. Carregue e confira esta versão novamente.'
    case 'ASSURANCE_POLICY_NOT_FOUND':
      return 'Esta versão não foi encontrada. Atualize a lista para conferir.'
    case 'FORBIDDEN':
      return 'Seu acesso à gestão mudou. Reabra a tela para continuar.'
    case 'VALIDATION_ERROR':
      return 'Revise os campos obrigatórios e as combinações das regras.'
    case 'PAYLOAD_TOO_LARGE':
      return 'As regras ultrapassam o tamanho permitido.'
    default:
      return 'Não conseguimos confirmar a operação. Repita a confirmação para conferir o mesmo pedido.'
  }
}
export function assuranceValidity(seconds: number) {
  for (const [factor, singular, plural] of [
    [86400, 'dia', 'dias'],
    [3600, 'hora', 'horas'],
    [60, 'minuto', 'minutos'],
  ] as const)
    if (seconds % factor === 0) {
      const amount = seconds / factor
      return `${amount} ${amount === 1 ? singular : plural}`
    }
  return `${seconds} segundos`
}
export function sameAssuranceRules(
  left: AssurancePolicyDocument['rules'],
  right: AssurancePolicyDocument['rules'],
) {
  return JSON.stringify(left) === JSON.stringify(right)
}
