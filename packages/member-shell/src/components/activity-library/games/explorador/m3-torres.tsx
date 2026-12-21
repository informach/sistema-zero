'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  exploradorTorresSticks,
  exploradorTorresValue,
} from '@sistemazero/core/activity-games/explorador/m3'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  M3_COR,
  M3_SOMBRA_BOTAO,
  M3_TEXTO,
  M3Cartas,
  M3Cena,
  M3FiguraCartao,
  M3Quadro,
  M3Selo,
  M3Tabela,
  m3Extenso,
  m3Maiuscula,
} from './m3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E12 · Padrões que crescem (protótipo `E12-Crescem`). Objeto: as torres 2, 4, 6 e a base da
 * figura 4; os cubos da cesta sobem na torre (tocar, ou arrastar) e tocar na torre tira o de cima;
 * a tabela vai se preenchendo; Conferir (com 7, os cubos novos acendem amarelos). Desenho: as
 * casinhas de palitos 4, 7, 10 e a figura 4 tracejada; cada toque põe ou tira um palito; com a
 * figura pronta, as cartas (a carta decide). Brinquedo do cartão: as figuras de bolinhas em V e
 * “Próxima figura” (+2) até a figura 5; a carta (apoio).
 */

type Config = FaiscaGameConfigOf<'torres'>

export function TorresGame(props: ExploradorGameProps<'torres'>) {
  if (props.config.stage === 'objeto') return <Torres {...props} />
  if (props.config.stage === 'desenho') return <Palitos {...props} />
  return <Bolinhas {...props} />
}

const linhasDaTabela = (config: Config, ultima: string, ate = config.target) =>
  Array.from({ length: ate }, (_, i) => {
    const n = i + 1
    return [
      String(n),
      n === config.target ? ultima : String(exploradorTorresValue(config, n)),
    ] as const
  })

// ── Objeto: torres de cubos ────────────────────────────────────────────────────────────────

const B = 56
const CHAO = 380
const ESPACO = 140

