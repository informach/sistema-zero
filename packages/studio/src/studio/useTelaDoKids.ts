import { usePecasDoKids } from '@sistemazero/ui/kids'
import { type ResolvedStudioConfig, useStudioConfig } from './config'

/**
 * A tela do Estúdio usa as peças do design system do Kids: a barra, os botões da mesa, o lado do
 * jogo e a gaveta de baixo. Vale no Explorador sempre e, do Construtor em diante, dentro do Kids. A
 * Faísca tem a tela dela; no Família, na Escola e no Admin fica o desenho da casa.
 */
export function telaDoKids(
  { explorador, faisca }: Pick<ResolvedStudioConfig, 'explorador' | 'faisca'>,
  kids: boolean,
): boolean {
  return explorador || (kids && !faisca)
}

export function useTelaDoKids(): boolean {
  return telaDoKids(useStudioConfig(), usePecasDoKids())
}
