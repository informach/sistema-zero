'use client'

import {
  type FaiscaGameConfig,
  type FaiscaGameConfigOf,
  faiscaNumberWord,
} from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { Balancinha, DICAS } from './av-a-balanca'
import { CAB, ICONE, PELE, ROUPA } from './av-a-elevador'
import { FigurasMostradas } from './av-a-figura'
import { CABELOS, ROUPAS } from './av-a-parque'
import { FONTE_BALOO } from './av-a-pecas'

/**
 * As figuras paradas dos cartões de desafio (rodada 3) dos jogos 01–04, como o `cartao_fig` dos
 * protótipos: uma área de 1104 × 262 que acompanha a largura do cartão.
 */

function Quadro({
  label,
  cor,
  children,
}: Readonly<{ label: string; cor: string; children: ReactNode }>) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 1104 262"
      className="block h-auto w-full"
      style={{ maxWidth: 1104, margin: '0 auto' }}
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill={cor} />
      {children}
    </svg>
  )
}

const maiuscula = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// ── 01 · O carrinho de N lugares e as crianças esperando ────────────────────────────────

function KidSvg({ x, y, index }: Readonly<{ x: number; y: number; index: number }>) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="28" cy="18" r="14" fill="#f2c9a0" stroke="#0f1a33" strokeWidth="3" />
      <path d="M14 14 q14 -16 28 0" fill={CABELOS[index % 4]} stroke="#0f1a33" strokeWidth="3" />
      <rect
        x="10"
        y="34"
        width="36"
        height="34"
        rx="14"
        fill={ROUPAS[index % 7]}
        stroke="#0f1a33"
        strokeWidth="3"
      />
    </g>
  )
}

function CarrinhosCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'ninhos'> }>) {
  const cap = config.perNest ?? 1
  const w = 16 + cap * 70
  const porFila = Math.max(1, Math.floor(734 / 70))
  return (
    <Quadro
      cor="#f3f8ff"
      label={`${maiuscula(faiscaNumberWord(config.birds))} crianças esperando. Um carrinho com ${faiscaNumberWord(cap)} lugares.`}
    >
      <rect x="0" y="206" width="1104" height="56" fill="#c9e7b8" />
      <g transform="translate(70 40)">
        <rect
          x="0"
          y="40"
          width={w}
          height="84"
          rx="24"
          fill="#1b5cf3"
          stroke="#0f1a33"
          strokeWidth="4"
        />
        {Array.from({ length: cap }, (_, i) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: lugares iguais
            key={i}
            x={16 + i * 70}
            y="56"
            width="58"
            height="44"
            rx="10"
            fill="#fff"
            stroke="#0f1a33"
            strokeWidth="3"
            strokeDasharray="7 5"
          />
        ))}
        <circle cx="40" cy="132" r="16" fill="#0f1a33" />
        <circle cx={w - 40} cy="132" r="16" fill="#0f1a33" />
        <text
          x={w / 2}
          y="30"
          textAnchor="middle"
          style={{ fontFamily: FONTE_BALOO }}
          fontWeight="800"
          fontSize="26"
          fill="#0f1a33"
        >
          {cap} lugares
        </text>
      </g>
      {Array.from({ length: config.birds }, (_, i) => (
        <KidSvg
          // biome-ignore lint/suspicious/noArrayIndexKey: crianças na ordem
          key={i}
          index={i}
          x={360 + (i % porFila) * 70}
          y={(config.birds > porFila ? 40 : 76) + Math.floor(i / porFila) * 82}
        />
      ))}
    </Quadro>
  )
}

// ── 02 · Antes (?), a parada (descem, sobem) e agora ────────────────────────────────────

function PessoaSvg({
  x,
  y,
  i,
  k = 0.66,
}: Readonly<{ x: number; y: number; i: number; k?: number }>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x="14" y="34" width="32" height="40" rx="12" fill={ROUPA[i % 10]} />
      <circle cx="30" cy="20" r="17" fill={PELE[i % 6]} />
      <path d="M13 19 a17 17 0 0 1 34 0 q -17 -9 -34 0z" fill={CAB[(i + 2) % 6]} />
    </g>
  )
}

function ElevadorSvg({ x, y, n }: Readonly<{ x: number; y: number; n: number | null }>) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x="0"
        y="0"
        width="230"
        height="150"
        rx="18"
        fill="#fffdf6"
        stroke="#ffc02e"
        strokeWidth="7"
      />
      {n === null ? (
        <text
          x="115"
          y="104"
          textAnchor="middle"
          style={{ fontFamily: FONTE_BALOO }}
          fontWeight="800"
          fontSize="84"
          fill="#1b5cf3"
        >
          ?
        </text>
      ) : (
        <>
          {Array.from({ length: n }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: pessoas na ordem
            <PessoaSvg key={i} i={i} x={10 + (i % 5) * 41} y={12 + Math.floor(i / 5) * 66} />
          ))}
          <circle cx="236" cy="-6" r="26" fill="#0f1a33" stroke="#fff" strokeWidth="4" />
          <text
            x="236"
            y="5"
            textAnchor="middle"
            style={{ fontFamily: FONTE_BALOO }}
            fontWeight="800"
            fontSize="32"
            fill="#fff"
          >
            {n}
          </text>
        </>
      )}
    </g>
  )
}

