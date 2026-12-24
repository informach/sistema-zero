'use client'

import {
  type FaiscaGameConfigOf,
  type FaiscaGamePlayOf,
  faiscaCantoMaisPerto,
  faiscaCantoPelaCasa,
} from '@sistemazero/core/activity-games'
import {
  type EXPLORADOR_COBRIR_CORES,
  exploradorCobrirCells,
  exploradorCobrirTurn,
} from '@sistemazero/core/activity-games/explorador/m3'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  M3_ANEL_ERRO,
  M3_COR,
  M3_NUNITO,
  M3_SOMBRA_BOTAO,
  M3_TEXTO,
  M3Botao,
  M3Cartas,
  M3Cena,
  M3FiguraCartao,
  M3Quadro,
  m3Extenso,
  m3Maiuscula,
} from './m3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E11 · Cobrir sem buraco (protótipo `E11-Cobrir`). Objeto: o retângulo 4 × 2 tracejado na malha
 * e três peças na bandeja; tocar na peça e depois no lugar (ou arrastar), tocar de novo (ou
 * “Girar”) gira; Conferir mostra o buraco piscando, a peça em cima (2) ou para fora (vermelho).
 * Desenho: a alta e fina e a baixa e larga; tocar nos quadradinhos numera; “Esta!” escolhe e já
 * confere. Brinquedo do cartão: o 4 × 3 sem o pedaço de canto; contar os cheios e a carta (apoio).
 */

type Config = FaiscaGameConfigOf<'cobrir'>
type Play = FaiscaGamePlayOf<'cobrir'>
type Casa = readonly [number, number]
type Cor = (typeof EXPLORADOR_COBRIR_CORES)[number]

const COR_PECA: Record<Cor, { cor: string; degrau: string; clara: string }> = {
  azul: { cor: '#1b5cf3', degrau: '#1343b8', clara: '#c4d5fb' },
  laranja: { cor: '#ff8a3d', degrau: '#c95f17', clara: '#ffd9b8' },
  amarelo: { cor: '#ffc02e', degrau: '#c98d00', clara: '#ffe7a3' },
  verde: { cor: '#0f9a55', degrau: '#0a6e3c', clara: '#d5f2e1' },
  rosa: { cor: '#f368a6', degrau: '#c8246f', clara: '#fde1ee' },
}

export function CobrirGame(props: ExploradorGameProps<'cobrir'>) {
  if (props.config.stage === 'objeto') return <Montar {...props} />
  if (props.config.stage === 'desenho') return <Comparar {...props} />
  return <ContarSobra {...props} />
}

/** Um quadradinho de peça (com o degrau embaixo, como no canvas). */
function Quadradinho({
  cor,
  size,
  anel,
}: Readonly<{ cor: Cor; size: number | string; anel?: string }>) {
  const c = COR_PECA[cor]
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'block',
        width: size,
        height: size,
        borderRadius: 12,
        background: c.cor,
        boxShadow: `inset 0 -8px 0 ${c.degrau}, inset 0 4px 0 rgba(255,255,255,.35), ${anel ?? '0 5px 0 rgba(15,26,51,.18)'}`,
      }}
    />
  )
}

// ── Objeto: montar ──────────────────────────────────────────────────────────────────────────

const C = 88
const MARGEM = 16

