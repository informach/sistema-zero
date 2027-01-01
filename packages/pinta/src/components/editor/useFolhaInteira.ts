import { type RefObject, useLayoutEffect } from 'react'
import type { PintaSessionStore } from '../../state/sessionStore'

/**
 * Na aula a mesa é pequena: o desenho abre no zoom de sempre se couber e, se não couber, no maior em
 * que aparece inteiro. Acompanha a divisória da aula até a pessoa mudar o zoom; daí em diante vale o
 * dela.
 */
export function useFolhaInteira({
  ligado,
  palco,
  session,
  largura,
  altura,
  folga,
  niveis,
}: {
  ligado: boolean
  palco: RefObject<HTMLElement | null>
  session: PintaSessionStore
  largura: number
  altura: number
  /** O respiro em volta do desenho, somando os dois lados. */
  folga: number
  /** Só estes degraus (o pixel precisa de zoom inteiro); sem eles, qualquer valor. */
  niveis?: readonly number[]
}): void {
  useLayoutEffect(() => {
    const mesa = palco.current
    if (!ligado || !mesa || !largura || !altura) return
    const deSempre = session.getState().zoom
    let nosso = deSempre
    function caber(): void {
      if (!mesa || session.getState().zoom !== nosso) return
      const cabe = Math.min(
        (mesa.clientWidth - folga) / largura,
        (mesa.clientHeight - folga) / altura,
      )
      if (cabe <= 0) return
      const degraus = niveis?.filter((nivel) => nivel <= cabe)
      const maior = degraus ? Math.max(Math.min(...(niveis ?? [])), ...degraus) : cabe
      session.getState().setZoom(Math.min(deSempre, maior))
      nosso = session.getState().zoom
    }
    caber()
    if (typeof ResizeObserver === 'undefined') return
    const vigia = new ResizeObserver(caber)
    vigia.observe(mesa)
    return () => vigia.disconnect()
  }, [ligado, palco, session, largura, altura, folga, niveis])
}
