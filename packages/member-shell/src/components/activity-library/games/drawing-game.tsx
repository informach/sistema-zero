'use client'

import {
  FAISCA_DRAW_HEIGHT,
  FAISCA_DRAW_REACH,
  FAISCA_DRAW_STROKES_MAX,
  FAISCA_DRAW_WIDTH,
  faiscaNearestItem,
  faiscaPictureIsFeminine,
  faiscaPicturePlural,
  faiscaPointInStroke,
} from '@sistemazero/core/activity-games'
import { Check, CircleDashed, Eraser, Undo2 } from 'lucide-react'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  AnswerCards,
  type FaiscaGameProps,
  FaiscaPictureIcon,
  GameButton,
  PICTURE_NAMES,
} from './faisca-game-kit'
import { bichinhoPerto, crescerTraco, foiSoUmToque, type Traco } from './traco'

type Point = [number, number]

const clampPoint = ([x, y]: readonly number[]): Point => [
  Math.max(0, Math.min(FAISCA_DRAW_WIDTH, Math.round(x ?? 0))),
  Math.max(0, Math.min(FAISCA_DRAW_HEIGHT, Math.round(y ?? 0))),
]

/** Rodinha em volta das figuras escolhidas por toque: o contorno convexo, com folga. */
export function loopAroundPoints(points: readonly Point[]): Point[] {
  const around = points.flatMap(([x, y]) =>
    Array.from({ length: 10 }, (_, index) => {
      const angle = (index * Math.PI) / 5
      return clampPoint([x + 48 * Math.cos(angle), y + 48 * Math.sin(angle)])
    }),
  )
  const sorted = [...around].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: Point[]) => {
    const hull: Point[] = []
    for (const point of list) {
      while (
        hull.length >= 2 &&
        cross(hull[hull.length - 2] as Point, hull[hull.length - 1] as Point, point) <= 0
      )
        hull.pop()
      hull.push(point)
    }
    hull.pop()
    return hull
  }
  return [...half(sorted), ...half([...sorted].reverse())]
}

/** Os botões da folha têm 56 px no dedo também quando o palco encolhe (`--fg-escala`). */
const ALVO_56 =
  'min-h-[max(56px,calc(56px/var(--fg-escala,1)))] min-w-[max(56px,calc(56px/var(--fg-escala,1)))]'

/**
 * No celular em pé a folha fica de pé (600 × 1000): as figuras dobram de tamanho na tela e viram
 * alvos de toque grandes. Só a TELA troca x e y; o traço guardado segue na folha deitada.
 */