function Montar({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'cobrir'>) {
  const [sel, setSel] = useState<number | null>(null)
  const [cols, rows] = config.board
  const pieces = config.pieces ?? []
  const alvo = new Set((config.target ?? []).map(([x, y]) => `${x},${y}`))
  const W = cols * C + 2 * MARGEM
  const H = rows * C + 2 * MARGEM

  const ocupa = new Map<string, number[]>()
  pieces.forEach((_, i) => {
    for (const [x, y] of exploradorCobrirCells(config, play, i) ?? [])
      ocupa.set(`${x},${y}`, [...(ocupa.get(`${x},${y}`) ?? []), i])
  })

  const tamanho = (cells: readonly Casa[]) => [
    Math.max(...cells.map(([x]) => x)) + 1,
    Math.max(...cells.map(([, y]) => y)) + 1,
  ]
  const dentro = (i: number, turns: number, at: Casa): Casa => {
    const [w = 1, h = 1] = tamanho(exploradorCobrirTurn(pieces[i]?.cells ?? [], turns))
    return [Math.min(Math.max(at[0], 0), cols - w), Math.min(Math.max(at[1], 0), rows - h)]
  }
  const mudar = (i: number, turns: number, at: Casa | null) =>
    onPlay({
      ...play,
      turns: play.turns.map((t, k) => (k === i ? turns : t)),
      at: play.at.map((a, k) => (k === i ? at : a)),
    })
  const girar = (i: number) => {
    const turns = ((play.turns[i] ?? 0) + 1) % 4
    const at = play.at[i]
    mudar(i, turns, at ? dentro(i, turns, at) : null)
  }
  const escolher = (i: number) => {
    if (sel === i) {
      girar(i)
      return
    }
    setSel(i)
    onSay(`Peça ${pieces[i]?.name}. Toque no lugar onde ela vai.`)
  }
  /** A peça cabe ali: toda no retângulo tracejado, sem ficar em cima de outra. */
  const cabeEm = (i: number) => (gx: number, gy: number) =>
    exploradorCobrirTurn(pieces[i]?.cells ?? [], play.turns[i] ?? 0).every(([x, y]) => {
      const casa = `${gx + x},${gy + y}`
      return alvo.has(casa) && !(ocupa.get(casa) ?? []).some((outra) => outra !== i)
    })
  const colocar = (i: number, canto: Casa) => {
    const turns = play.turns[i] ?? 0
    setSel(i)
    mudar(i, turns, dentro(i, turns, canto))
  }
  const tocarCasa = (x: number, y: number) => {
    if (sel === null) {
      onSay('Toque numa peça primeiro.')
      return
    }
    const cells = exploradorCobrirTurn(pieces[sel]?.cells ?? [], play.turns[sel] ?? 0)
      .slice()
      .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    colocar(sel, faiscaCantoPelaCasa(cells, [x, y], cabeEm(sel)))
  }
  const devolver = () => {
    if (sel === null) return
    mudar(sel, play.turns[sel] ?? 0, null)
    setSel(null)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const i = Number(item.slice('peca-'.length))
      if (target.startsWith('casa-')) {
        const [x, y] = target.slice('casa-'.length).split('-').map(Number)
        colocar(i, [x ?? 0, y ?? 0])
      } else if (target === 'bandeja') {
        mudar(i, play.turns[i] ?? 0, null)
        setSel(null)
      }
    },
    {
      emPartes: true,
      cai: (item, peca, lugares) => {
        const i = Number(item.slice('peca-'.length))
        const turns = play.turns[i] ?? 0
        const canto = lugares.get('casa-0-0')
        if (!canto) return undefined
        // A peça da bandeja é menor que a da malha: vale o meio dela.
        const cells = exploradorCobrirTurn(pieces[i]?.cells ?? [], turns)
        const [w = 1, h = 1] = tamanho(cells)
        const passo = (lugares.get('casa-1-0')?.left ?? canto.left + canto.width) - canto.left
        const meioX = (peca.left + peca.width / 2 - canto.left) / passo
        const meioY = (peca.top + peca.height / 2 - canto.top) / passo
        if (meioX < -0.4 || meioY < -0.4 || meioX > cols + 0.4 || meioY > rows + 0.4)
          return undefined
        const [x, y] = dentro(
          i,
          turns,
          faiscaCantoMaisPerto(meioX - w / 2, meioY - h / 2, cabeEm(i)),
        )
        return {
          alvo: `casa-${x}-${y}`,
          casas: cells.map(([cx, cy]) => `casa-${x + cx}-${y + cy}`),
        }
      },
    },
  )

  const casas: ReactNode[] = []
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const noAlvo = alvo.has(`${x},${y}`)
      casas.push(
        <button
          key={`c${x}-${y}`}
          type="button"
          aria-label={noAlvo ? 'Casa do retângulo' : 'Casa fora do retângulo'}
          data-fg-drop={`casa-${x}-${y}`}
          disabled={disabled}
          onClick={() => tocarCasa(x, y)}
          className="rounded-[10px] p-0"
          style={{
            position: 'absolute',
            left: MARGEM + x * C + 2,
            top: MARGEM + y * C + 2,
            width: C - 4,
            height: C - 4,
            boxSizing: 'border-box',
            background: noAlvo ? (ocupa.has(`${x},${y}`) ? M3_COR.lilas : '#fff') : 'transparent',
            border: noAlvo ? `3px dashed ${M3_COR.ilha}` : `2px dotted ${M3_COR.linha}`,
          }}
        />,
      )
    }
  const naMalha: ReactNode[] = []
  pieces.forEach((piece, i) => {
    const cells = exploradorCobrirCells(config, play, i)
    if (!cells) return
    const escolhida = sel === i
    for (const [x, y] of cells) {
      const bind = drag.bind(`peca-${i}`, disabled)
      naMalha.push(
        <button
          key={`${piece.id}-${x}-${y}`}
          type="button"
          aria-label={`Peça ${piece.name}${escolhida ? ', escolhida. Toque de novo para girar.' : '. Toque para escolher.'}`}
          disabled={disabled}
          {...bind}
          onClick={drag.tap(() => escolher(i))}
          className="touch-none rounded-[12px] border-0 bg-transparent p-0"
          style={{
            position: 'absolute',
            left: MARGEM + x * C + 3,
            top: MARGEM + y * C + 3,
            width: C - 6,
            height: C - 6,
            zIndex: escolhida ? 30 : 20,
            ...bind.style,
          }}
        >
          <Quadradinho
            cor={piece.color}
            size={C - 6}
            anel={escolhida ? `0 0 0 4px ${M3_COR.tinta}` : undefined}
          />
        </button>,
      )
    }
  })
  const avisos: ReactNode[] = []
  for (const mark of marks) {
    const buraco = mark.startsWith('buraco-')
    if (!buraco && !mark.startsWith('casa-')) continue
    const [x = 0, y = 0] = mark
      .slice(buraco ? 7 : 5)
      .split('-')
      .map(Number)
    const dupla = (ocupa.get(`${x},${y}`)?.length ?? 0) > 1
    const cor = buraco ? '#e8a317' : M3_COR.vermelho
    avisos.push(
      <span
        key={mark}
        aria-hidden="true"
        className="fg-m3-pisca"
        style={{
          ...M3_TEXTO,
          position: 'absolute',
          left: MARGEM + x * C,
          top: MARGEM + y * C,
          width: C,
          height: C,
          boxSizing: 'border-box',
          borderRadius: 12,
          border: `6px solid ${cor}`,
          background: buraco ? 'rgba(255,192,46,.35)' : 'rgba(207,63,54,.15)',
          color: cor,
          fontSize: 40,
          display: 'grid',
          placeItems: 'center',
          zIndex: 40,
          pointerEvents: 'none',
        }}
      >
        {buraco ? '?' : dupla ? '2' : ''}
      </span>,
    )
  }

  const naBandeja = pieces.map((piece, i) => ({ piece, i })).filter(({ i }) => !play.at[i])
  return (
    <M3Cena className="flex flex-wrap items-center justify-center gap-5 @max-[599px]/m3:gap-3">
      <M3Quadro largura={W} altura={H}>
        {casas}
        {naMalha}
        {avisos}
      </M3Quadro>
      <div
        data-fg-drop="bandeja"
        aria-label="Bandeja de peças"
        role="group"
        className="flex w-[440px] max-w-full flex-col gap-4 rounded-[26px] p-4 [--c:70px] @max-[599px]/m3:w-full @max-[599px]/m3:flex-row @max-[599px]/m3:flex-wrap @max-[599px]/m3:items-center @max-[599px]/m3:gap-2 @max-[599px]/m3:p-2 @max-[599px]/m3:[--c:42px]"
        style={{ background: M3_COR.clara, boxShadow: `inset 0 0 0 3px ${M3_COR.lilas}` }}
      >
        <div className="flex min-h-[150px] flex-wrap items-center justify-around gap-4 @max-[599px]/m3:min-h-[126px] @max-[599px]/m3:min-w-0 @max-[599px]/m3:flex-1 @max-[599px]/m3:gap-2">
          {naBandeja.map(({ piece, i }) => {
            const cells = exploradorCobrirTurn(piece.cells, play.turns[i] ?? 0)
            const [w = 1, h = 1] = tamanho(cells)
            const escolhida = sel === i
            const bind = drag.bind(`peca-${i}`, disabled)
            return (
              <button
                key={piece.id}
                type="button"
                aria-label={`Peça ${piece.name}${escolhida ? ', escolhida. Toque de novo para girar.' : '. Toque para escolher.'}`}
                disabled={disabled}
                {...bind}
                onClick={drag.tap(() => escolher(i))}
                className="relative touch-none rounded-2xl border-0 bg-transparent p-0"
                style={{
                  width: `calc(${w} * var(--c))`,
                  height: `calc(${h} * var(--c))`,
                  ...bind.style,
                }}
              >
                {cells.map(([x, y]) => (
                  <span
                    key={`${x}-${y}`}
                    style={{
                      position: 'absolute',
                      left: `calc(${x} * var(--c) + 2px)`,
                      top: `calc(${y} * var(--c) + 2px)`,
                    }}
                  >
                    <Quadradinho
                      cor={piece.color}
                      size="calc(var(--c) - 4px)"
                      anel={escolhida ? `0 0 0 4px ${M3_COR.tinta}` : undefined}
                    />
                  </span>
                ))}
              </button>
            )
          })}
          {naBandeja.length === 0 ? (
            <span
              style={{ fontFamily: M3_NUNITO, fontWeight: 900, fontSize: 20, color: M3_COR.cinza }}
            >
              Todas as peças estão no retângulo.
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap justify-center gap-3 @max-[599px]/m3:flex-col @max-[599px]/m3:gap-2 @max-[599px]/m3:px-1">
          <M3Botao
            label="Girar a peça escolhida"
            className="@max-[599px]/m3:min-h-14 @max-[599px]/m3:px-2.5"
            disabled={disabled}
            onClick={() => (sel === null ? onSay('Toque numa peça primeiro.') : girar(sel))}
            style={{ opacity: sel === null ? 0.5 : 1 }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M20 12a8 8 0 1 1-2.6-5.9"
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
                style={{ stroke: M3_COR.ilha }}
              />
              <path
                d="M20 3.5v5h-5"
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: M3_COR.ilha }}
              />
            </svg>
            <span className="@max-[599px]/m3:sr-only">Girar</span>
          </M3Botao>
          {sel !== null && play.at[sel] ? (
            <M3Botao
              label="Devolver a peça escolhida para a bandeja"
              className="@max-[599px]/m3:min-h-14 @max-[599px]/m3:px-2.5"
              disabled={disabled}
              onClick={devolver}
            >
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="hidden @max-[599px]/m3:block"
              >
                <path
                  d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"
                  strokeWidth="2.8"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ stroke: M3_COR.ilha }}
                />
              </svg>
              <span className="@max-[599px]/m3:sr-only">Devolver</span>
            </M3Botao>
          ) : null}
        </div>
      </div>
    </M3Cena>
  )
}