function Torres({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'torres'>) {
  const n = play.count
  const cesta = (config.basket ?? 0) - n
  const novos = marks.has('novos')
  const TX = Array.from(
    { length: config.target },
    (_, t) => 26 + t * ESPACO + (t === config.shown ? 8 : 0),
  )
  const xCesta = (TX[config.target - 1] ?? 0) + 2 * B + 40
  const W = xCesta + 220
  const H = 450
  const anterior = exploradorTorresValue(config, config.shown)

  const por = () => {
    if (cesta <= 0) {
      onSay('A cesta está vazia.')
      return
    }
    onPlay({ ...play, count: n + 1 })
  }
  const tirar = () => {
    if (!n) {
      onSay(`Toque num cubo da cesta para pôr na figura ${config.target}.`)
      return
    }
    onPlay({ ...play, count: n - 1 })
  }
  const drag = useFaiscaDrag((_item, alvo) => {
    if (alvo === 'torre') por()
  })

  /** Os cubos das torres, com as medidas de um dos desenhos (o do canvas ou o em pé). */
  const torres = (tx: readonly number[], b: number, chao: number) => {
    const cubos: ReactNode[] = []
    const torre = (t: number, quantos: number) => {
      const valor =
        t + 1 === config.target ? anterior : exploradorTorresValue(config, t + 1) - config.step
      for (let i = 0; i < quantos; i++) {
        const row = Math.floor(i / 2)
        const novo = novos && i >= valor
        cubos.push(
          <span
            key={`${t}-${i}`}
            aria-hidden="true"
            className={cn(t + 1 === config.target && i === quantos - 1 && 'fg-pop')}
            style={{
              position: 'absolute',
              left: (tx[t] ?? 0) + (i % 2) * b,
              top: chao - (row + 1) * b,
              width: b,
              height: b,
              boxSizing: 'border-box',
              borderRadius: b / 5.6,
              background: novo ? M3_COR.amarelo : M3_COR.ilha,
              boxShadow: `inset 0 -${Math.round(b / 8)}px 0 ${novo ? '#c98d00' : M3_COR.escura}, inset 0 3px 0 rgba(255,255,255,.4)`,
              border: `2px solid ${M3_COR.tinta}`,
              pointerEvents: 'none',
              zIndex: 5,
            }}
          />,
        )
      }
    }
    for (let t = 0; t < config.shown; t++) torre(t, exploradorTorresValue(config, t + 1))
    torre(config.target - 1, n)
    return cubos
  }
  const cubos = torres(TX, B, CHAO)
  const x4 = TX[config.target - 1] ?? 0

  // Em pé (celular): as torres juntas em cima, a cesta embaixo com os cubos grandes.
  const RB = 28
  const RTX = Array.from({ length: config.target }, (_, t) => 11 + t * 76)
  const fileiras = Math.ceil(Math.max(config.basket ?? 0, anterior) / 2)
  const RCHAO = 10 + fileiras * RB
  const rx4 = RTX[config.target - 1] ?? 0
  const retrato = (
    <div
      className="hidden w-full flex-col items-center gap-2 @max-[599px]/m3:flex"
      data-m3-retrato=""
    >
      <M3Quadro largura={310} altura={RCHAO + 48}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 2,
            top: RCHAO,
            width: 306,
            height: 6,
            borderRadius: 3,
            background: M3_COR.apagada,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: rx4 - 4,
            top: RCHAO - RB - 4,
            width: 2 * RB + 8,
            height: RB + 4,
            boxSizing: 'border-box',
            borderRadius: 8,
            border: `3px dashed ${M3_COR.ilha}`,
            background: 'rgba(255,255,255,.6)',
          }}
        />
        <button
          type="button"
          aria-label={`Figura ${config.target} com ${n} cubos. Toque para tirar o de cima.`}
          data-fg-drop="torre"
          disabled={disabled}
          onClick={tirar}
          className="border-0 bg-transparent p-0"
          style={{
            position: 'absolute',
            left: rx4 - 10,
            top: 0,
            width: 2 * RB + 20,
            height: RCHAO + 4,
            zIndex: 6,
          }}
        />
        {torres(RTX, RB, RCHAO)}
        {RTX.map((x, t) => (
          <M3Selo
            key={x}
            size={34}
            cor={t + 1 === config.target ? M3_COR.ilha : M3_COR.funda}
            style={{ position: 'absolute', left: x + RB - 17, top: RCHAO + 10 }}
          >
            {t + 1}
          </M3Selo>
        ))}
      </M3Quadro>
      <div
        data-fg-drop="cesta"
        className="flex w-full flex-wrap content-start justify-center gap-1 rounded-[22px] p-2"
        style={{ minHeight: 108, background: '#e8c48f', boxShadow: 'inset 0 0 0 4px #b98a4a' }}
      >
        {Array.from({ length: cesta }, (_, k) => {
          const bind = drag.bind('cubo', disabled)
          const solto = k === cesta - 1
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: cubos iguais da cesta
              key={k}
              type="button"
              aria-label={`Cubo da cesta. Toque para pôr na figura ${config.target}.`}
              disabled={disabled}
              {...(solto ? bind : {})}
              onClick={drag.tap(por)}
              className="size-11 touch-none border-0 bg-transparent p-0.5"
              style={solto ? bind.style : undefined}
            >
              <span
                style={{
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  boxSizing: 'border-box',
                  borderRadius: 9,
                  background: M3_COR.ilha,
                  boxShadow: `inset 0 -6px 0 ${M3_COR.escura}, inset 0 3px 0 rgba(255,255,255,.4)`,
                  border: `2px solid ${M3_COR.tinta}`,
                }}
              />
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <M3Cena className="flex flex-wrap items-start justify-center gap-4 @max-[599px]/m3:gap-2">
      {retrato}
      <M3Quadro largura={W} altura={H} className="@max-[599px]/m3:hidden">
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 4,
            top: CHAO,
            width: x4 + 2 * B + 22,
            height: 10,
            borderRadius: 5,
            background: M3_COR.apagada,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: x4 - 6,
            top: CHAO - 62,
            width: 2 * B + 12,
            height: 62,
            boxSizing: 'border-box',
            borderRadius: 12,
            border: `3px dashed ${M3_COR.ilha}`,
            background: 'rgba(255,255,255,.6)',
          }}
        />
        <button
          type="button"
          aria-label={`Figura ${config.target} com ${n} cubos. Toque para tirar o de cima.`}
          data-fg-drop="torre"
          disabled={disabled}
          onClick={tirar}
          className="border-0 bg-transparent p-0"
          style={{
            position: 'absolute',
            left: x4 - 18,
            top: 16,
            width: 2 * B + 36,
            height: CHAO - 10,
            zIndex: 6,
          }}
        />
        {cubos}
        {TX.map((x, t) => (
          <M3Selo
            key={x}
            cor={t + 1 === config.target ? M3_COR.ilha : M3_COR.funda}
            style={{ position: 'absolute', left: x + 34, top: CHAO + 16 }}
          >
            {t + 1}
          </M3Selo>
        ))}
        <svg
          aria-hidden="true"
          width="210"
          height="270"
          viewBox="0 0 210 270"
          data-fg-drop="cesta"
          style={{ position: 'absolute', left: xCesta, top: CHAO - 260 }}
        >
          <path
            d="M8 40h194l-16 222H24z"
            fill="#e8c48f"
            stroke="#b98a4a"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path d="M30 40c0-40 150-40 150 0" stroke="#b98a4a" strokeWidth="8" fill="none" />
        </svg>
        {Array.from({ length: cesta }, (_, k) => {
          const bind = drag.bind('cubo', disabled)
          const solto = k === cesta - 1
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: cubos iguais da cesta
              key={k}
              type="button"
              aria-label={`Cubo da cesta. Toque para pôr na figura ${config.target}.`}
              disabled={disabled}
              {...(solto ? bind : {})}
              onClick={drag.tap(por)}
              className="touch-none border-0 bg-transparent p-1"
              style={{
                position: 'absolute',
                left: xCesta + 18 + (k % 3) * 60,
                top: CHAO - 216 + Math.floor(k / 3) * 54,
                width: 58,
                height: 58,
                zIndex: 20,
                ...(solto ? bind.style : {}),
              }}
            >
              <span
                style={{
                  display: 'block',
                  width: 50,
                  height: 50,
                  boxSizing: 'border-box',
                  borderRadius: 9,
                  background: M3_COR.ilha,
                  boxShadow: `inset 0 -7px 0 ${M3_COR.escura}, inset 0 3px 0 rgba(255,255,255,.4)`,
                  border: `2px solid ${M3_COR.tinta}`,
                }}
              />
            </button>
          )
        })}
      </M3Quadro>
      <M3Tabela
        coluna="Cubos"
        linhas={linhasDaTabela(config, n ? String(n) : '?')}
        destaque={config.target - 1}
      />
    </M3Cena>
  )
}

