/**
 * As casas do mapa nas bordas da grade, no jeito do Construtor (proposta visual de 11/12/2026,
 * prancha "Pinta · mapa em grade"): as linhas em letra (A, B, C…) numa tira à esquerda e as
 * colunas em número (1, 2, 3…) numa tira em cima, as mesmas do rodapé ("Linha D, coluna 5",
 * `letraDaLinha`). Só mostra: o formato do mapa não muda.
 *
 * Mesmo molde das réguas do vetor (`StageRulers`): os rótulos são montados UMA vez por zoom e
 * tamanho do mapa, e o deslocamento (rolagem, zoom, `safe center`, janela) é escrito DIRETO no
 * DOM por ref (`transform`), sem `setState` em `scroll`. A raiz e a CÉLULA do palco ficam na
 * mesma posição ligadas e desligadas: trocar a árvore remontaria a div rolável e mataria o zoom
 * pela rolagem (`useWheelZoom` pendura o `wheel` nela uma vez só). Decorativas (`aria-hidden`):
 * quem lê a casa em voz alta é o rodapé.
 */
import type { JSX, ReactNode, RefObject } from 'react'
import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { letraDaLinha } from './MapStatusBar'

/** Distância mínima entre dois rótulos, em px de tela (abaixo disso eles se encostam). */
const MIN_GAP = { col: 22, row: 16 } as const

export interface CasaLabel {
  /** Centro da casa no papel, em px de tela (sem o deslocamento da rolagem). */
  pos: number
  label: string
}

/**
 * Os rótulos de um eixo. `first` é a casa de origem do mapa (a mesma conta do rodapé: a coluna
 * é `col + 1` e a linha é `letraDaLinha(row)`), `pad` é o anel de crescer em volta da grade.
 * No zoom pequeno pula de `step` em `step` para os rótulos não se encavalarem.
 */
export function casaLabels(
  axis: 'col' | 'row',
  count: number,
  first: number,
  cellPx: number,
  pad: number,
): CasaLabel[] {
  const step = Math.max(1, Math.ceil(MIN_GAP[axis] / Math.max(cellPx, 1)))
  const labels: CasaLabel[] = []
  for (let i = 0; i < count; i += step) {
    const index = first + i
    labels.push({
      pos: (pad + i + 0.5) * cellPx,
      label: axis === 'col' ? String(index + 1) : letraDaLinha(index),
    })
  }
  return labels
}

const CasaTexts = memo(function CasaTexts({
  axis,
  labels,
}: {
  axis: 'col' | 'row'
  labels: readonly CasaLabel[]
}): JSX.Element {
  return (
    <>
      {labels.map((item) => (
        <text
          key={item.pos}
          data-map-casa={item.label}
          textAnchor="middle"
          dominantBaseline="central"
          x={axis === 'col' ? item.pos : '50%'}
          y={axis === 'col' ? '50%' : item.pos}
        >
          {item.label}
        </text>
      ))}
    </>
  )
})

export function MapCasaRulers({
  enabled,
  stageRef,
  paperRef,
  cols,
  rows,
  origin,
  cellPx,
  pad,
  children,
}: {
  enabled: boolean
  /** A div rolável do palco. */
  stageRef: RefObject<HTMLDivElement | null>
  /** O papel do mapa: o zero dos rótulos é o canto dele. */
  paperRef: RefObject<HTMLDivElement | null>
  cols: number
  rows: number
  origin: { col: number; row: number }
  cellPx: number
  pad: number
  children: ReactNode
}): JSX.Element {
  const topRef = useRef<SVGSVGElement>(null)
  const leftRef = useRef<SVGSVGElement>(null)
  const topGroupRef = useRef<SVGGElement>(null)
  const leftGroupRef = useRef<SVGGElement>(null)
  const colLabels = useMemo(
    () => casaLabels('col', cols, origin.col, cellPx, pad),
    [cols, origin.col, cellPx, pad],
  )
  const rowLabels = useMemo(
    () => casaLabels('row', rows, origin.row, cellPx, pad),
    [rows, origin.row, cellPx, pad],
  )

  // O papel muda de lugar com a rolagem, com o zoom (o papel muda de tamanho e o `safe center`
  // o move: o observador no PAPEL cobre) e com o tamanho da área (o observador no palco).
  useLayoutEffect(() => {
    if (!enabled) return
    const stage = stageRef.current
    if (!stage) return
    const update = (): void => {
      const paper = paperRef.current
      const top = topRef.current
      const left = leftRef.current
      if (!paper || !top || !left) return
      const p = paper.getBoundingClientRect()
      topGroupRef.current?.setAttribute(
        'transform',
        `translate(${p.left - top.getBoundingClientRect().left} 0)`,
      )
      leftGroupRef.current?.setAttribute(
        'transform',
        `translate(0 ${p.top - left.getBoundingClientRect().top})`,
      )
    }
    update()
    stage.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    resize?.observe(stage)
    if (paperRef.current) resize?.observe(paperRef.current)
    return () => {
      stage.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      resize?.disconnect()
    }
  }, [enabled, stageRef, paperRef])

  return (
    <div
      className={
        enabled
          ? 'pin-rulers grid h-full min-h-0 min-w-0 flex-1'
          : 'flex h-full min-h-0 min-w-0 flex-1'
      }
    >
      {enabled ? (
        <>
          <div aria-hidden="true" className="pin-ruler pin-ruler--corner" />
          <svg
            ref={topRef}
            aria-hidden="true"
            data-map-casas="colunas"
            className="pin-ruler pin-ruler--x pin-ruler--casas pointer-events-none block"
          >
            <g ref={topGroupRef}>
              <CasaTexts axis="col" labels={colLabels} />
            </g>
          </svg>
          <svg
            ref={leftRef}
            aria-hidden="true"
            data-map-casas="linhas"
            className="pin-ruler pin-ruler--y pin-ruler--casas pointer-events-none block"
          >
            <g ref={leftGroupRef}>
              <CasaTexts axis="row" labels={rowLabels} />
            </g>
          </svg>
        </>
      ) : null}
      <div className="relative flex min-h-0 min-w-0 flex-1">{children}</div>
    </div>
  )
}