/** O cartão “Toque para contar” (1, 2 e uma casa vazia). */
function ToqueParaContar() {
  return (
    <div
      className="flex items-center gap-4 rounded-[26px] bg-white px-5 py-4 @max-[599px]/m3:gap-3 @max-[599px]/m3:px-3 @max-[599px]/m3:py-2"
      style={{ boxShadow: `0 0 0 3px ${M3_COR.lilas}` }}
    >
      <svg
        width="132"
        height="48"
        viewBox="0 0 132 48"
        aria-hidden="true"
        className="@max-[599px]/m3:h-auto @max-[599px]/m3:w-[88px]"
      >
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect
              x={2 + k * 44}
              y="2"
              width="40"
              height="40"
              rx="8"
              fill={k < 2 ? '#ffe7a3' : '#fff'}
              strokeWidth="3"
              style={{ stroke: M3_COR.ilha }}
            />
            {k < 2 ? (
              <text
                x={22 + k * 44}
                y="32"
                textAnchor="middle"
                style={{
                  fontFamily: M3_TEXTO.fontFamily,
                  fontWeight: 800,
                  fontSize: 26,
                  fill: '#0f1a33',
                }}
              >
                {k + 1}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      <span
        className="text-[26px] @max-[599px]/m3:whitespace-nowrap @max-[599px]/m3:text-[20px]"
        style={{ ...M3_TEXTO, color: M3_COR.funda }}
      >
        Toque para contar
      </span>
    </div>
  )
}

/** O número de cada quadradinho contado (na ordem em que foi tocado, por figura). */
function numeros(play: Play, figura: number) {
  const out = new Map<number, number>()
  for (const [f, i] of play.counted) if (f === figura) out.set(i, out.size + 1)
  return out
}

function contar(
  play: Play,
  onPlay: (play: Play) => void,
  onSay: (text: string) => void,
  figura: number,
  i: number,
) {
  const ja = numeros(play, figura).get(i)
  if (ja) {
    onSay(`Esse já foi contado: é o ${ja}.`)
    return null
  }
  const n = numeros(play, figura).size + 1
  onPlay({ ...play, counted: [...play.counted, [figura, i]] })
  return n
}

// ── Desenho: qual ocupa mais lugar ──────────────────────────────────────────────────────────

/** As medidas do desenho: as do canvas e as do celular em pé (310 de largura, figuras juntas). */
type GeoComparar = Readonly<{
  Q: number
  x0: number
  vao: number
  W: (fim: number) => number
  base: (alto: number) => number
  H: (base: number) => number
  botao: readonly [number, number, number]
  fonte: number
  fonteBotao: number
}>
const COMPARAR_LARGO: GeoComparar = {
  Q: 64,
  x0: 80,
  vao: 176,
  W: (fim) => Math.max(640, fim + 75),
  base: () => 404,
  H: () => 510,
  botao: [170, 76, 22],
  fonte: 32,
  fonteBotao: 26,
}
const COMPARAR_RETRATO: GeoComparar = {
  Q: 42,
  x0: 26,
  vao: 26,
  W: () => 310,
  base: (alto) => alto * 42 + 6,
  H: (base) => base + 66,
  botao: [96, 54, 12],
  fonte: 22,
  fonteBotao: 20,
}

function Comparar(props: ExploradorGameProps<'cobrir'>) {
  return (
    <M3Cena className="flex flex-wrap items-start justify-center gap-5 @max-[599px]/m3:gap-3">
      <div className="max-w-full @max-[599px]/m3:hidden">
        <CompararQuadro {...props} g={COMPARAR_LARGO} />
      </div>
      <div className="hidden w-full @max-[599px]/m3:block" data-m3-retrato="">
        <CompararQuadro {...props} g={COMPARAR_RETRATO} />
      </div>
      <ToqueParaContar />
    </M3Cena>
  )
}

function CompararQuadro({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
  g,
}: ExploradorGameProps<'cobrir'> & Readonly<{ g: GeoComparar }>) {
  const { Q } = g
  const figures = config.figures ?? []
  const alto = Math.max(...figures.flatMap((figure) => figure.cells.map(([, y]) => y + 1)))
  const base = g.base(alto)
  const xs: number[] = []
  let x0 = g.x0
  for (const figure of figures) {
    xs.push(x0)
    x0 += (Math.max(...figure.cells.map(([x]) => x)) + 1) * Q + g.vao
  }
  const W = g.W(x0 - g.vao)
  const H = g.H(base)
  const mostrar = play.pick !== null || marks.has('contar')
  const quadros: ReactNode[] = []
  const escolhas: ReactNode[] = []
  figures.forEach((figure, f) => {
    const nums = numeros(play, f)
    const altura = Math.max(...figure.cells.map(([, y]) => y)) + 1
    const largura = Math.max(...figure.cells.map(([x]) => x)) + 1
    const top = base - altura * Q
    const c = COR_PECA[figure.color]
    figure.cells.forEach(([x, y], i) => {
      const n = nums.get(i) ?? (mostrar ? i + 1 : 0)
      quadros.push(
        <button
          key={`${figure.name}-${x}-${y}`}
          type="button"
          aria-label={`Quadradinho da figura ${figure.name}${n ? ` ${n}` : ''}`}
          disabled={disabled}
          onClick={() => {
            const contou = contar(play, onPlay, onSay, f, i)
            if (contou) onSay(String(contou))
          }}
          className="p-0"
          style={{
            ...M3_TEXTO,
            position: 'absolute',
            left: (xs[f] ?? 0) + x * Q,
            top: top + y * Q,
            width: Q,
            height: Q,
            boxSizing: 'border-box',
            borderRadius: 10,
            background: n ? '#ffe7a3' : c.clara,
            border: `3px solid ${c.cor}`,
            fontSize: g.fonte,
            color: M3_COR.tinta,
          }}
        >
          {n ? n : ''}
        </button>,
      )
    })
    const centro = (xs[f] ?? 0) + (largura * Q) / 2
    const [bw, bh, bt] = g.botao
    // No retrato o botão acompanha a figura estreita (a alta), para não sair do quadro.
    const larguraBotao = g === COMPARAR_LARGO ? bw : Math.min(bw, largura * Q + 36)
    const on = play.pick === f
    const errada = on && marks.has(`figura-${f}`)
    escolhas.push(
      <button
        key={`e${figure.name}`}
        type="button"
        aria-label={`Escolher a figura ${figure.name}`}
        aria-pressed={on}
        disabled={disabled}
        onClick={() => onPlay({ ...play, pick: f })}
        className={cn(
          'rounded-[24px] border-0 transition active:translate-y-1',
          errada && 'fg-wrong',
        )}
        style={{
          ...M3_TEXTO,
          position: 'absolute',
          left: Math.max(2, centro - larguraBotao / 2),
          top: base + bt,
          width: larguraBotao,
          height: bh,
          fontSize: g.fonteBotao,
          color: M3_COR.tinta,
          background: errada ? M3_COR.vermelhoClaro : '#fff',
          boxShadow: errada
            ? M3_ANEL_ERRO
            : on
              ? `0 0 0 5px ${M3_COR.ilha}, 0 7px 0 5px ${M3_COR.escura}`
              : M3_SOMBRA_BOTAO,
        }}
      >
        Esta!
      </button>,
    )
  })
  return (
    <M3Quadro largura={W} altura={H} className="mx-auto">
      {quadros}
      {escolhas}
    </M3Quadro>
  )
}

// ── Brinquedo do cartão: contar o que sobrou ───────────────────────────────────────────────

const QB = 96

function ContarSobra({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'cobrir'>) {
  const [errou, setErrou] = useState(false)
  const [cols, rows] = config.board
  const cut = config.cut ?? []
  const saiu = (x: number, y: number) => cut.some(([a, b]) => a === x && b === y)
  const total = cols * rows - cut.length
  const nums = numeros(play, 0)
  const todos = nums.size >= total
  const W = cols * QB + 40
  const H = rows * QB + 40
  const quadros: ReactNode[] = []
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x
      const fora = saiu(x, y)
      const n = nums.get(i)
      quadros.push(
        <button
          key={i}
          type="button"
          aria-label={fora ? 'Pedaço que saiu' : `Quadradinho${n ? ` ${n}` : ''}`}
          disabled={disabled}
          onClick={() => {
            if (fora) {
              onSay('Esse pedaço saiu. Ele não conta!')
              return
            }
            setErrou(false)
            const contou = contar(play, onPlay, onSay, 0, i)
            if (!contou) return
            onSay(
              contou === total
                ? `${m3Maiuscula(m3Extenso(contou))}! Contou todos. Quantos sobraram?`
                : String(contou),
            )
          }}
          className="p-0"
          style={{
            ...M3_TEXTO,
            position: 'absolute',
            left: 20 + x * QB,
            top: 20 + y * QB,
            width: QB,
            height: QB,
            boxSizing: 'border-box',
            borderRadius: 10,
            background: fora ? 'transparent' : n ? '#ffe7a3' : M3_COR.lilas,
            border: `3px ${fora ? 'dashed' : 'solid'} ${M3_COR.ilha}`,
            fontSize: 36,
            color: M3_COR.tinta,
          }}
        >
          {n ?? ''}
        </button>,
      )
    }
  const escolher = (n: number) => {
    const certo = n === total
    setErrou(!certo)
    onPlay({ ...play, answer: n })
    if (certo)
      onSay(mode === 'toy' ? 'Contou todos! Volte ao cartão e escolha.' : `Isso! Sobram ${total}.`)
    else if (n === cols * rows) onSay('Esqueceu o pedaço que saiu.')
    else if (n === cut.length) onSay(`${m3Maiuscula(m3Extenso(n))} é o que saiu.`)
    else onSay('Conte de novo só os quadradinhos cheios.')
  }
  return (
    <M3Cena className="flex flex-wrap items-start justify-center gap-5">
      <M3Quadro largura={W} altura={H}>
        {quadros}
      </M3Quadro>
      <div className="flex max-w-full flex-col items-start gap-4">
        <ToqueParaContar />
        {todos && mode !== 'still' ? (
          <>
            <span style={{ ...M3_TEXTO, fontSize: 28, color: M3_COR.funda }}>
              Quantos sobraram?
            </span>
            <M3Cartas
              options={config.options ?? []}
              value={play.answer}
              certo={play.answer === total}
              errado={errou && play.answer !== total}
              disabled={disabled}
              label="Quantos sobraram?"
              onPick={escolher}
              tamanho={0.85}
              retrato={0.62}
            />
          </>
        ) : null}
      </div>
    </M3Cena>
  )
}

/** O cartão: o retângulo 4 × 3 sem o pedaço de canto (tracejado), e o pedaço laranja que saiu. */
export function figuraCobrir(config: Config): ReactNode {
  if (!config.card) return null
  const [cols, rows] = config.board
  const cut = config.cut ?? []
  const C0 = 56
  const gx0 = 552 - (cols * C0) / 2 - 20
  const gy0 = 62
  const saiu = (x: number, y: number) => cut.some(([a, b]) => a === x && b === y)
  const cells: ReactNode[] = []
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const X = gx0 + x * C0
      const Y = gy0 + y * C0
      cells.push(
        saiu(x, y) ? (
          <rect
            key={`${x}-${y}`}
            x={X + 3}
            y={Y + 3}
            width={C0 - 6}
            height={C0 - 6}
            rx="6"
            fill="none"
            strokeWidth="3"
            strokeDasharray="7 6"
            style={{ stroke: M3_COR.ilha }}
          />
        ) : (
          <rect
            key={`${x}-${y}`}
            x={X + 2}
            y={Y + 2}
            width={C0 - 4}
            height={C0 - 4}
            rx="8"
            strokeWidth="3"
            style={{ fill: M3_COR.lilas, stroke: M3_COR.ilha }}
          />
        ),
      )
    }
  return (
    <M3FiguraCartao
      label={`Um retângulo de ${cols} por ${rows} quadradinhos. Um pedaço de ${cut.length} por 1 saiu do canto de cima, à direita.`}
      pergunta={`Um retângulo de ${cols} por ${rows} perdeu um pedaço de ${cut.length} por 1. Quantos quadradinhos sobraram?`}
    >
      <g transform="translate(0 20)">
        {cells}
        <g transform="rotate(-10 830 66)">
          {cut.map((_, x) => (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: os quadradinhos do pedaço, em fila
              key={x}
              x={720 + x * C0 + 2}
              y={42}
              width={C0 - 4}
              height={C0 - 4}
              rx="8"
              fill="#ff8a3d"
              stroke="#c95f17"
              strokeWidth="3"
            />
          ))}
        </g>
        <path
          d="M666 70 C 686 50, 700 50, 714 58"
          stroke="#c95f17"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M704 50l12 9-13 6"
          stroke="#c95f17"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </M3FiguraCartao>
  )
}
