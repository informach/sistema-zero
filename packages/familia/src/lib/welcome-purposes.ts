import {
  FAMILY_WELCOME_PURPOSES,
  type FamilyWelcomeAudience,
  type FamilyWelcomePurpose,
  purposesForWelcomeAudience,
} from '@sistemazero/core/family-membership/nickname'

/**
 * Os nomes das respostas das boas-vindas ("O que você quer fazer por aqui?"), os mesmos na pergunta
 * e na linha "Primeiro: …" do Início (Mesa da família, lote 2). Puro: roda no navegador.
 */
export const WELCOME_PURPOSE_LABELS: Readonly<Record<FamilyWelcomePurpose, string>> = {
  aprender: 'Aprender para mim',
  criar: 'Criar jogos eu mesmo',
  acompanhar: 'Acompanhar uma criança',
}

/**
 * "Aprender para mim · Acompanhar uma criança": as respostas guardadas, na ordem da pergunta, como
 * a tela das boas-vindas as marca de novo. `null` sem resposta (a linha do Início sai).
 */
export function welcomePurposesLine(audience: FamilyWelcomeAudience | null): string | null {
  const purposes = purposesForWelcomeAudience(audience)
  const labels = FAMILY_WELCOME_PURPOSES.filter((purpose) => purposes.has(purpose)).map(
    (purpose) => WELCOME_PURPOSE_LABELS[purpose],
  )
  return labels.length ? labels.join(' · ') : null
}