// ── Desenho: casinhas de palitos ───────────────────────────────────────────────────────────

const S = 120

/** As medidas das casinhas: as do canvas e as do celular em pé (310 de largura). */
type GeoPalitos = Readonly<{
  S: number
  X: number
  Y: number
  W: (alvo: number) => number
  grosso: number
  recuo: number
  palito: number
  m: number
  x0: number
  miniY: number
  traco: number
  vao: number
  selo: number
  seloTop: number
  alvoSelo: (X: number, Y: number) => readonly [number, number]
}>
const PALITOS_LARGO: GeoPalitos = {
  S,
  X: 112,
  Y: 196,
  W: (alvo) => 112 + alvo * S + 60,
  grosso: 56,
  recuo: 14,
  palito: 12,
  m: 44,
  x0: 50,
  miniY: 20,
  traco: 6,
  vao: 62,
  selo: 44,
  seloTop: 80,
  alvoSelo: (X, Y) => [X - 92, Y + S / 2 - 22],
}
const PALITOS_RETRATO: GeoPalitos = {
  S: 66,
  X: 23,
  Y: 128,
  W: () => 310,
  grosso: 44,
  recuo: 10,
  palito: 9,
  m: 24,
  x0: 12,
  miniY: 6,
  traco: 4,
  vao: 30,
  selo: 30,
  seloTop: 38,
  alvoSelo: (X) => [X, 80],
}

