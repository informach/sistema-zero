import type { AgeBand } from '@sistemazero/core/age-bands'

/** O botão que sai do curso: quem veio da trilha volta para ela, e a Faísca lê "Ver minha trilha". */
export const palavraDaVolta = (
  faixa: AgeBand,
  voltar: { readonly href: string; readonly label: string },
): string =>
  faixa === 'faisca' && voltar.href.startsWith('/trilhas') ? 'Ver minha trilha' : voltar.label
