'use client'

import { larguraQuePassa } from '@sistemazero/member-shell/components/activity-library/games/area-do-jogo'
import { FormatoDoPalco } from '@sistemazero/member-shell/components/activity-library/games/formato-do-palco'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

/** Até quanto o desenho cresce quando sobra lugar na telinha. */
const AUMENTA_ATE = 1.25
/** A folga em volta: o degrau dos botões passa alguns pixels da altura medida. */
const FOLGA = 14

/**
 * O jogo inteiro dentro da telinha: ele é desenhado na largura `largura` e reduzido até caber na
 * caixa, que já tem o tamanho dela. Fica no meio.
 */
export function Encaixe({ largura, children }: { largura: number; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null)
  const dentro = useRef<HTMLDivElement>(null)
  const [medida, setMedida] = useState({ escala: 0, x: 0, y: 0, montagem: largura })
  useLayoutEffect(() => {
    const medir = () => {
      const box = caixa.current
      const inner = dentro.current
      if (!box?.clientWidth || !box.clientHeight || !inner) return
      // O desenho de largura fixa que não cabe em `largura` (as cobrinhas com as setas) é montado na
      // largura de que precisa: senão as beiradas saíam cortadas.
      const estiloAntes = inner.style.cssText
      inner.style.width = `${largura}px`
      inner.style.transform = 'none'
      const montagem = largura + larguraQuePassa(inner)
      inner.style.width = `${montagem}px`
      const altura = inner.offsetHeight
      inner.style.cssText = estiloAntes
      if (!altura) return
      const livre = { x: box.clientWidth - FOLGA * 2, y: box.clientHeight - FOLGA * 2 }
      const escala = Math.min(AUMENTA_ATE, livre.x / montagem, livre.y / altura)
      const x = (box.clientWidth - montagem * escala) / 2
      const y = (box.clientHeight - altura * escala) / 2
      setMedida((antes) =>
        antes.montagem === montagem &&
        Math.abs(antes.escala - escala) < 0.002 &&
        Math.abs(antes.x - x) < 0.5 &&
        Math.abs(antes.y - y) < 0.5
          ? antes
          : { escala, x, y, montagem },
      )
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    if (caixa.current) observador.observe(caixa.current)
    if (dentro.current) observador.observe(dentro.current)
    return () => observador.disconnect()
  }, [largura])
  return (
    <div ref={caixa} className="absolute inset-0 overflow-hidden">
      <div
        ref={dentro}
        className="absolute top-0 left-0"
        style={{
          width: medida.montagem,
          transform: `translate(${medida.x}px, ${medida.y}px) scale(${medida.escala || 0.0001})`,
          transformOrigin: 'top left',
        }}
      >
        <FormatoDoPalco.Provider value="deitado">{children}</FormatoDoPalco.Provider>
      </div>
    </div>
  )
}
