'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { cn } from '../../../../lib/cn'
import { Encolhe } from '../av-a-pecas'
import { useFaiscaDrag } from '../faisca-game-kit'
import { M5_COR, M5_NUNITO, M5_TEXTO, QuadroM5 } from './m5-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E18 · O maior número possível (protótipo `E18-MaiorNumero`). Três cartas de algarismo na
 * bandeja e duas casas, Dezena e Unidade. Arrastar a carta para a casa, ou tocar nela (vai para a
 * primeira casa livre; tocar na carta da casa devolve). Conferir. Na rodada 1, depois de acertar,
 * o quadro “Todos os números possíveis” mostra que nenhum passa do maior.
 */

type Config = FaiscaGameConfigOf<'algarismos'>

/** O maior ou o menor número de dois algarismos com as cartas (sem zero na frente). */
function extremo(cards: readonly number[], goal: 'maior' | 'menor'): number {
  const sorted = [...cards].sort((a, b) => (goal === 'maior' ? b - a : a - b))
  const tens = sorted.find((value) => value !== 0) ?? 0
  const rest = [...sorted]
  rest.splice(rest.indexOf(tens), 1)
  return tens * 10 + (rest[0] ?? 0)
}

/** Todos os números de dois algarismos (sem zero na frente), do melhor para o pior. */
function todosOsNumeros(cards: readonly number[], goal: 'maior' | 'menor'): number[] {
  const all = cards.flatMap((tens, i) =>
    tens === 0 ? [] : cards.filter((_, j) => j !== i).map((units) => tens * 10 + units),
  )
  return [...new Set(all)].sort((a, b) => (goal === 'maior' ? b - a : a - b))
}

const CASA = ['Dezena', 'Unidade'] as const
const CARTA_L = 150
const CARTA_A = 180
const CASA_L = 200
const CASA_A = 230
const BANDEJA_L = 520
const BANDEJA_A = 226

