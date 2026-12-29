/**
 * P1-14: escolha atual do responsável sobre a publicação de criações da criança nos espaços do
 * Sistema Zero (`social_publication`, contexto `platform`). Lida a cada publicação, sem cache.
 * Falha da fonte é `temporarily_unavailable`: nunca vira "permitido".
 */
export type PublicationConsentState = 'allowed' | 'denied' | 'pending' | 'temporarily_unavailable'

export interface PublicationConsentSource {
  current(profileId: string): Promise<PublicationConsentState>
}
