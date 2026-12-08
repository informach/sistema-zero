import type { ConsentPolicy } from '@sistemazero/core/consents'

export const CONSENT_PURPOSE_LABELS: Record<ConsentPolicy['purpose'], string> = {
  learning_followup: 'Acompanhamento da aprendizagem',
  community_participation: 'Participação na comunidade',
  social_publication: 'Publicação de criações',
  voice_messages: 'Voz para recados',
  conversational_ai: 'Conversa com o Zappy',
  live_microphone: 'Microfone na oficina',
  live_camera: 'Câmera na oficina',
  live_transmission: 'Transmissão ao vivo',
  live_recording: 'Gravação da oficina',
  support_access: 'Suporte na área da criança',
}
export const CONSENT_CONTEXT_LABELS: Record<ConsentPolicy['contextKind'], string> = {
  platform: 'Plataforma',
  workshop_session: 'Sessão de oficina',
  institution: 'Vínculo institucional',
}
export const POLICY_STATE_LABELS: Record<ConsentPolicy['state'], string> = {
  draft: 'Rascunho',
  published: 'Publicada',
  withdrawn: 'Retirada',
}
export const WITHDRAW_REASON_LABELS = {
  text_correction: 'Correção do texto',
  policy_change: 'Mudança nas regras',
  safety_review: 'Revisão de segurança',
  publication_error: 'Publicação indevida',
}
export function consentPolicyError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : null
  switch (code) {
    case 'CONSENT_POLICY_DRAFT_CONFLICT':
      return 'Esta identificação de versão já existe. Confira o que foi salvo ou use outra identificação para o novo texto.'
    case 'CONSENT_POLICY_PUBLICATION_CONFLICT':
      return 'A versão publicada mudou. Atualize os dados e revise novamente antes de confirmar.'
    case 'CONSENT_POLICY_REVIEW_REQUIRED':
      return 'O texto mudou. Recarregue esta versão e confira o texto antes de aprovar.'
    case 'CONSENT_POLICY_NOT_FOUND':
      return 'Esta versão ainda não foi encontrada. Atualize a lista ou repita a gravação com os mesmos dados.'
    case 'FORBIDDEN':
      return 'Seu acesso à gestão mudou. Reabra esta tela para continuar.'
    case 'COMMUNITY_REQUIRED':
      return 'Abra a Comunidade dos Criadores para gerenciar estas autorizações.'
    case 'PAYLOAD_TOO_LARGE':
      return 'O texto ultrapassa o tamanho permitido.'
    case 'VALIDATION_ERROR':
      return 'Revise os campos obrigatórios antes de continuar.'
    default:
      return 'Não conseguimos confirmar a operação. Você pode repetir o mesmo pedido para conferir o que foi registrado.'
  }
}
export function policyConflict(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'CONSENT_POLICY_PUBLICATION_CONFLICT',
  )
}
