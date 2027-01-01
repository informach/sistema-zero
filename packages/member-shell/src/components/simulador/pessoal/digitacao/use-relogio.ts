import { useEffect, useRef } from 'react'
import { relogioDaRodada } from './ritmo'

export function useRelogio(ativo: boolean, onInicio?: () => void) {
  const relogio = useRef(relogioDaRodada())
  useEffect(() => {
    const acompanhar = () => {
      if (ativo && !document.hidden && document.hasFocus()) relogio.current.ativa(performance.now())
      else relogio.current.pausa(performance.now())
    }
    acompanhar()
    document.addEventListener('visibilitychange', acompanhar)
    window.addEventListener('blur', acompanhar)
    window.addEventListener('focus', acompanhar)
    return () => {
      relogio.current.pausa(performance.now())
      document.removeEventListener('visibilitychange', acompanhar)
      window.removeEventListener('blur', acompanhar)
      window.removeEventListener('focus', acompanhar)
    }
  }, [ativo])
  return {
    iniciar() {
      if (ativo && !document.hidden && relogio.current.toque(performance.now())) onInicio?.()
    },
    medir: () => relogio.current.resultado(performance.now()),
    zerar: () => {
      relogio.current = relogioDaRodada()
    },
  }
}
