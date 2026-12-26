import { useEffect, useState } from 'react'
import type { usePensaBoard } from './usePensaBoard'

/**
 * "Voltar" e "Pronto!": guarda o que falta e só então volta para a galeria. Se a gravação falhar, ou
 * se o quadro mudou em outra janela, a tela fica e o aviso diz o que fazer.
 */
export function useSairDoQuadro(estado: ReturnType<typeof usePensaBoard>) {
  const [saindo, setSaindo] = useState(false)
  const { board, busy, dirty, error, conflict, flush, back, clearError } = estado
  // biome-ignore lint/correctness/useExhaustiveDependencies: as funções nascem de novo a cada desenho; quem manda é o estado.
  useEffect(() => {
    if (!saindo || busy) return
    if (dirty && !error && !conflict) {
      void flush()
      return
    }
    setSaindo(false)
    if (board && !dirty) back()
  }, [saindo, board, busy, dirty, error, conflict])
  return {
    saindo,
    sair: () => {
      clearError()
      setSaindo(true)
    },
  }
}
