'use client'

import {
  type AulaBlocoFigura,
  aulaBlocoPeriodo,
  aulaBlocoProxima,
} from '@sistemazero/core/activity-games/explorador/a1'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { A1_COR, A1_FUNDO, A1_LARGURA, CartasAula, useTemporizadores } from './a1-pecas'
import { em, Quadro } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 4 · A parte que recomeça (protótipo `A04-Bloco`). A fila de cartões desenhados e o lugar
 * vazio no fim; embaixo, as figuras para escolher (arrastar para o lugar ou tocar). Errar faz os
 * cartões piscarem um por um, do começo (marca `pisca`). O acerto abre o segundo passo (`etapa-2`):
 * no momento 1, tocar nos dois cartões da parte que recomeça; no momento 2, “quantas figuras tem a
 * parte que recomeça?”. Ao passar, uma moldura em cada parte.
 */

const H = 520
const CARTAO_L = 150
const CARTAO_A = 170
const GAP = 24
const TOPO = 58
const NOME: Readonly<Record<AulaBlocoFigura, string>> = {
  palma: 'palma',
  toque: 'toque na mesa',
  sol: 'sol',
  lua: 'lua',
}

const MAO = 'M-16 34 L-16 -18 Q-16 -36 0 -36 Q16 -36 16 -18 L16 34 Z'
const POLEGAR = 'M-16 6 Q-32 2 -30 -12 Q-27 -20 -16 -12'
const PELE = {
  fill: '#f6bf98',
  stroke: '#b7764e',
  strokeWidth: 4,
  strokeLinejoin: 'round',
} as const