function Palitos({ config, play, disabled, marks, onPlay }: ExploradorGameProps<'torres'>) {
  const alvo = config.target
  const lugares = exploradorTorresSticks(alvo)
  const pronto = play.sticks.length === lugares.total
  const mexer = (k: number) => {
    const sticks = play.sticks.includes(k)
      ? play.sticks.filter((s) => s !== k)
      : [...play.sticks, k]
    onPlay({ ...play, sticks, answer: null })
  }

  const desenho = (g: GeoPalitos) => {
    const { S: L, X, Y, m } = g
    const W = g.W(alvo)
    const H = Y + L + 50
    // As figuras prontas, pequenas, em cima.
    const mini: ReactNode[] = []
    let x0 = g.x0
    const selos: ReactNode[] = []
    for (let q = 1; q <= config.shown; q++) {
      for (let i = 0; i < q; i++) {
        mini.push(
          <rect
            key={`t${q}-${i}`}
            x={x0 + i * m}
            y={g.miniY}
            width={m + g.traco}
            height={g.traco}
            rx={g.traco / 2}
          />,
        )
        mini.push(
          <rect
            key={`b${q}-${i}`}
            x={x0 + i * m}
            y={g.miniY + m}
            width={m + g.traco}
            height={g.traco}
            rx={g.traco / 2}
          />,
        )
      }
      for (let j = 0; j <= q; j++)
        mini.push(
          <rect
            key={`v${q}-${j}`}
            x={x0 + j * m}
            y={g.miniY}
            width={g.traco}
            height={m + g.traco}
            rx={g.traco / 2}
          />,
        )
      selos.push(
        <M3Selo
          key={q}
          size={g.selo}
          style={{ position: 'absolute', left: x0 + (q * m) / 2 - g.selo / 2 + 3, top: g.seloTop }}
        >
          {q}
        </M3Selo>,
      )
      x0 += q * m + g.vao
    }

    const meio = g.grosso / 2
    const botoes: ReactNode[] = []
    for (let k = 0; k < lugares.total; k++) {
      const on = play.sticks.includes(k)
      const marcado = marks.has(`palito-${k}`)
      const divide = marcado && on
      const falta = marcado && !on
      let caixa: {
        x: number
        y: number
        w: number
        h: number
        sx: number
        sy: number
        sw: number
        sh: number
      }
      if (k >= 2 * alvo) {
        const j = k - 2 * alvo
        caixa = {
          x: X + j * L - meio,
          y: Y + g.recuo,
          w: g.grosso,
          h: L - 2 * g.recuo,
          sx: meio - g.palito / 2,
          sy: -(g.recuo + 6),
          sw: g.palito,
          sh: L + 12,
        }
      } else {
        const embaixo = k >= alvo
        const i = embaixo ? k - alvo : k
        caixa = {
          x: X + i * L + g.recuo,
          y: (embaixo ? Y + L : Y) - meio,
          w: L - 2 * g.recuo,
          h: g.grosso,
          sx: -(g.recuo + 6),
          sy: meio - g.palito / 2,
          sw: L + 12,
          sh: g.palito,
        }
      }
      botoes.push(
        <button
          key={k}
          type="button"
          aria-label={on ? 'Palito. Toque para tirar.' : 'Lugar de palito. Toque para pôr.'}
          aria-pressed={on}
          disabled={disabled}
          onClick={() => mexer(k)}
          className={cn('rounded-[14px] border-0 p-0', (divide || falta) && 'fg-m3-pisca')}
          style={{
            position: 'absolute',
            left: caixa.x,
            top: caixa.y,
            width: caixa.w,
            height: caixa.h,
            background: divide
              ? 'rgba(207,63,54,.18)'
              : falta
                ? 'rgba(255,192,46,.45)'
                : 'transparent',
            zIndex: on ? 6 : 5,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: caixa.sx,
              top: caixa.sy,
              width: caixa.sw,
              height: caixa.sh,
              boxSizing: 'border-box',
              borderRadius: g.palito / 2,
              background: on ? (divide ? M3_COR.vermelho : '#d9a04a') : 'rgba(255,255,255,.7)',
              border: on
                ? '2px solid #8a5a2b'
                : `${g.palito > 10 ? 3 : 2}px dashed ${M3_COR.apagada}`,
            }}
          />
        </button>,
      )
    }
    const [sx, sy] = g.alvoSelo(X, Y)
    return (
      <M3Quadro largura={W} altura={H} className="mx-auto">
        <svg
          aria-hidden="true"
          width={W}
          height={g.miniY + m + 20}
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          <g fill="#d9a04a" stroke="#8a5a2b" strokeWidth={g.traco > 5 ? 2 : 1.5}>
            {mini}
          </g>
        </svg>
        {selos}
        <M3Selo size={g.selo} cor={M3_COR.ilha} style={{ position: 'absolute', left: sx, top: sy }}>
          {alvo}
        </M3Selo>
        {botoes}
      </M3Quadro>
    )
  }
  const errou = play.answer !== null && marks.size > 0
  return (
    <M3Cena className="flex flex-wrap items-start justify-center gap-4 @max-[599px]/m3:gap-2">
      <div className="flex min-w-0 max-w-full flex-col items-center gap-3 @max-[599px]/m3:w-full @max-[599px]/m3:gap-2">
        <div className="max-w-full @max-[599px]/m3:hidden">{desenho(PALITOS_LARGO)}</div>
        <div className="hidden w-full @max-[599px]/m3:block" data-m3-retrato="">
          {desenho(PALITOS_RETRATO)}
        </div>
        {pronto ? (
          <M3Cartas
            options={config.options ?? []}
            value={play.answer}
            errado={errou}
            disabled={disabled}
            label="Quantos palitos tem a figura?"
            onPick={(answer) => onPlay({ ...play, answer })}
            tamanho={0.85}
            retrato={0.62}
          />
        ) : null}
      </div>
      <M3Tabela coluna="Palitos" linhas={linhasDaTabela(config, '?')} destaque={alvo - 1} />
    </M3Cena>
  )
}

