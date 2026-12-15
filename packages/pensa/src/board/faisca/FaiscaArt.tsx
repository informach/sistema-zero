/**
 * As figuras do quadro da Faísca (canvas "Pensa Faísca"): a figura pronta (o SVG da Cena Viva), o
 * desenho (os traços guardados, numa folha branca), o desenho do Pinta e a ação (a figura do bloco
 * na cor da gaveta: sozinha num círculo grande ou como selo ao lado de quem faz). Tudo decorativo:
 * quem dá nome é o botão em volta. O tamanho vem do CSS (a caixa em volta).
 */
import { svgDataUrl } from '@sistemazero/core/cena-art'
import { ActionGlyph, actionInk } from './FaiscaUi'
import {
  type FaiscaFigure,
  type FaiscaItem,
  type FaiscaPoint,
  faiscaAction,
  faiscaFigure,
} from './model'

export function FigureArt({
  figure,
  className = '',
}: {
  figure: FaiscaFigure
  className?: string
}) {
  return (
    <img
      className={`pz-fx-art__img ${className}`}
      src={svgDataUrl(figure.svg)}
      alt=""
      draggable={false}
    />
  )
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

export function strokePath(stroke: readonly FaiscaPoint[]): string {
  if (stroke.length === 1) {
    const p = stroke[0] as FaiscaPoint
    return `M${p.x} ${p.y}l0.1 0.1`
  }
  return stroke.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')
}

/** O desenho guardado, na folha branca, enquadrado nos traços. */
export function DrawingArt({
  strokes,
  className = '',
}: {
  strokes: FaiscaPoint[][]
  className?: string
}) {
  const box = bounds(strokes)
  const pad = Math.max(box.w, box.h) * 0.12 + 6
  // A folha do canvas (640 × 400): o desenho no meio, a folha no formato da de desenhar.
  const w = Math.max(box.w + pad * 2, (box.h + pad * 2) * 1.6)
  const h = w / 1.6
  const x = box.x + box.w / 2 - w / 2
  const y = box.y + box.h / 2 - h / 2
  return (
    <svg
      className={`pz-fx-art__draw ${className}`}
      viewBox={`${x} ${y} ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      {strokes.map((stroke, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem no fim
          key={i}
          d={strokePath(stroke)}
          fill="none"
          stroke="currentColor"
          strokeWidth={Math.max(8, w / 55)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

/** O desenho do Pinta ("Meus desenhos"): a miniatura guardada no quadro. */
export function PintaArt({ image }: { image: string }) {
  return <img className="pz-fx-art__img pz-fx-art__pinta" src={image} alt="" draggable={false} />
}

/** A figura de quem (ou do que) está no lugar, sem a ação. */
function PlainArt({ item }: { item: FaiscaItem }) {
  const figure = faiscaFigure(item.figure)
  if (figure) return <FigureArt figure={figure} />
  if (item.image) return <PintaArt image={item.image} />
  if (item.strokes) return <DrawingArt strokes={item.strokes} />
  return null
}

/**
 * A figura de um lugar. A ação com quem faz mostra quem e o selo da ação no canto; a ação sem
 * quem, o círculo grande na cor da gaveta.
 */
export function ItemArt({
  item,
  who,
  big = false,
}: {
  item: FaiscaItem
  who: FaiscaItem | null
  /** O tamanho de "Ver minha história" (círculo de 180 e selo de 96). */
  big?: boolean
}) {
  const action = faiscaAction(item.action)
  const box = big ? 'pz-fx-art pz-fx-art--big' : 'pz-fx-art'
  if (action) {
    const actor = who && (who.figure || who.image || who.strokes) ? who : null
    return (
      <span className={box} style={actionInk(action)}>
        {actor ? (
          <>
            <PlainArt item={actor} />
            <span className="pz-fx-art__badge">
              <ActionGlyph action={action} size={big ? 56 : 30} />
            </span>
          </>
        ) : (
          <span className="pz-fx-art__act">
            <ActionGlyph action={action} size={big ? 100 : 56} />
          </span>
        )}
      </span>
    )
  }
  return (
    <span className={box}>
      <PlainArt item={item} />
    </span>
  )
}

/** A figura pequena do recado "Apagou …". */
export function MiniArt({ item }: { item: FaiscaItem }) {
  const action = faiscaAction(item.action)
  if (action)
    return (
      <span className="pz-fx-art__mini-act" style={actionInk(action)}>
        <ActionGlyph action={action} size={30} />
      </span>
    )
  return (
    <span className="pz-fx-art pz-fx-art--mini">
      <PlainArt item={item} />
    </span>
  )
}
