import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type PointerEvent, useMemo, useRef, useState } from 'react'
import { freeBoardArt } from './faisca/model'

/** O nome de cada tipo de registro (a legenda e o rótulo no quadro do Arquiteto). */
export const PAPEL: Record<PensaBoardNode['role'], string> = {
  idea: 'Ideia',
  question: 'Dúvida',
  alternative: 'Possibilidade',
  decision: 'Decisão',
}

export function BoardCanvas({
  document: doc,
  selection,
  drawing,
  blocked,
  list,
  filter,
  onSelect,
  onMove,
  onStroke,
}: {
  document: PensaBoardDocument
  selection: string | null
  drawing: boolean
  blocked: boolean
  list: boolean
  filter: string
  onSelect(id: string): void
  onMove(id: string, x: number, y: number): void
  onStroke(points: { x: number; y: number }[]): void
}) {
  // No Arquiteto cada registro mostra o tipo (cor e rótulo) e o quadro tem a legenda (proposta
  // visual de 11/12/2026, prancha F5). As outras faixas seguem o quadro de sempre.
  const papeis = useCreatorPresentation()?.band === 'arquiteto'
  const svg = useRef<SVGSVGElement>(null),
    gesture = useRef<{
      pointer: number
      id: string | null
      start: { x: number; y: number }
      origin: { x: number; y: number }
      points: { x: number; y: number }[]
    } | null>(null)
  const [trace, setTrace] = useState<{ x: number; y: number }[]>([]),
    [offset, setOffset] = useState<{ id: string; x: number; y: number } | null>(null),
    [zoom, setZoom] = useState(1)
  // As figuras da Faísca são referências ao catálogo. O quadro livre não
  // precisa converter o documento nem salvar uma segunda cópia das figuras.
  const art = useMemo(() => freeBoardArt(doc), [doc])
  const nodes = doc.nodes.filter((node) =>
    `${node.text} ${art.get(node.id)?.name ?? ''} ${node.labels.join(' ')}`
      .toLocaleLowerCase()
      .includes(filter.toLocaleLowerCase()),
  )
  const maxX = Math.max(
      900,
      ...doc.nodes.map((n) => n.x + 280),
      ...doc.nodes.flatMap((n) => n.strokes.flat().map((p) => p.x + n.x + 40)),
    ),
    maxY = Math.max(
      600,
      ...doc.nodes.map((n) => n.y + 220),
      ...doc.nodes.flatMap((n) => n.strokes.flat().map((p) => p.y + n.y + 40)),
    )
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = svg.current?.getScreenCTM()
    if (!matrix) return { x: 0, y: 0 }
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    return { x: Math.max(0, Math.min(4000, p.x)), y: Math.max(0, Math.min(4000, p.y)) }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (blocked || e.button !== 0) return
    const at = point(e),
      element = e.target instanceof Element ? e.target.closest('[data-node-id]') : null,
      id = element?.getAttribute('data-node-id') ?? null,
      node = doc.nodes.find((n) => n.id === id)
    if (!drawing && !node) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = {
      pointer: e.pointerId,
      id: drawing ? null : id,
      start: at,
      origin: node ? { x: node.x, y: node.y } : at,
      points: [at],
    }
    if (node && !drawing) onSelect(node.id)
    if (drawing) setTrace([at])
  }
  function moving(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    const at = point(e)
    if (g.id)
      setOffset({
        id: g.id,
        x: Math.max(0, Math.min(3760, g.origin.x + at.x - g.start.x)),
        y: Math.max(0, Math.min(3820, g.origin.y + at.y - g.start.y)),
      })
    else if (g.points.length < 2000) {
      g.points.push(at)
      setTrace([...g.points])
    }
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    gesture.current = null
    if (!cancel) {
      if (g.id && offset) onMove(g.id, offset.x, offset.y)
      else if (!g.id && g.points.length) onStroke(g.points)
    }
    setOffset(null)
    setTrace([])
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId)
  }
  return (
    <div className="pz-board__canvas-wrap">
      <div className="pz-row pz-board__view">
        <button type="button" className="pz-btn pz-btn--card" onClick={() => setZoom(1)}>
          Ver tudo
        </button>
        <button
          type="button"
          className="pz-btn pz-btn--card"
          disabled={zoom >= 2}
          onClick={() => setZoom(Math.min(2, zoom + 0.25))}
        >
          Aproximar
        </button>
        <button
          type="button"
          className="pz-btn pz-btn--card"
          disabled={zoom <= 0.5}
          onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
        >
          Afastar
        </button>
      </div>
      {list ? (
        <ul className="pz-board__list">
          {nodes.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                className="pz-btn pz-btn--card"
                onClick={() => onSelect(node.id)}
                aria-pressed={selection === node.id}
              >
                {node.text ||
                  art.get(node.id)?.name ||
                  { drawing: 'Desenho', image: 'Imagem', group: 'Grupo', text: 'Ideia sem texto' }[
                    node.kind
                  ]}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pz-board__viewport">
          {/* biome-ignore lint/a11y/useSemanticElements: SVG group cannot use an HTML fieldset. */}
          <svg
            ref={svg}
            viewBox={`0 0 ${maxX} ${maxY}`}
            style={{
              width: `${zoom * 100}%`,
              minWidth: zoom < 1 ? '100%' : undefined,
              touchAction: drawing ? 'none' : 'pan-y',
            }}
            className="pz-board__canvas"
            aria-label="Quadro de ideias. Selecione um registro para editar. Você também pode usar Ver lista."
            role="group"
            onPointerDown={down}
            onPointerMove={moving}
            onPointerUp={(e) => end(e)}
            onPointerCancel={(e) => end(e, true)}
          >
            <title>Quadro de ideias</title>
            {doc.links.map((link) => {
              const from = doc.nodes.find((n) => n.id === link.from),
                to = doc.nodes.find((n) => n.id === link.to)
              return from && to ? (
                <g key={link.id} className="pz-board__link">
                  <path d={`M${from.x + 100},${from.y + 70} L${to.x + 100},${to.y + 70}`} />
                  <text x={(from.x + to.x) / 2 + 100} y={(from.y + to.y) / 2 + 65}>
                    {link.label}
                  </text>
                </g>
              ) : null
            })}
            {[...nodes]
              .sort((a, b) => Number(b.kind === 'group') - Number(a.kind === 'group'))
              .map((node) => {
                const position = offset?.id === node.id ? offset : node
                const picture = art.get(node.id)
                const comPapel = papeis && node.kind !== 'group' && node.kind !== 'drawing'
                return (
                  // biome-ignore lint/a11y/useSemanticElements: native SVG nodes need button semantics; an HTML button is invalid here.
                  <g
                    key={node.id}
                    data-node-id={node.id}
                    className={`pz-board__node${selection === node.id ? ' pz-board__node--selected' : ''}${node.kind === 'group' ? ' pz-board__node--group' : ''}`}
                    data-role={comPapel ? node.role : undefined}
                    data-resolved={comPapel && node.resolved ? 'true' : undefined}
                    transform={`translate(${position.x} ${position.y})`}
                    tabIndex={0}
                    role="button"
                    aria-label={
                      (comPapel
                        ? `${PAPEL[node.role]}${node.role === 'question' && node.resolved ? ' resolvida' : ''}: `
                        : '') +
                      (node.text ||
                        picture?.name ||
                        {
                          drawing: 'Desenho',
                          image: 'Imagem',
                          group: 'Grupo',
                          text: 'Ideia sem texto',
                        }[node.kind])
                    }
                    aria-pressed={selection === node.id}
                    onClick={() => {
                      if (!drawing) onSelect(node.id)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onSelect(node.id)
                      }
                    }}
                  >
                    {node.kind === 'drawing' ? (
                      <>
                        <rect
                          x={Math.min(...node.strokes.flat().map((p) => p.x)) - 8}
                          y={Math.min(...node.strokes.flat().map((p) => p.y)) - 8}
                          width={Math.max(
                            24,
                            Math.max(...node.strokes.flat().map((p) => p.x)) -
                              Math.min(...node.strokes.flat().map((p) => p.x)) +
                              16,
                          )}
                          height={Math.max(
                            24,
                            Math.max(...node.strokes.flat().map((p) => p.y)) -
                              Math.min(...node.strokes.flat().map((p) => p.y)) +
                              16,
                          )}
                          className="pz-board__draw-hit"
                        />
                        {node.strokes.map((stroke, i) => (
                          <path
                            // biome-ignore lint/suspicious/noArrayIndexKey: immutable drawing strokes have no component state.
                            key={`${node.id}-${i}`}
                            d={path(stroke)}
                            className="pz-board__stroke"
                          />
                        ))}
                      </>
                    ) : (
                      <>
                        <rect width="230" height={node.kind === 'image' ? 200 : 150} rx="24" />
                        {node.kind === 'image' && node.image ? (
                          <image
                            href={node.image}
                            x="10"
                            y="10"
                            width="210"
                            height="145"
                            preserveAspectRatio="xMidYMid meet"
                          />
                        ) : null}
                        {picture ? (
                          <image
                            href={picture.url}
                            x="12"
                            y="18"
                            width="82"
                            height="90"
                            preserveAspectRatio="xMidYMid meet"
                          />
                        ) : null}
                        <foreignObject
                          x={picture ? 104 : 18}
                          y={node.kind === 'image' ? 158 : 16}
                          width={picture ? 112 : 194}
                          height={node.kind === 'image' ? 28 : 100}
                          pointerEvents="none"
                        >
                          {comPapel && node.kind === 'text' ? (
                            <span className="pz-board__papel" aria-hidden>
                              {PAPEL[node.role]}
                              {node.role === 'question' && node.resolved ? ' · resolvida' : ''}
                            </span>
                          ) : null}
                          <p
                            className="pz-board__node-text"
                            style={node.kind === 'image' ? { WebkitLineClamp: 1 } : undefined}
                          >
                            {node.text ||
                              picture?.name ||
                              {
                                group: 'Meu grupo',
                                text: 'Sua ideia aqui',
                                image: 'Imagem',
                                drawing: 'Desenho',
                              }[node.kind]}
                          </p>
                        </foreignObject>
                        <text className="pz-board__labels" x="18" y="130">
                          {node.labels
                            .filter((label) => label !== picture?.label)
                            .join(' · ')
                            .slice(0, 28)}
                        </text>
                      </>
                    )}
                  </g>
                )
              })}
            {trace.length ? <path d={path(trace)} className="pz-board__stroke" /> : null}
          </svg>
          {papeis ? (
            <ul className="pz-board__legenda" aria-label="Tipos de registro">
              {(Object.keys(PAPEL) as PensaBoardNode['role'][]).map((papel) => (
                <li key={papel} data-role={papel}>
                  <span className="pz-board__legenda-cor" aria-hidden />
                  {PAPEL[papel]}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  )
}
function path(points: { x: number; y: number }[]) {
  return (
    points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') +
    (points.length === 1 ? `l0.1 0.1` : '')
  )
}