// ── Brinquedo do cartão: bolinhas em V ─────────────────────────────────────────────────────

const SP = 19

/** Os pontos do V da figura `f`: o de baixo e, de cada lado, `f` subindo. */
const pontosV = (f: number) => {
  const pts: [number, number][] = [[0, 0]]
  for (let k = 1; k <= f; k++) pts.push([-k, -k], [k, -k])
  return pts
}

function Bolinhas({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'torres'>) {
  const [errou, setErrou] = useState(false)
  const figs = play.figs
  const fim = figs >= config.target
  const certo = exploradorTorresValue(config, config.target)
  const cx: number[] = [46]
  for (let f = 1; f < config.target; f++) cx.push((cx[f - 1] ?? 0) + SP * (2 * f + 1) + 38)
  const W = (cx[config.target - 1] ?? 0) + SP * config.target + 40
  const BASE = 140
  const H = BASE + 84

  const mais = () => {
    if (fim) {
      onSay(`Chegou na figura ${config.target}! Quantas bolinhas ela tem? Escolha a carta.`)
      return
    }
    const next = figs + 1
    setErrou(false)
    onPlay({ ...play, figs: next, answer: null })
    onSay(
      next === config.target
        ? `Figura ${next}! Quantas bolinhas? Escolha a carta.`
        : `Figura ${next}: chegaram mais ${m3Extenso(config.step)}.`,
    )
  }
  const escolher = (n: number) => {
    setErrou(n !== certo)
    onPlay({ ...play, answer: n })
    if (n === certo)
      onSay(mode === 'toy' ? 'Achou! Volte ao cartão e escolha.' : `Isso! ${certo} bolinhas.`)
    else if (n === exploradorTorresValue(config, config.target - 1))
      onSay(`${m3Maiuscula(m3Extenso(n))} é a figura ${config.target - 1}.`)
    else
      onSay(
        `Comece do ${exploradorTorresValue(config, config.shown)} e conte de ${m3Extenso(config.step)} em ${m3Extenso(config.step)}.`,
      )
  }

  const bolas: ReactNode[] = []
  for (let f = 1; f <= figs; f++)
    for (const [x, y] of pontosV(f)) {
      const nova = f > 1 && -y === f
      bolas.push(
        <span
          key={`${f}:${x},${y}`}
          aria-hidden="true"
          className={cn(f === figs && f > config.shown && 'fg-m3-chega')}
          style={{
            position: 'absolute',
            left: (cx[f - 1] ?? 0) + x * SP - 11,
            top: BASE + y * SP - 11,
            width: 22,
            height: 22,
            boxSizing: 'border-box',
            borderRadius: '50%',
            background: nova ? M3_COR.amarelo : M3_COR.ilha,
            border: `2px solid ${M3_COR.tinta}`,
          }}
        />,
      )
    }
  const linhas = Array.from({ length: config.target }, (_, i) => {
    const n = i + 1
    const valor =
      n === config.target
        ? fim
          ? '?'
          : ''
        : n <= figs
          ? String(exploradorTorresValue(config, n))
          : ''
    return [String(n), valor] as const
  })
  return (
    <M3Cena className="flex flex-wrap items-start justify-center gap-5">
      <div className="flex min-w-0 max-w-full flex-col items-start gap-5">
        <M3Quadro largura={W} altura={H}>
          <div role="img" aria-label={`Figuras de bolinhas até a figura ${figs}`}>
            {bolas}
          </div>
          {cx.slice(0, figs).map((x, i) => (
            <M3Selo key={x} style={{ position: 'absolute', left: x - 22, top: BASE + 26 }}>
              {i + 1}
            </M3Selo>
          ))}
        </M3Quadro>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            aria-label="Próxima figura: mais duas bolinhas"
            disabled={disabled}
            onClick={mais}
            className="flex min-h-[84px] items-center gap-3 rounded-[28px] border-0 bg-white py-2 pr-6 pl-3 transition active:translate-y-1"
            style={{
              ...M3_TEXTO,
              fontSize: 28,
              color: M3_COR.funda,
              boxShadow: M3_SOMBRA_BOTAO,
              opacity: fim ? 0.5 : 1,
            }}
          >
            <span
              className="grid place-items-center rounded-[20px]"
              style={{
                width: 64,
                height: 64,
                background: M3_COR.amarelo,
                color: M3_COR.tinta,
                fontSize: 30,
              }}
            >
              +{config.step}
            </span>
            Próxima figura
          </button>
          {fim && mode !== 'still' ? (
            <M3Cartas
              options={config.options ?? []}
              value={play.answer}
              certo={play.answer === certo}
              errado={errou}
              disabled={disabled}
              label="Quantas bolinhas na figura?"
              onPick={escolher}
              tamanho={0.85}
              retrato={0.62}
            />
          ) : null}
        </div>
      </div>
      <M3Tabela coluna="Bolinhas" linhas={linhas} destaque={config.target - 1} />
    </M3Cena>
  )
}

/** O cartão: as figuras 1, 2 e 3 de bolinhas em V e a figura 5 com o ponto de interrogação. */
export function figuraTorres(config: Config): ReactNode {
  if (!config.card) return null
  const v = (cx: number, base: number, n: number) =>
    pontosV(n).map(([x, y]) => {
      const nova = n > 1 && -y === n
      return (
        <circle
          key={`${n}:${x},${y}`}
          cx={cx + x * 24}
          cy={base + y * 24}
          r="10"
          fill={nova ? '#ffc02e' : '#6d3bf5'}
          stroke="#0f1a33"
          strokeWidth="2"
        />
      )
    })
  const rotulo = (cx: number, fig: number, n: string) => (
    <g key={`r${fig}`}>
      <text
        x={cx}
        y="206"
        textAnchor="middle"
        style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 24, fill: '#3a1a9e' }}
      >
        figura {fig}
      </text>
      <text
        x={cx}
        y="236"
        textAnchor="middle"
        style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 28, fill: '#0f1a33' }}
      >
        {n}
      </text>
    </g>
  )
  const posicoes = [200, 390, 610]
  const prontas = Array.from({ length: config.shown }, (_, i) => i + 1)
  const valores = prontas.map((n) => exploradorTorresValue(config, n))
  return (
    <M3FiguraCartao
      label={`Figuras de bolinhas em forma de V. ${valores.map((n, i) => `Figura ${i + 1} tem ${n} bolinhas`).join(', ')}. Quantas na figura ${config.target}?`}
      pergunta={`${valores.map((n, i) => (i ? `Figura ${i + 1}: ${n}` : `Figura 1: ${n} bolinhas`)).join('. ')}. E a figura ${config.target}?`}
    >
      {prontas.map((n, i) => (
        <g key={n}>
          {v(posicoes[i] ?? 0, 170, n)}
          {rotulo(posicoes[i] ?? 0, n, String(valores[i]))}
        </g>
      ))}
      <text
        x="770"
        y="150"
        style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 44, fill: '#a996e6' }}
      >
        ...
      </text>
      <rect
        x="870"
        y="64"
        width="130"
        height="106"
        rx="18"
        fill="#fff"
        stroke="#6d3bf5"
        strokeWidth="4"
        strokeDasharray="12 9"
      />
      <text
        x="935"
        y="140"
        textAnchor="middle"
        style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 60, fill: '#6d3bf5' }}
      >
        ?
      </text>
      {rotulo(935, config.target, '?')}
    </M3FiguraCartao>
  )
}
