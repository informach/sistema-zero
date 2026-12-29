'use client'

import type { FaiscaGameConfig, FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { CasaSvg, Maiuscula, palavra, SetaSvg, TINTA, VERDE, ZappyNaMalha } from './av-b-pecas'

/**
 * As figuras paradas dos cartões de desafio (rodada 3) dos jogos 05–08, como `cartao_fig` dos
 * protótipos: o desenho do problema, sem entregar a resposta. `null` quando o cartão não é deste
 * grupo.
 */
export function cartaoFiguraB(config: FaiscaGameConfig): ReactNode | null {
  if (!config.card) return null
  switch (config.mechanic) {
    case 'molduras':
      return <QuadradinhosFigura config={config} />
    case 'caminho':
      return config.goal === 'todos' ? <CaminhosFigura config={config} /> : null
    case 'dominos':
      return <DominoFigura />
    case 'regua':
      return <ReguaFigura config={config} />
    default:
      return null
  }
}

function Fundo({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div
      className="flex items-center justify-center rounded-[22px] p-4"
      style={{ background: VERDE.faixa }}
    >
      {children}
    </div>
  )
}

/** 05: a figura grande de quadradinhos (linhas × colunas), sem molduras. */
function QuadradinhosFigura({ config }: Readonly<{ config: FaiscaGameConfigOf<'molduras'> }>) {
  const S = 110
  const w = config.columns * S + 12
  const h = config.rows * S + 12
  return (
    <Fundo>
      <svg
        role="img"
        aria-label={`Uma figura de quadradinhos: ${palavra(config.rows)} ${config.rows === 1 ? 'linha' : 'linhas'} de ${palavra(config.columns)}.`}
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: '100%', maxWidth: w, height: 'auto' }}
      >
        <rect x="0" y="0" width={w} height={h} rx="6" fill={TINTA} />
        {Array.from({ length: config.rows * config.columns }, (_, index) => {
          const x = index % config.columns
          const y = Math.floor(index / config.columns)
          return (
            <rect
              key={`${x},${y}`}
              x={6 + x * S}
              y={6 + y * S}
              width={S}
              height={S}
              fill="#fff"
              stroke={TINTA}
              strokeWidth="5"
            />
          )
        })}
      </svg>
    </Fundo>
  )
}

/** 06: a malha do Zappy até a casa e as duas setas que valem (direita e para cima). */
function CaminhosFigura({ config }: Readonly<{ config: FaiscaGameConfigOf<'caminho'> }>) {
  const home = config.home ?? config.start
  const cols = Math.abs(home.x - config.start.x) + 1
  const rows = Math.abs(config.start.y - home.y) + 1
  const S = 72
  const zx = home.x >= config.start.x ? 0 : cols - 1
  const zy = config.start.y >= home.y ? rows - 1 : 0
  return (
    <Fundo>
      <div
        role="img"
        aria-label={`Malha de ${palavra(cols)} por ${palavra(rows)}. O Zappy no canto de baixo, à esquerda. A casa no canto de cima, à direita. Só vale seta para a direita e para cima.`}
        className="flex flex-wrap items-center justify-center gap-x-24 gap-y-6"
      >
        <div className="relative shrink-0" style={{ width: cols * S, height: rows * S }}>
          {Array.from({ length: rows * cols }, (_, index) => {
            const x = index % cols
            const y = Math.floor(index / cols)
            return (
              <span
                key={`${x},${y}`}
                className="absolute rounded-xl"
                style={{
                  left: x * S + 3,
                  top: y * S + 3,
                  width: S - 6,
                  height: S - 6,
                  background: (x + y) % 2 ? '#e4f4ea' : '#d5f2e1',
                }}
              />
            )
          })}
          <CasaSvg
            size={S - 6}
            style={{ left: (cols - 1 - zx) * S + 3, top: (rows - 1 - zy) * S + 3 }}
          />
          <ZappyNaMalha size={S - 6} style={{ left: zx * S + 3, top: zy * S + 3 }} />
        </div>
        <div className="flex gap-[22px]" aria-hidden="true">
          {(['right', 'up'] as const).map((dir) => (
            <span
              key={dir}
              className="grid size-24 place-items-center rounded-3xl"
              style={{ background: VERDE.main }}
            >
              <SetaSvg dir={dir} size={64} />
            </span>
          ))}
        </div>
      </div>
    </Fundo>
  )
}

function dominoSvg(key: string, x: number, y: number, w: number, h: number, cor: string) {
  const hor = w > h
  return (
    <g key={key}>
      <rect x={x} y={y} width={w} height={h} rx="14" fill={cor} stroke={TINTA} strokeWidth="4" />
      {hor ? (
        <rect
          x={x + w / 2 - 2}
          y={y + 12}
          width="4"
          height={h - 24}
          rx="2"
          fill="#fff"
          opacity=".75"
        />
      ) : (
        <rect
          x={x + 12}
          y={y + h / 2 - 2}
          width={w - 24}
          height="4"
          rx="2"
          fill="#fff"
          opacity=".75"
        />
      )}
    </g>
  )
}

