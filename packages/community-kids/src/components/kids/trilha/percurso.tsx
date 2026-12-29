'use client'

import { medidaDaFaixa } from '@sistemazero/member-shell/components/kids'
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { curvaDoCaminho, distanciaAteOMeioDoArco, ladoDaEtapa, type Ponto } from '@/lib/caminho'
import { useFaixa } from '../moldura/faixa'

export interface ParadaDoPercurso {
  readonly chave: string
  /** O selo e o nome. O nome fica do lado do centro: à esquerda quando o selo está à direita. */
  readonly conteudo: (nomeAEsquerda: boolean) => ReactNode
}

/** Onde cada parada está de verdade, medida depois que o navegador a pôs no lugar. */
interface Desenhado {
  largura: number
  altura: number
  pontos: Ponto[]
}

/**
 * O caminho em "S" da trilha e das aulas de um curso. O lugar de cada parada é do CSS
 * (`trilha.css`), então já vem certo do servidor; a faixa é desenhada depois, passando pelo centro
 * medido de cada selo.
 */
export function Percurso({
  rotulo,
  paradas,
  comBalao = false,
}: {
  rotulo: string
  paradas: readonly ParadaDoPercurso[]
  /** A primeira parada é a de agora: o balão em cima dela pede lugar. */
  comBalao?: boolean
}) {
  const lista = useRef<HTMLOListElement>(null)
  const [medida, setMedida] = useState<Desenhado | null>(null)
  const escala = medidaDaFaixa('selo', useFaixa() ?? 'construtor') / medidaDaFaixa('selo', 'faisca')

  useLayoutEffect(() => {
    const elemento = lista.current
    if (!elemento) return
    const medir = () => {
      const caixa = elemento.getBoundingClientRect()
      setMedida({
        largura: caixa.width,
        altura: caixa.height,
        pontos: Array.from(elemento.children, (parada) => {
          const lugar = parada.getBoundingClientRect()
          return {
            x: lugar.left + lugar.width / 2 - caixa.left,
            y: lugar.top + lugar.height / 2 - caixa.top,
          }
        }),
      })
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    // No mesmo quadro em que os selos mudam de lugar, a faixa muda junto.
    const observador = new ResizeObserver(() => flushSync(medir))
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  return (
    <div className="kz-caminho">
      <ol
        ref={lista}
        aria-label={rotulo}
        className="kz-caminho__paradas"
        data-balao={comBalao || undefined}
        style={{ '--kz-quantas': paradas.length } as CSSProperties}
      >
        {paradas.map(({ chave, conteudo }, i) => {
          const naDireita = ladoDaEtapa(i) > 0
          return (
            <li
              key={chave}
              data-trail-obstacle
              data-lado={naDireita ? 'direita' : 'esquerda'}
              className="kz-parada-da-trilha"
              style={{ '--kz-ordem': i } as CSSProperties}
            >
              {conteudo(naDireita)}
            </li>
          )
        })}
      </ol>
      {medida ? <Faixa {...medida} escala={escala} /> : null}
    </div>
  )
}

/** A faixa cinza com os pontinhos brancos, um deles no meio do primeiro arco. */
function Faixa({ largura, altura, pontos, escala }: Desenhado & { escala: number }) {
  const centro = largura / 2
  const amplitude = Math.abs((pontos[0]?.x ?? centro) - centro)
  const curva = curvaDoCaminho(pontos, centro, amplitude)
  const passo = 15 * Math.max(0.75, escala)
  const grossura = Math.max(0.7, escala)
  return (
    <svg
      aria-hidden
      className="kz-caminho__faixa"
      width={largura}
      height={altura}
      viewBox={`0 0 ${largura} ${altura}`}
    >
      <path d={curva} strokeWidth={22 * grossura} />
      <path
        d={curva}
        strokeWidth={5 * grossura}
        strokeDasharray={`0 ${passo}`}
        strokeDashoffset={-(distanciaAteOMeioDoArco(pontos, centro, amplitude) % passo)}
      />
    </svg>
  )
}
