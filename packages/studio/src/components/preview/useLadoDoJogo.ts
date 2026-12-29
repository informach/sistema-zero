import { usePainelAberto } from '@sistemazero/ui/kids'
import { type RefObject, useEffect } from 'react'
import { useUIStore } from '../../state/uiStore'

/**
 * O lado do jogo na tela do Kids: os painéis (ajuda, Mais opções, Zappy) abrem no lugar dele, com a
 * mesma largura (`.sz-lugar-do-painel`). Coberto, o jogo continua rodando sem receber toque nem foco.
 */
export function useLadoDoJogo(
  lado: RefObject<HTMLElement | null>,
  largura: number,
  doKids: boolean,
): { coberto: boolean } {
  const opcoes = useUIStore((s) => s.maisOpcoes)
  const daPlataforma = usePainelAberto()
  useEffect(() => {
    const trabalho = doKids && largura > 0 ? lado.current?.closest('main') : null
    trabalho?.style.setProperty('--sz-lado-do-jogo', `${largura}px`)
    return () => {
      trabalho?.style.removeProperty('--sz-lado-do-jogo')
    }
  }, [doKids, lado, largura])
  return { coberto: daPlataforma || opcoes }
}
