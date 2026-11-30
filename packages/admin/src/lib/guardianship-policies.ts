import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import { assuranceErrorCode, assuranceValidity } from './assurance-policies'

export const GUARDIAN_PERMISSION_LABELS: Record<ProfileGuardianPermission, string> = {
  read_progress: 'Acompanhar o progresso',
  communicate: 'Participar das conversas autorizadas',
  organize_activities: 'Organizar atividades e administrar o perfil',
  manage_consents: 'Gerenciar consentimentos opcionais',
}
export const GUARDIAN_POLICY_STATE_LABELS = {
  draft: 'Rascunho',
  published: 'Em uso para novos aceites',
  superseded: 'Substituída',
  withdrawn: 'Retirada',
}
export const GUARDIAN_WITHDRAW_LABELS = {
  incorrect_policy: 'Correção do texto ou das regras',
  normative_review: 'Revisão das orientações',
  retired: 'Encerramento desta versão',
}
export function guardianValidity(seconds: number | null) {
  return seconds === null
    ? 'Até retirada ou mudança de responsabilidade'
    : assuranceValidity(seconds)
}
export function guardianPolicyError(cause: unknown) {
  switch (assuranceErrorCode(cause)) {
    case 'GUARDIANSHIP_POLICY_CONFLICT':
      return 'A versão em uso ou o pedido mudou. Atualize e revise antes de confirmar novamente.'
    case 'GUARDIANSHIP_POLICY_REVIEW_REQUIRED':
      return 'A revisão não corresponde ao texto e às regras. Leia esta versão novamente.'
    case 'GUARDIANSHIP_POLICY_NOT_FOUND':
      return 'Esta versão não foi encontrada. Atualize a lista.'
    case 'FORBIDDEN':
      return 'Seu acesso administrativo mudou. Reabra a tela para continuar.'
    case 'VALIDATION_ERROR':
      return 'Revise as versões, o texto, as permissões e a validade.'
    case 'PAYLOAD_TOO_LARGE':
      return 'O texto ultrapassa o tamanho permitido. Reduza-o antes de salvar.'
    default:
      return 'Não conseguimos confirmar a operação. Confira o mesmo pedido antes de iniciar outro.'
  }
}
export function guardianPolicyKnownRejection(cause: unknown) {
  return [
    'GUARDIANSHIP_POLICY_CONFLICT',
    'GUARDIANSHIP_POLICY_REVIEW_REQUIRED',
    'GUARDIANSHIP_POLICY_NOT_FOUND',
    'FORBIDDEN',
    'VALIDATION_ERROR',
    'PAYLOAD_TOO_LARGE',
  ].includes(assuranceErrorCode(cause) ?? '')
}
