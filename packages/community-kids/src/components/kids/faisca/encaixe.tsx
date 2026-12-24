'use client'

import { larguraQuePassa } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-stage'
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

/**
 * Encolhe o desenho para caber: o jogo é desenhado na largura `largura` e reduzido (nunca
 * aumentado) até caber na largura da caixa e na altura `alturaMax`, centralizado. A caixa não corta: o
 * degrau dos botões passa alguns pixels da altura medida (o "Pagar" saía sem a beirada de baixo). Quem
 * hospeda dá a folga em volta e corta o que passar dela.
 */
export function Encaixe({
  largura,
  alturaMax,
  alturaMin = 0,
  children,
  className,
  onMedida,
  aumentarAte = 1,
}: {
  largura: number
  alturaMax: number
  /** A caixa nunca fica menor que isto; o desenho fica no meio. */
  alturaMin?: number
  /** Quanto o desenho pode crescer, quando sobra lugar (a prévia grande da abertura). */
  aumentarAte?: number
  children: ReactNode
  className?: string
  /** Avisa a escala depois de cada medida (a mãozinha da prévia se posiciona por ela). */
  onMedida?: (caixa: HTMLDivElement) => void
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const dentro = useRef<HTMLDivElement>(null)
  const [medida, setMedida] = useState<{
    escala: number
    altura: number
    esquerda: number
    montagem: number
  } | null>(null)
  useLayoutEffect(() => {
    const medir = () => {
      const box = caixa.current
      const inner = dentro.current
      if (!box || !inner) return
      // O desenho de largura fixa que não cabe em `largura` (as cobrinhas com as setas) é montado na
      // largura de que precisa: senão as beiradas saíam cortadas.
      const estiloAntes = inner.style.cssText
      inner.style.width = `${largura}px`
      inner.style.transform = 'none'
      const montagem = largura + larguraQuePassa(inner)
      inner.style.width = `${montagem}px`
      const altura = inner.offsetHeight
      inner.style.cssText = estiloAntes
      if (!altura || !box.clientWidth) return
      const escala = Math.min(aumentarAte, box.clientWidth / montagem, alturaMax / altura)
      setMedida((antes) => {
        const esquerda = Math.max(0, (box.clientWidth - montagem * escala) / 2)
        return antes &&
          Math.abs(antes.escala - escala) < 0.002 &&
          Math.abs(antes.esquerda - esquerda) < 0.5 &&
          antes.montagem === montagem &&
          Math.abs(antes.altura - altura * escala) < 0.5
          ? antes
          : { escala, altura: altura * escala, esquerda, montagem }
      })
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    if (caixa.current) observador.observe(caixa.current)
    if (dentro.current) observador.observe(dentro.current)
    return () => observador.disconnect()
  }, [largura, alturaMax, aumentarAte])
  useEffect(() => {
    if (medida && caixa.current) onMedida?.(caixa.current)
  }, [medida, onMedida])
  return (
    <div
      ref={caixa}
      className={cn('relative w-full', className)}
      style={{ height: medida ? Math.max(alturaMin, medida.altura) : alturaMax }}
    >
      <div
        ref={dentro}
        className="absolute"
        style={{
          width: medida?.montagem ?? largura,
          left: medida?.esquerda ?? 0,
          top: medida ? Math.max(0, (alturaMin - medida.altura) / 2) : 0,
          transform: `scale(${medida?.escala ?? 0.0001})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  )
}
