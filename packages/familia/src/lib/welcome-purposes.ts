import {
  type FamilyWelcomeAudience,
  type FamilyWelcomePurpose,
  purposesForWelcomeAudience,
} from '@sistemazero/core/family-membership/nickname'

/**
 * Os nomes das respostas das boas-vindas ("Por onde você quer começar?"), os mesmos na pergunta
 * e na linha "Primeiro: …" do Início (Mesa da família, lote 2). Puro: roda no navegador.
 */
export const WELCOME_PURPOSE_LABELS: Readonly<Record<FamilyWelcomePurpose, string>> = {
  aprender: 'Aprender para mim',
  criar: 'Criar um projeto',
  acompanhar: 'Acompanhar no Kids',
}

export function welcomePurposeLabel(
  purpose: FamilyWelcomePurpose,
  audience: FamilyWelcomeAudience | null,
) {
  return purpose === 'acompanhar' && audience === 'child_later'
    ? 'Acompanhar no Kids mais tarde'
    : WELCOME_PURPOSE_LABELS[purpose]
}

/**
 * "Aprender para mim · Acompanhar no Kids": as respostas guardadas, na ordem salva, como
 * a tela das boas-vindas as marca de novo. `null` sem resposta (a linha do Início sai).
 */
export function welcomePurposesLine(
  audience: FamilyWelcomeAudience | null,
  saved?: readonly FamilyWelcomePurpose[],
): string | null {
  const purposes = purposesForWelcomeAudience(audience, saved)
  const labels = Array.from(purposes, (purpose) => welcomePurposeLabel(purpose, audience))
  return labels.length ? labels.join(' · ') : null
}