const UPRIGHT_QUERY = '(max-width: 699px) and (orientation: portrait)'
function useUpright() {
  const [upright, setUpright] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.(UPRIGHT_QUERY)
    if (!query) return
    const update = () => setUpright(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return upright
}

export function DesenhoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaGameProps<'desenho'>) {
  const svg = useRef<SVGSVGElement>(null)
  const upright = useUpright()
  /** Da folha para a tela e de volta (trocar x e y é a própria volta). */
  const shown = ([x, y]: readonly [number, number]): Point => (upright ? [y, x] : [x, y])
  const viewWidth = upright ? FAISCA_DRAW_HEIGHT : FAISCA_DRAW_WIDTH
  const viewHeight = upright ? FAISCA_DRAW_WIDTH : FAISCA_DRAW_HEIGHT
  /**
   * O traço na mão mora na ref: entre um desenho da tela e outro chegam vários pontos, e pelo estado
   * os do dedo rápido se perdiam. O estado só mostra.
   */
  const gesto = useRef<{ dedo: number; traco: Traco } | null>(null)
  const [drawing, setDrawing] = useState<Traco | null>(null)
  const [chosen, setChosen] = useState<string[]>([])
  /** Depois do Conferir, a pergunta de quantas sobraram fica na tela. */
  const [showed, setShowed] = useState(false)
  const groups = config.rule.kind === 'grupos'
  const rule = config.rule

  const toView = (event: Readonly<{ clientX: number; clientY: number }>): Point => {
    const box = svg.current?.getBoundingClientRect()
    if (!box || box.width === 0) return [0, 0]
    return clampPoint(
      shown([
        ((event.clientX - box.left) / box.width) * viewWidth,
        ((event.clientY - box.top) / box.height) * viewHeight,
      ]),
    )
  }
  const inside = (stroke: readonly (readonly [number, number])[]) =>
    config.items.filter((item) => faiscaPointInStroke([item.x, item.y], stroke))
  const pairEnds = (stroke: readonly (readonly [number, number])[]) => {
    const first = stroke[0]
    const last = stroke[stroke.length - 1]
    if (!first || !last) return null
    const a = config.items[faiscaNearestItem(first, config.items, FAISCA_DRAW_REACH)]
    const b = config.items[faiscaNearestItem(last, config.items, FAISCA_DRAW_REACH)]
    return a && b && a.picture !== b.picture ? ([a, b] as const) : null
  }
  /** Os pares já ligados (cada bichinho num par só), como a conferência conta. */
  const linked = (strokes: readonly (readonly (readonly [number, number])[])[]) => {
    const used = new Set<string>()
    let pairs = 0
    for (const stroke of strokes) {
      const ends = pairEnds(stroke)
      if (!ends || used.has(ends[0].id) || used.has(ends[1].id)) continue
      used.add(ends[0].id)
      used.add(ends[1].id)
      pairs++
    }
    return { used, pairs }
  }
  /** O que falta para a rodinha, com o nome da figura e o tamanho do grupo. */
  const daRodinha = config.items[0]?.picture ?? 'estrela'
  const quantasNaRodinha =
    rule.kind === 'grupos' && rule.size === 2
      ? faiscaPictureIsFeminine(daRodinha)
        ? 'duas'
        : 'dois'
      : 'três'
  const faltaRodinha = `Falta fazer uma rodinha. Toque em ${quantasNaRodinha} ${faiscaPicturePlural(daRodinha)}.`
  const countOf = (picture: string) =>
    config.items.filter((item) => item.picture === picture).length
  const fewer = rule.kind === 'pares' && countOf(rule.from) > countOf(rule.to) ? 'to' : 'from'
  const expectedPairs = rule.kind === 'pares' ? Math.min(countOf(rule.from), countOf(rule.to)) : 0
  const pairsNow = rule.kind === 'pares' ? linked(play.strokes).pairs : 0
  const um = (picture: string) => (faiscaPictureIsFeminine(picture) ? 'uma' : 'um')
  const PAIR_WORDS = ['Um par!', 'Dois pares!', 'Três pares!', 'Quatro pares!', 'Cinco pares!']
  const ligar = (stroke: Traco) => {
    if (rule.kind !== 'pares') return
    // Como no canvas: cada linha é conferida ao levantar o dedo; a errada não fica.
    const first = stroke[0]
    const last = stroke[stroke.length - 1]
    const a = first ? bichinhoPerto(first, config.items) : null
    const b = last ? bichinhoPerto(last, config.items) : null
    if (!a || !b || a.id === b.id) {
      onSay('Comece num bichinho e termine no outro.')
      return
    }
    if (a.picture === b.picture) {
      const other = a.picture === rule.from ? rule.to : rule.from
      onSay(
        a.picture === rule[fewer]
          ? `Ligue ${um(a.picture)} ${PICTURE_NAMES[a.picture]} a ${um(other)} ${PICTURE_NAMES[other]}.`
          : `Ligue ${um(a.picture)} ${PICTURE_NAMES[a.picture]} a ${um(other)} ${PICTURE_NAMES[other]}, não a outro ${PICTURE_NAMES[a.picture]}.`,
      )
      return
    }
    const before = linked(play.strokes)
    if (before.used.has(a.id) || before.used.has(b.id)) {
      onSay('Esse já tem par! Escolha outro.')
      return
    }
    // As pontas se prendem ao meio dos dois bichinhos: nada solto na tela nem para o servidor.
    const presa = [clampPoint([a.x, a.y]), ...stroke.slice(1, -1), clampPoint([b.x, b.y])]
    onPlay({ ...play, strokes: [...play.strokes, presa] })
    const pairs = before.pairs + 1
    const few = rule[fewer]
    onSay(
      pairs >= expectedPairs
        ? `Tod${faiscaPictureIsFeminine(few) ? 'as as' : 'os os'} ${faiscaPicturePlural(few)} têm par. Sobrou alguém? Então, quem tem mais?`
        : (PAIR_WORDS[pairs - 1] ?? `${pairs} pares!`),
    )
  }
  const cercar = (stroke: Traco) => {
    if (rule.kind !== 'grupos') return
    const dentro = inside(stroke)
    const [figura] = config.items
    if (dentro.length === 0 && figura) {
      const f = faiscaPictureIsFeminine(figura.picture)
      onSay(`Passe o dedo em volta d${f ? 'as' : 'os'} ${faiscaPicturePlural(figura.picture)}.`)
      return
    }
    onPlay({ ...play, strokes: [...play.strokes, stroke] })
    onSay(
      dentro.length === rule.size
        ? `Isso, uma rodinha com ${dentro.length}!`
        : `Essa rodinha tem ${dentro.length}. As rodinhas são de ${rule.size}!`,
    )
  }
  const addStroke = (stroke: Traco) => {
    if (play.strokes.length >= FAISCA_DRAW_STROKES_MAX) {
      onSay('Já tem traço demais. Apague um pouco.')
      return
    }
    if (groups) cercar(stroke)
    else ligar(stroke)
  }
  const tapItem = (id: string) => {
    if (disabled) return
    if (groups) {
      setChosen(chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id])
      return
    }
    const next = chosen.includes(id) ? [] : [...chosen, id]
    if (next.length === 2) {
      const [a, b] = next.map((value) => config.items.find((item) => item.id === value))
      if (a && b) addStroke([clampPoint([a.x, a.y]), clampPoint([b.x, b.y])])
      setChosen([])
      return
    }
    setChosen(next)
  }
  const soltar = (event: PointerEvent, cancelado = false) => {
    const atual = gesto.current
    if (!atual || atual.dedo !== event.pointerId) return
    gesto.current = null
    setDrawing(null)
    if (disabled) return
    // Cancelado (o aparelho tomou o toque): o ponto do aviso não é o do dedo.
    const traco = cancelado ? atual.traco : crescerTraco(atual.traco, toView(event))
    const [inicio] = traco
    if (inicio && foiSoUmToque(traco)) {
      const tocado = cancelado ? null : bichinhoPerto(inicio, config.items)
      if (tocado) tapItem(tocado.id)
      return
    }
    setChosen([])
    addStroke(traco)
  }
  /** Quem a linha na mão já pegou: o do começo e, chegando perto, o do fim. */
  const acesos = new Set<string>()
  if (!groups && drawing) {
    const pontas = [drawing[0], drawing[drawing.length - 1]]
    for (const ponta of pontas) {
      const item = ponta ? bichinhoPerto(ponta, config.items) : null
      if (item) acesos.add(item.id)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full flex-col items-center justify-center gap-4 landscape:flex-row">
        <svg
          ref={svg}
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className={cn(
            'touch-none rounded-3xl bg-white shadow-inner',
            'w-full max-w-3xl landscape:w-auto landscape:min-w-0 landscape:flex-1',
          )}
          role="img"
          aria-label={groups ? 'Folha para fazer rodinhas' : 'Folha para ligar os pares'}
          onPointerDown={(event) => {
            if (disabled || event.button !== 0) return
            // Com uma linha na mão, a palma ou outro dedo que encosta não mexe nela.
            if (gesto.current && !foiSoUmToque(gesto.current.traco)) return
            event.currentTarget.setPointerCapture?.(event.pointerId)
            const traco = [toView(event)]
            gesto.current = { dedo: event.pointerId, traco }
            setDrawing(traco)
          }}
          onPointerMove={(event) => {
            const atual = gesto.current
            if (!atual || atual.dedo !== event.pointerId) return
            // O dedo rápido junta vários pontos num aviso só.
            const juntos = event.nativeEvent.getCoalescedEvents?.() ?? []
            for (const ponto of juntos.length ? juntos : [event])
              atual.traco = crescerTraco(atual.traco, toView(ponto))
            setDrawing(atual.traco)
          }}
          onPointerUp={(event) => soltar(event)}
          onPointerCancel={(event) => soltar(event, true)}
        >
          {play.strokes.map((stroke, index) => {
            const good = groups
              ? rule.kind === 'grupos' && inside(stroke).length === rule.size
              : pairEnds(stroke) !== null
            const points = stroke.map((point) => shown(point).join(',')).join(' ')
            return groups ? (
              <polygon
                // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade do traço
                key={index}
                points={points}
                fill={good ? 'rgb(34 197 94 / 0.12)' : 'rgb(244 63 94 / 0.12)'}
                stroke={good ? '#16a34a' : '#e11d48'}
                strokeWidth={8}
                strokeLinejoin="round"
              />
            ) : (
              <polyline
                // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade do traço
                key={index}
                points={points}
                fill="none"
                stroke={good ? '#2563eb' : '#e11d48'}
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )
          })}
          {drawing ? (
            <polyline
              points={drawing.map((point) => shown(point).join(',')).join(' ')}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={8}
              strokeLinecap="round"
            />
          ) : null}
          {config.items.map((item) => {
            const [x, y] = shown([item.x, item.y])
            return (
              // 112 unidades: no celular (pista de ~300px) a figura ainda fica grande para tocar.
              // As figuras do catálogo ficam a 120 unidades ou mais umas das outras.
              <foreignObject
                key={item.id}
                x={x - 56}
                y={y - 56}
                width={112}
                height={112}
                className="overflow-visible"
              >
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`${PICTURE_NAMES[item.picture]}${chosen.includes(item.id) ? ', escolhido' : ''}`}
                  aria-pressed={chosen.includes(item.id)}
                  data-fg-alvo={acesos.has(item.id) || undefined}
                  // O dedo e o mouse já foram atendidos pela folha; aqui, o teclado e o leitor de tela.
                  onClick={(event) => {
                    if (event.detail === 0) tapItem(item.id)
                  }}
                  className={cn(
                    'flex size-[112px] select-none items-center justify-center rounded-full',
                    (chosen.includes(item.id) || acesos.has(item.id)) && 'bg-amber-200',
                    marks.has(item.id) && 'fg-wrong bg-rose-200',
                  )}
                >
                  <FaiscaPictureIcon picture={item.picture} className="size-[84px]" />
                </button>
              </foreignObject>
            )
          })}
        </svg>
        {/* Com a tela deitada os botões ficam ao lado da folha: embaixo, eles tiravam altura da folha e tudo
            encolhia no tablet. */}
        <div className="flex shrink-0 flex-wrap justify-center gap-3 landscape:flex-col landscape:flex-nowrap">
          {groups ? (
            <GameButton
              label="Fazer uma rodinha em volta das escolhidas"
              tone="green"
              className={ALVO_56}
              disabled={disabled}
              onClick={() => {
                if (chosen.length === 0) return onSay(faltaRodinha)
                const points = chosen
                  .map((id) => config.items.find((item) => item.id === id))
                  .flatMap((item) => (item ? [[item.x, item.y] as Point] : []))
                addStroke(loopAroundPoints(points))
                setChosen([])
              }}
            >
              <CircleDashed className="size-7" aria-hidden="true" />
            </GameButton>
          ) : null}
          <GameButton
            label="Apagar o último traço"
            tone="amber"
            className={ALVO_56}
            disabled={disabled || play.strokes.length === 0}
            onClick={() => onPlay({ ...play, strokes: play.strokes.slice(0, -1) })}
          >
            <Undo2 className="size-7" aria-hidden="true" />
          </GameButton>
          <GameButton
            label="Apagar tudo"
            tone="rose"
            className={ALVO_56}
            disabled={disabled || play.strokes.length === 0}
            onClick={() => onPlay({ ...play, strokes: [] })}
          >
            <Eraser className="size-7" aria-hidden="true" />
          </GameButton>
          {groups && mode === 'play' ? (
            <GameButton
              label="Conferir"
              tone="green"
              disabled={disabled}
              onClick={() => {
                if (play.strokes.length === 0) return onSay(faltaRodinha)
                setShowed(true)
                ;(onDecide ?? onPlay)(play)
              }}
              className={cn(ALVO_56, 'px-6 text-xl')}
            >
              <Check className="size-7" aria-hidden="true" /> Conferir
            </GameButton>
          ) : null}
        </div>
      </div>
      {rule.kind === 'grupos' &&
      rule.askRemainder &&
      rule.options &&
      (showed || play.remainder !== null || marks.has('pergunta-sobra')) ? (
        <AnswerCards
          options={rule.options}
          value={play.remainder}
          disabled={disabled}
          marks={marks}
          label="Quantas ficaram fora das rodinhas?"
          onPick={(remainder) => onPlay({ ...play, remainder })}
        />
      ) : null}
      {rule.kind === 'pares' && (pairsNow >= expectedPairs || play.more !== null) ? (
        <div className="flex gap-4" role="group" aria-label="Quem tem mais?">
          {[rule.from, rule.to].map((picture) => (
            <button
              key={picture}
              type="button"
              disabled={disabled}
              aria-label={`Tem mais ${PICTURE_NAMES[picture]}s`}
              aria-pressed={play.more === picture}
              onClick={() => onPlay({ ...play, more: picture })}
              className={cn(
                'flex size-24 items-center justify-center rounded-3xl border-4 border-white bg-white shadow-[0_5px_0_var(--sz-card-step)]',
                play.more === picture && 'ring-4 ring-sky-400',
                marks.has(`mais-${picture}`) && 'fg-wrong ring-rose-400',
              )}
            >
              <FaiscaPictureIcon picture={picture} className="size-14" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