/** O desenho de cada figura (gesto de palma, toque na mesa, sol, lua) ou o “?” do lugar vazio. */
function Figura({ tipo }: Readonly<{ tipo: AulaBlocoFigura | null }>) {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
      {tipo === 'palma' ? (
        <>
          <g transform="translate(40 66) rotate(18)">
            <path d={MAO} {...PELE} />
            <path d={POLEGAR} {...PELE} />
          </g>
          <g transform="translate(80 66) rotate(-18) scale(-1 1)">
            <path d={MAO} {...PELE} />
            <path d={POLEGAR} {...PELE} />
          </g>
          <path
            d="M60 8 v12 M38 14 l6 10 M82 14 l-6 10"
            stroke="#e8a317"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : tipo === 'toque' ? (
        <>
          <rect
            x="6"
            y="84"
            width="108"
            height="16"
            rx="5"
            fill="#c98a4b"
            stroke="#8f5626"
            strokeWidth="3"
          />
          <path
            d="M18 100 v14 M102 100 v14"
            stroke="#8f5626"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <g transform="translate(60 64) rotate(90)">
            <path d={MAO} {...PELE} />
            <path d="M-16 -6 Q-30 -10 -28 -22 Q-25 -28 -16 -22" {...PELE} />
          </g>
          <path
            d="M14 70 l-8 -6 M106 70 l8 -6 M60 30 v-14"
            stroke="#e8a317"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : tipo === 'sol' ? (
        <>
          <circle cx="60" cy="60" r="26" fill="#ffc02e" stroke="#c98d00" strokeWidth="4" />
          <path
            d="M60 10v16M60 94v16M10 60h16M94 60h16M25 25l11 11M84 84l11 11M95 25l-11 11M25 95l11-11"
            stroke="#e8a317"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </>
      ) : tipo === 'lua' ? (
        <>
          <path
            d="M74 16 A44 44 0 1 0 74 104 A56 56 0 0 1 74 16 Z"
            fill="#1b5cf3"
            stroke="#1343b8"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="88" cy="40" r="4" fill="#ffc02e" />
          <circle cx="98" cy="70" r="3" fill="#ffc02e" />
        </>
      ) : (
        <text
          x="60"
          y="84"
          textAnchor="middle"
          fontWeight="800"
          fontSize="72"
          fill={A1_COR.linha}
          style={{ fontFamily: "'Baloo 2', sans-serif" }}
        >
          ?
        </text>
      )}
    </svg>
  )
}

type Moldura = Readonly<{ a: number; b: number; cor: string; tracejada: boolean }>

export function BlocoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_bloco'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const fila = config.fila
  const n = fila.length + 1
  const vazio = n - 1
  const p = aulaBlocoPeriodo(fila) ?? 2
  // O segundo passo abre com a marca `etapa-2`; depois, a própria jogada o mantém aberto (a figura
  // certa já está no lugar vazio, e isso é público: a fila diz o que recomeça).
  const etapa2 =
    marks.has('etapa-2') ||
    play.parte.length > 0 ||
    play.quantas !== null ||
    (play.escolha !== null && play.escolha === aulaBlocoProxima(fila))
  const fase: 'escolher' | 'parte' | 'quantas' = !etapa2
    ? 'escolher'
    : config.cartas
      ? 'quantas'
      : 'parte'
  const errouVazio = fase === 'escolher' && marks.has('vazio') && play.escolha !== null
  const cx = (i: number) =>
    A1_LARGURA / 2 - (n * CARTAO_L + (n - 1) * GAP) / 2 + i * (CARTAO_L + GAP)
  const bandejaX = (i: number) => A1_LARGURA / 2 - (config.bandeja.length * 180 - 30) / 2 + i * 180

  // Errou o lugar vazio: os cartões piscam um por um, do começo (como o Zappy falando junto).
  const [pisca, setPisca] = useState<number | null>(null)
  const timers = useTemporizadores()
  const pedePisca = marks.has('pisca')
  useEffect(() => {
    if (!pedePisca) return
    timers.limpar()
    fila.forEach((_, i) => {
      timers.depois(() => setPisca(i), 700 + i * 750)
    })
    timers.depois(() => setPisca(null), 700 + fila.length * 750)
  }, [pedePisca, fila, timers])

  const parteCerta = (() => {
    const parte = [...play.parte].sort((x, y) => x - y)
    const inicio = parte[0] ?? 0
    return parte.length === p && inicio % p === 0 && parte.every((i, k) => i === inicio + k)
  })()
  const passou = disabled && (config.cartas ? play.quantas === p : parteCerta)
  const molduras: Moldura[] = []
  if (passou) {
    for (let a = 0; a + p - 1 < n; a += p)
      molduras.push({ a, b: a + p - 1, cor: A1_COR.amarelo, tracejada: false })
    if (n % p) molduras.push({ a: n - (n % p), b: n - 1, cor: A1_COR.amarelo, tracejada: true })
  } else
    for (const mark of marks) {
      const [, a, b] = /^moldura-(\d+)-(\d+)$/.exec(mark) ?? []
      if (a !== undefined && b !== undefined)
        molduras.push({ a: Number(a), b: Number(b), cor: A1_COR.vermelho, tracejada: true })
    }

  function escolher(tipo: AulaBlocoFigura) {
    if (parado || fase !== 'escolher') return
    timers.limpar()
    setPisca(null)
    decide({ ...play, escolha: tipo })
  }
  function tocarCartao(i: number) {
    if (parado) return
    if (fase === 'escolher')
      return onSay(
        i === vazio
          ? 'Leve uma figura de baixo para cá.'
          : 'Escolha embaixo o que vem no lugar vazio.',
      )
    if (fase === 'quantas') return
    const base = play.parte.length >= p ? [] : play.parte
    const parte = base.includes(i) ? base.filter((k) => k !== i) : [...base, i]
    if (parte.length >= p) return decide({ ...play, parte })
    onPlay({ ...play, parte })
    if (parte.length) onSay('E qual vem junto?')
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target === 'vazio') escolher(item.replace('figura-', '') as AulaBlocoFigura)
  })

  return (
    <Quadro largura={A1_LARGURA} altura={H} fundo={A1_FUNDO}>
      <svg width={A1_LARGURA} height={H} aria-hidden="true" style={em(0, 0)}>
        <rect x="0" y="300" width={A1_LARGURA} height={H - 300} fill={A1_COR.chao} />
        <path d={`M0 300 H${A1_LARGURA}`} stroke={A1_COR.clara} strokeWidth="4" />
      </svg>
      {molduras.map((m) => (
        <div
          key={`${m.a}-${m.b}-${m.cor}`}
          aria-hidden="true"
          className="fg-pop pointer-events-none box-border rounded-[30px]"
          style={{
            ...em(
              cx(m.a) - 9,
              TOPO - 10,
              (m.b - m.a + 1) * CARTAO_L + (m.b - m.a) * GAP + 18,
              CARTAO_A + 20,
            ),
            border: `6px ${m.tracejada ? 'dashed' : 'solid'} ${m.cor}`,
            zIndex: 4,
          }}
        />
      ))}
      {Array.from({ length: n }, (_, i) => {
        const tipo = i === vazio ? play.escolha : (fila[i] ?? null)
        const ruim = i === vazio && errouVazio
        const marcado = fase === 'parte' && play.parte.includes(i)
        const marcaErro = marks.has(`fila-${i}`)
        const errado = fase === 'parte' && marcado && marcaErro && play.parte.length >= p
        const piscando = pisca === i || (fase === 'quantas' && marcaErro)
        const aceso = piscando || (marcado && !errado)
        const lugarVazio = i === vazio && tipo === null
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os cartões são a fila, na ordem
            key={i}
            type="button"
            data-fg-drop={i === vazio ? 'vazio' : undefined}
            aria-label={tipo ? NOME[tipo] : 'Lugar vazio'}
            aria-pressed={fase === 'parte' ? marcado : undefined}
            disabled={parado}
            onClick={() => tocarCartao(i)}
            className={cn(
              'grid place-items-center rounded-[26px] border-0 p-0 transition-[transform,background] duration-200',
              (ruim || errado || (fase === 'quantas' && marcaErro)) && 'fg-wrong',
            )}
            style={{
              ...em(cx(i), TOPO, CARTAO_L, CARTAO_A),
              zIndex: 6,
              cursor: parado ? 'default' : 'pointer',
              background:
                ruim || errado
                  ? A1_COR.vermelhoClaro
                  : aceso
                    ? A1_COR.amareloClaro
                    : lugarVazio
                      ? '#eef4ff'
                      : '#fff',
              boxShadow:
                ruim || errado
                  ? `0 0 0 5px ${A1_COR.vermelho}`
                  : aceso
                    ? `0 0 0 5px ${A1_COR.amarelo}, 0 8px 0 5px #e8a317`
                    : lugarVazio
                      ? `0 0 0 4px ${A1_COR.linha}`
                      : `0 0 0 3px ${A1_COR.clara}, 0 8px 0 3px ${A1_COR.linha}`,
              transform: aceso ? 'translateY(-10px)' : undefined,
            }}
          >
            <Figura tipo={tipo} />
          </button>
        )
      })}
      {fase === 'escolher'
        ? config.bandeja.map((tipo, i) => {
            const bound = drag.bind(`figura-${tipo}`, parado)
            return (
              <div key={tipo} style={{ ...em(bandejaX(i), 328, CARTAO_L, 160), zIndex: 8 }}>
                <button
                  type="button"
                  aria-label={NOME[tipo]}
                  disabled={parado}
                  onPointerDown={bound.onPointerDown}
                  onPointerMove={bound.onPointerMove}
                  onPointerUp={bound.onPointerUp}
                  onPointerCancel={bound.onPointerCancel}
                  onClick={drag.tap(() => escolher(tipo))}
                  className="grid place-items-center rounded-[26px] border-0 bg-white p-0"
                  style={{
                    width: CARTAO_L,
                    height: 160,
                    touchAction: 'none',
                    cursor: parado ? 'default' : 'grab',
                    boxShadow: `0 0 0 3px ${A1_COR.linha}, 0 8px 0 3px #8aa6e6`,
                    ...bound.style,
                  }}
                >
                  <Figura tipo={tipo} />
                </button>
              </div>
            )
          })
        : null}
      {fase === 'quantas' && config.cartas ? (
        <CartasAula
          opcoes={config.cartas}
          escolha={play.quantas}
          marks={marks}
          certa={passou}
          disabled={parado}
          onPick={(quantas) => decide({ ...play, quantas })}
          style={{
            position: 'absolute',
            left: A1_LARGURA / 2 - (config.cartas.length * 168 - 18) / 2,
            top: 338,
            zIndex: 8,
          }}
        />
      ) : null}
    </Quadro>
  )
}