/** 07: um dominó cobre duas casas vizinhas; exemplo de oito casas coberto por quatro. */
function DominoFigura() {
  return (
    <Fundo>
      <svg
        role="img"
        aria-label="Um dominó cobre duas casas vizinhas. Exemplo: uma figura de oito casas coberta por quatro dominós."
        viewBox="186 36 716 188"
        style={{ width: '100%', maxWidth: 716, height: 'auto' }}
      >
        <rect
          x="196"
          y="88"
          width="84"
          height="84"
          rx="10"
          fill={VERDE.painel}
          stroke={VERDE.linha}
          strokeWidth="3"
        />
        <rect
          x="280"
          y="88"
          width="84"
          height="84"
          rx="10"
          fill={VERDE.painel}
          stroke={VERDE.linha}
          strokeWidth="3"
        />
        {dominoSvg('um', 200, 92, 160, 76, '#0f9a55')}
        <path
          d="M420 130h80M486 116l16 14-16 14"
          stroke={VERDE.deep}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {Array.from({ length: 8 }, (_, index) => {
          const x = index % 4
          const y = Math.floor(index / 4)
          return (
            <rect
              key={`${x},${y}`}
              x={556 + x * 84}
              y={46 + y * 84}
              width="84"
              height="84"
              rx="10"
              fill={VERDE.painel}
              stroke={VERDE.linha}
              strokeWidth="3"
            />
          )
        })}
        {dominoSvg('a', 560, 50, 160, 76, '#1b5cf3')}
        {dominoSvg('b', 728, 50, 76, 160, '#ff8a3d')}
        {dominoSvg('c', 812, 50, 76, 160, '#c8246f')}
        {dominoSvg('d', 560, 134, 160, 76, '#6d3bf5')}
      </svg>
    </Fundo>
  )
}

/** 08: a régua quebrada (começa no meio) com o lápis (ou a fita) em cima, sem os pulinhos. */
function ReguaFigura({ config }: Readonly<{ config: FaiscaGameConfigOf<'regua'> }>) {
  const U = 110
  const n = config.end - config.start
  const x0 = 552 - (n * U) / 2
  const X = (k: number) => x0 + (k - config.start) * U
  const top = 150
  const bot = 236
  const corpo = `M${x0 - 46} ${top} L${X(config.end) + 40} ${top} L${X(config.end) + 40} ${bot} L${x0 - 46} ${bot} L${x0 - 30} ${bot - 18} L${x0 - 52} ${bot - 38} L${x0 - 28} ${bot - 56} L${x0 - 48} ${top + 14} Z`
  const marcas = Array.from(
    { length: n + 1 },
    (_, i) => `M${X(config.start + i)} ${top} L${X(config.start + i)} ${top + 34}`,
  ).join(' ')
  const xa = X(config.from)
  const xb = X(config.to)
  const lapis = config.object === 'lapis'
  const esq = x0 - 60
  const larg = X(config.end) + 50 - esq
  return (
    <Fundo>
      <svg
        role="img"
        aria-label={`Uma régua quebrada que começa no ${config.start} e vai até o ${config.end}. ${Maiuscula(lapis ? 'um lápis' : 'uma fita')} vai do ${config.from} até o ${config.to}.`}
        viewBox={`${esq} 68 ${larg} 176`}
        style={{ width: '100%', maxWidth: larg, height: 'auto' }}
      >
        <path d={corpo} fill="#ffd666" stroke="#b98100" strokeWidth="4" strokeLinejoin="round" />
        <path d={marcas} stroke={TINTA} strokeWidth="4" strokeLinecap="round" />
        {Array.from({ length: n + 1 }, (_, i) => config.start + i).map((valor) => (
          <text
            key={valor}
            x={X(valor)}
            y={bot - 14}
            textAnchor="middle"
            fontFamily="'Baloo 2', sans-serif"
            fontWeight="800"
            fontSize="34"
            fill={TINTA}
          >
            {valor}
          </text>
        ))}
        <path
          d={`M${xa} 128 L${xa} ${top} M${xb} 104 L${xb} ${top}`}
          stroke={TINTA}
          strokeWidth="3"
          strokeDasharray="6 7"
        />
        {lapis ? (
          <>
            <path
              d={`M${xa} 78 L${xb - 70} 78 L${xb - 70} 126 L${xa} 126 Z`}
              fill="#f368a6"
              stroke={TINTA}
              strokeWidth="4"
            />
            <path
              d={`M${xa + 30} 78 L${xb - 70} 78 L${xb - 70} 126 L${xa + 30} 126 Z`}
              fill="#ffc02e"
              stroke={TINTA}
              strokeWidth="4"
            />
            <path
              d={`M${xb - 70} 78 L${xb} 102 L${xb - 70} 126 Z`}
              fill="#f2c9a0"
              stroke={TINTA}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path d={`M${xb - 22} 94 L${xb} 102 L${xb - 22} 110 Z`} fill={TINTA} />
          </>
        ) : (
          <rect
            x={xa}
            y="80"
            width={xb - xa}
            height="44"
            rx="8"
            fill="#f8b4cf"
            stroke="#e07aa6"
            strokeWidth="4"
          />
        )}
      </svg>
    </Fundo>
  )
}