export function AlgarismosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'algarismos'>) {
  const toy = mode === 'toy'
  const places = play.places
  const ondeEsta = (card: number) => places.indexOf(card)
  const drag = useFaiscaDrag((item, target) => {
    const card = Number(item.replace('carta-', ''))
    if (target === 'bandeja') return devolver(card)
    if (target === 'casa-0' || target === 'casa-1') colocar(card, target === 'casa-0' ? 0 : 1)
  })

  const mudar = (next: readonly [number | null, number | null]) => {
    onPlay({ ...play, places: next })
    const [d, u] = next
    if (!toy || d === null || u === null) return
    // O brinquedo do cartão não confere: o Zappy só comenta o número formado.
    const tens = config.cards[d] ?? 0
    const n = tens * 10 + (config.cards[u] ?? 0)
    const melhor = extremo(config.cards, config.goal)
    const goal = config.goal
    if (tens === 0) onSay('Zero na frente não faz número de dois algarismos.')
    else if (n === melhor) onSay(`${n} é o ${goal}! Volte ao cartão e escolha.`)
    else if (tens === Math.floor(melhor / 10))
      onSay(`Você formou ${n}. Quase! Nas unidades, ponha a ${goal} que sobrou.`)
    else
      onSay(
        goal === 'maior'
          ? `Você formou ${n}. Dá para ser maior? A maior carta vai nas dezenas.`
          : `Você formou ${n}. Dá para ser menor: nas dezenas, a menor carta que não é zero.`,
      )
  }
  const colocar = (card: number, casa: 0 | 1) => {
    if (disabled) return
    const next: [number | null, number | null] = [
      places[0] === card ? null : places[0],
      places[1] === card ? null : places[1],
    ]
    next[casa] = card
    mudar(next)
  }
  const devolver = (card: number) => {
    if (disabled) return
    const k = ondeEsta(card)
    if (k < 0) return
    onPlay({ ...play, places: [k === 0 ? null : places[0], k === 1 ? null : places[1]] })
  }
  const toque = (card: number) => {
    if (disabled) return
    if (ondeEsta(card) >= 0) return devolver(card)
    const livre = places.indexOf(null)
    if (livre < 0) {
      onSay('As duas casas estão cheias. Toque numa carta da casa para devolver.')
      return
    }
    colocar(card, livre === 0 ? 0 : 1)
  }

  const carta = (card: number) => {
    const value = config.cards[card] ?? 0
    const k = ondeEsta(card)
    const bound = drag.bind(`carta-${card}`, disabled)
    return (
      <button
        key={card}
        type="button"
        aria-label={`Carta ${value}${k === 0 ? ', na dezena' : k === 1 ? ', na unidade' : ''}`}
        disabled={disabled}
        onPointerDown={bound.onPointerDown}
        onPointerMove={bound.onPointerMove}
        onPointerUp={bound.onPointerUp}
        onPointerCancel={bound.onPointerCancel}
        onClick={drag.tap(() => toque(card))}
        className="fg-card flex items-center justify-center rounded-3xl border-0 bg-white p-0"
        style={{
          ...M5_TEXTO,
          width: CARTA_L,
          height: CARTA_A,
          fontSize: 110,
          lineHeight: 1,
          color: M5_COR.funda,
          touchAction: 'none',
          cursor: disabled ? 'default' : 'grab',
          boxShadow:
            k >= 0
              ? `0 0 0 4px ${M5_COR.ilha}, 0 7px 0 4px ${M5_COR.escura}`
              : `0 0 0 3px ${M5_COR.borda}, 0 7px 0 3px ${M5_COR.bordaFundo}`,
          ...bound.style,
        }}
      >
        {value}
      </button>
    )
  }

  const formado =
    places[0] !== null && places[1] !== null
      ? (config.cards[places[0]] ?? 0) * 10 + (config.cards[places[1]] ?? 0)
      : null
  const verQuadro =
    Boolean(config.showAll) &&
    disabled &&
    mode === 'play' &&
    formado !== null &&
    formado === extremo(config.cards, config.goal)
  const forte = config.goal === 'maior' ? 'MAIOR' : 'MENOR'

  return (
    <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-4">
      <p className="m-0 w-[270px] max-w-full pt-6" style={{ ...M5_TEXTO, fontSize: 34 }}>
        <span style={{ color: M5_COR.tinta }}>Forme o </span>
        <b style={{ color: M5_COR.ilha }}>{forte}</b>
        <span style={{ color: M5_COR.tinta }}>
          {' '}
          {config.stage === 'objeto' ? 'número com duas cartas.' : 'número de dois algarismos.'}
        </span>
      </p>
      <Encolhe largura={BANDEJA_L} altura={36 + CASA_A + 28 + BANDEJA_A}>
        <div className="flex flex-col items-center" style={{ width: BANDEJA_L }}>
          <div className="flex gap-[30px]">
            {CASA.map((nome, k) => {
              const card = places[k] ?? null
              const errado = marks.has(`casa-${k}`)
              return (
                <div key={nome} className="flex flex-col items-center">
                  <span
                    style={{
                      ...M5_TEXTO,
                      height: 36,
                      fontSize: 26,
                      lineHeight: '36px',
                      color: M5_COR.funda,
                    }}
                  >
                    {nome}
                  </span>
                  <div
                    data-fg-drop={`casa-${k}`}
                    role="group"
                    aria-label={`Casa da ${nome.toLowerCase()}${card === null ? ', vazia' : `: ${config.cards[card]}`}`}
                    className={cn(
                      'grid place-items-center rounded-[28px] box-border',
                      errado && 'fg-wrong',
                    )}
                    style={{
                      width: CASA_L,
                      height: CASA_A,
                      border: `5px dashed ${errado ? M5_COR.vermelho : M5_COR.ilha}`,
                      background: errado ? M5_COR.vermelhoClaro : '#fff',
                    }}
                  >
                    {card === null ? (
                      <span
                        aria-hidden="true"
                        style={{ ...M5_TEXTO, fontSize: 90, color: M5_COR.apagada }}
                      >
                        {nome.charAt(0)}
                      </span>
                    ) : (
                      carta(card)
                    )}
                  </div>
                </div>
              )
            })}
          </div>
          <div
            data-fg-drop="bandeja"
            className="relative mt-7 rounded-[28px]"
            style={{
              width: BANDEJA_L,
              height: BANDEJA_A,
              background: M5_COR.apagada,
              boxShadow: `inset 0 0 0 4px ${M5_COR.linha}`,
            }}
          >
            {config.cards.map((_, card) =>
              ondeEsta(card) >= 0 ? null : (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a carta é a posição na bandeja
                  key={card}
                  className="absolute"
                  style={{ left: 22 + card * 166, top: 22 }}
                >
                  {carta(card)}
                </span>
              ),
            )}
          </div>
        </div>
      </Encolhe>
      {verQuadro ? (
        <div
          className="fg-pop box-border flex flex-col gap-2 rounded-[28px] bg-white px-[18px] py-3.5"
          style={{ width: 248, boxShadow: `0 0 0 4px ${M5_COR.ilha}` }}
        >
          <span
            className="text-center"
            style={{
              fontFamily: M5_NUNITO,
              fontWeight: 900,
              fontSize: 22,
              lineHeight: 1.1,
              color: M5_COR.funda,
            }}
          >
            Todos os números possíveis
          </span>
          {todosOsNumeros(config.cards, config.goal).map((n, i) => (
            <span
              key={n}
              className="flex items-center justify-center gap-2.5 rounded-[18px]"
              style={{
                ...M5_TEXTO,
                height: 62,
                fontSize: 40,
                background: i === 0 ? M5_COR.ilha : M5_COR.clara,
                color: i === 0 ? '#fff' : M5_COR.funda,
              }}
            >
              {n}
              {i === 0 ? (
                <span style={{ fontFamily: M5_NUNITO, fontWeight: 900, fontSize: 18 }}>
                  o {config.goal}
                </span>
              ) : null}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** A figura do cartão: as cartas e a pergunta numa linha. */
export function algarismosCartao(config: Config) {
  if (!config.card) return null
  const lista = config.cards.join(', ').replace(/, (\d)$/, ' e $1')
  const pergunta = `Com as cartas ${lista}, qual é o ${config.goal} número de dois algarismos?`
  const inicio = 552 - (config.cards.length * 150 - 30) / 2
  return (
    <QuadroM5
      label={`${config.cards.length === 3 ? 'Três' : config.cards.length} cartas. ${pergunta}`}
    >
      <text
        x="552"
        y="46"
        textAnchor="middle"
        fontWeight="900"
        fontSize="28"
        fill={M5_COR.tinta}
        style={{ fontFamily: M5_NUNITO }}
      >
        {pergunta}
      </text>
      {config.cards.map((value, i) => (
        <g
          // biome-ignore lint/suspicious/noArrayIndexKey: cartas na ordem
          key={i}
          transform={`translate(${inicio + i * 150} 74)`}
        >
          <rect
            width="120"
            height="150"
            rx="20"
            strokeWidth="4"
            style={{ fill: '#fff', stroke: M5_COR.ilha }}
          />
          <text
            x="60"
            y="112"
            textAnchor="middle"
            fontWeight="800"
            fontSize="96"
            style={{ fontFamily: M5_TEXTO.fontFamily, fill: M5_COR.funda }}
          >
            {value}
          </text>
        </g>
      ))}
    </QuadroM5>
  )
}