function Grupo({
  x,
  y,
  n,
  cor,
  icone,
  off,
}: Readonly<{ x: number; y: number; n: number; cor: string; icone: string; off: number }>) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="28" cy="28" r="26" fill={cor} />
      <path
        d={icone}
        transform="translate(8 8) scale(1.66)"
        stroke="#fff"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {Array.from({ length: n }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: pessoas na ordem
        <PessoaSvg key={i} i={i + off} x={116 + i * 40} y={-4} />
      ))}
      <text
        x="84"
        y="44"
        textAnchor="middle"
        style={{ fontFamily: FONTE_BALOO }}
        fontWeight="800"
        fontSize="48"
        fill={cor}
      >
        {n}
      </text>
    </g>
  )
}

const SETA = 'M0 0 h 40 M26 -17 l 18 17 l -18 17'

function ElevadorCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'barquinho'> }>) {
  const stop = config.stops?.[0] ?? { in: 0, out: 0 }
  return (
    <Quadro
      cor="#dff1ff"
      label={`Antes: elevador com um ponto de interrogação. Na parada, descem ${stop.out} pessoas e sobem ${stop.in}. Agora: elevador com ${config.start} pessoas.`}
    >
      <ElevadorSvg x={30} y={60} n={null} />
      <path
        d={SETA}
        transform="translate(282 135)"
        stroke="#46536e"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="344"
        y="26"
        width="414"
        height="210"
        rx="24"
        fill="#fff"
        stroke="#d6deea"
        strokeWidth="4"
      />
      <Grupo x={372} y={60} n={stop.out} cor="#cf3f36" icone={ICONE.sai} off={7} />
      <Grupo x={372} y={150} n={stop.in} cor="#0f9a55" icone={ICONE.entra} off={2} />
      <path
        d={SETA}
        transform="translate(780 135)"
        stroke="#46536e"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ElevadorSvg x={846} y={60} n={config.start} />
    </Quadro>
  )
}

// ── 03 · As dicas das caixas e a balança da pergunta ────────────────────────────────────

function BalancasCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'balanca'> }>) {
  const tema = config.fruits?.theme ?? 'caixas'
  const [a, b] = DICAS[tema]
  const pergunta =
    tema === 'caixas'
      ? 'Pergunta: uma caixa grande pesa o mesmo que quantas pequenas?'
      : 'Pergunta: uma melancia pesa o mesmo que quantas maçãs?'
  return (
    <Quadro cor="#f6f1e7" label={`${a.label}. ${b.label}. ${pergunta}`}>
      <rect
        x="24"
        y="36"
        width="330"
        height="200"
        rx="26"
        fill="#fff"
        stroke="#ffc02e"
        strokeWidth="5"
      />
      <g transform="translate(32 46) scale(1.2)">
        <Balancinha esquerda={a.esquerda} direita={a.direita} />
      </g>
      <rect
        x="376"
        y="36"
        width="330"
        height="200"
        rx="26"
        fill="#fff"
        stroke="#ffc02e"
        strokeWidth="5"
      />
      <g transform="translate(384 46) scale(1.2)">
        <Balancinha esquerda={b.esquerda} direita={b.direita} />
      </g>
      <g transform="translate(736 36) scale(1.36)">
        <Balancinha
          cadeado={false}
          esquerda={a.esquerda}
          direita={
            <text
              x="196"
              y="96"
              textAnchor="middle"
              style={{ fontFamily: FONTE_BALOO }}
              fontWeight="800"
              fontSize="46"
              fill="#c8246f"
            >
              ?
            </text>
          }
        />
      </g>
    </Quadro>
  )
}

// ── 04 · As figuras 1, 2, 3 e a figura escondida ────────────────────────────────────────

function FiguraCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'malha'> }>) {
  const fala = config.shown
    .map(
      (cells, i) =>
        `Figura ${i + 1}: ${cells.length === 1 ? 'um quadradinho' : `${faiscaNumberWord(cells.length)}`}`,
    )
    .join('. ')
  return (
    <Quadro cor="#eef4ff" label={`${fala}. Figura ${config.label}: escondida.`}>
      <FigurasMostradas shown={config.shown} cell={40} gap={90} base={196} x0={90} />
      <circle cx="580" cy="150" r="9" fill="#9fb3c8" />
      <circle cx="614" cy="150" r="9" fill="#9fb3c8" />
      <circle cx="648" cy="150" r="9" fill="#9fb3c8" />
      <rect
        x="740"
        y="14"
        width="180"
        height="180"
        rx="18"
        fill="#fff"
        stroke="#9fb3c8"
        strokeWidth="5"
        strokeDasharray="14 10"
      />
      <text
        x="830"
        y="140"
        textAnchor="middle"
        style={{ fontFamily: FONTE_BALOO }}
        fontWeight="800"
        fontSize="104"
        fill="#1b5cf3"
      >
        ?
      </text>
      <circle cx="830" cy="234" r="22" fill="#0f1a33" />
      <text
        x="830"
        y="243"
        textAnchor="middle"
        style={{ fontFamily: FONTE_BALOO }}
        fontWeight="800"
        fontSize="26"
        fill="#fff"
      >
        {config.label}
      </text>
    </Quadro>
  )
}

/** A figura do cartão dos jogos 01–04; `null` para os outros (o despacho tenta B e C). */
export function cartaoDoGrupoA(config: FaiscaGameConfig): ReactNode | null {
  if (!config.card) return null
  switch (config.mechanic) {
    case 'ninhos':
      return config.theme === 'carrinhos' ? <CarrinhosCartao config={config} /> : null
    case 'barquinho':
      return config.theme === 'elevador' ? <ElevadorCartao config={config} /> : null
    case 'balanca':
      return config.fruits ? <BalancasCartao config={config} /> : null
    case 'malha':
      return <FiguraCartao config={config} />
    default:
      return null
  }
}
