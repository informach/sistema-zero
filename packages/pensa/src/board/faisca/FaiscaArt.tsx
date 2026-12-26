/**
 * As figuras da história da Faísca: a figura pronta, o desenho nos traços guardados, o desenho do
 * Pinta e a ação (a figura do bloco igual do Estúdio, na cor da gaveta). Tudo decorativo: quem dá
 * nome é o botão em volta, e o tamanho é o da caixa em volta.
 */
import { svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import { strokePath } from '@sistemazero/core/pensa/faisca'
import type { CSSProperties } from 'react'
import {
  FAISCA_DRAWERS,
  type FaiscaAction,
  type FaiscaFigure,
  type FaiscaItem,
  type FaiscaPoint,
  faiscaAction,
  faiscaFigure,
} from './model'

export { strokePath }

/** O desenho do bloco, branco, no círculo da cor da gaveta. */
export function ActionArt({ action }: { action: FaiscaAction }) {
  const desenho = `url("${CENA_ICONS[action.icon]}")`
  return (
    <span
      className="pz-acao"
      aria-hidden="true"
      style={{ '--pz-gaveta': FAISCA_DRAWERS[action.drawer].colour } as CSSProperties}
    >
      <i style={{ maskImage: desenho, WebkitMaskImage: desenho }} />
    </span>
  )
}

export function FigureArt({ figure }: { figure: FaiscaFigure }) {
  return <img src={svgDataUrl(figure.svg)} alt="" draggable={false} />
}

function bounds(strokes: FaiscaPoint[][]) {
  const points = strokes.flat()
  if (!points.length) return { x: 0, y: 0, w: 1, h: 1 }
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(1, Math.max(...xs) - x), h: Math.max(1, Math.max(...ys) - y) }
}

/** O desenho guardado, na folha branca, enquadrado nos traços. */
function DrawingArt({ strokes }: { strokes: FaiscaPoint[][] }) {
  const box = bounds(strokes)
  const pad = Math.max(box.w, box.h) * 0.12 + 6
  // O desenho no meio, com a folha no formato da de desenhar (640 × 400).
  const w = Math.max(box.w + pad * 2, (box.h + pad * 2) * 1.6)
  const h = w / 1.6
  const x = box.x + box.w / 2 - w / 2
  const y = box.y + box.h / 2 - h / 2
  return (
    <svg className="pz-folha" viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true">
      {strokes.map((stroke, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem no fim
          key={i}
          className="pz-traco"
          d={strokePath(stroke)}
          strokeWidth={Math.max(8, w / 55)}
        />
      ))}
    </svg>
  )
}

/** A figura de quem (ou do que) está no lugar, sem a ação. */
function PlainArt({ item }: { item: FaiscaItem }) {
  const figure = faiscaFigure(item.figure)
  if (figure) return <FigureArt figure={figure} />
  if (item.image) return <img className="pz-folha" src={item.image} alt="" draggable={false} />
  if (item.strokes) return <DrawingArt strokes={item.strokes} />
  return null
}

/**
 * A figura de um lugar. A ação com quem faz mostra quem e o selo da ação no canto; sem quem, só o
 * círculo dela.
 */
export function ItemArt({ item, who }: { item: FaiscaItem; who: FaiscaItem | null }) {
  const action = faiscaAction(item.action)
  const actor = who && (who.figure || who.image || who.strokes) ? who : null
  return (
    <span className="pz-figura" data-com-quem={(action && actor && '') ?? undefined}>
      {action && !actor ? null : <PlainArt item={(action && actor) || item} />}
      {action ? <ActionArt action={action} /> : null}
    </span>
  )
}
