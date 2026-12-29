'use client'

import type { MomentoDaEspera } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import { useMenosMovimento } from '@sistemazero/member-shell/lib/use-menos-movimento'
import {
  BedDouble,
  CalendarDays,
  CircleUserRound,
  Gamepad2,
  type LucideIcon,
  Map as Mapa,
  Music,
  Puzzle,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { ToolArtDesenho } from '../tool-art'

/**
 * O que aparece ao lado do Zappy em cada espera. As quatro ferramentas, a atividade e o livro têm
 * um desenho que se monta; o resto, o ladrilho do lugar.
 *
 * ⚠️ O movimento é SMIL no próprio SVG (um relógio só, sem CSS). Com "Menos movimento" nada se mexe
 * e o desenho fica pronto.
 */

/** Uma volta do desenho, em segundos. */
const VOLTA = 4.2

function Acende({ vez }: { vez: number }) {
  return (
    <animate
      attributeName="opacity"
      values="0;1;1;0"
      keyTimes="0;0.12;0.78;1"
      dur={`${VOLTA}s`}
      begin={`${0.3 + vez * 0.7}s`}
      repeatCount="indefinite"
    />
  )
}

/** Cai e encaixa no lugar: os blocos, os cubos e os cartões. */
function Cai({ vez }: { vez: number }) {
  return (
    <>
      <animateTransform
        attributeName="transform"
        type="translate"
        values="0 -120;0 0;0 -6;0 0;0 0;0 0"
        keyTimes="0;0.14;0.18;0.22;0.96;1"
        dur={`${VOLTA}s`}
        begin={`${vez * 0.45}s`}
        repeatCount="indefinite"
      />
      <animate
        attributeName="opacity"
        values="0;1;1;0;0"
        keyTimes="0;0.14;0.86;0.96;1"
        dur={`${VOLTA}s`}
        begin={`${vez * 0.45}s`}
        repeatCount="indefinite"
      />
    </>
  )
}

/** A curva do risco e do pincel: os dois precisam andar juntos. */
const JUNTOS = {
  keyTimes: '0;0.85;1',
  calcMode: 'spline',
  keySplines: '0.45 0.1 0.55 0.9;0 0 1 1',
  repeatCount: 'indefinite',
} as const

const Risca = ({ dur = VOLTA, vez = 0 }: { dur?: number; vez?: number }) => (
  <animate
    attributeName="stroke-dashoffset"
    values="1;0;0"
    {...JUNTOS}
    dur={`${dur}s`}
    begin={`${vez * 0.3}s`}
  />
)

type Desenho = (parado: boolean) => ReactNode

const BLOCOS = [
  ['amarelo', 210],
  ['roxo', 240],
  ['verde', 176],
] as const

const blocos: Desenho = (parado) =>
  BLOCOS.map(([cor, largura], vez) => {
    const forma = `M0 8a8 8 0 0 1 8-8h22l6 7h22l6-7h${largura - 72}a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8H64l-6 7H36l-6-7H8a8 8 0 0 1-8-8z`
    return (
      <g key={cor} transform={`translate(6 ${8 + vez * 58})`}>
        <g>
          {parado ? null : <Cai vez={vez} />}
          <path d={forma} fill={`var(--kz-${cor}-degrau)`} transform="translate(0 6)" />
          <path d={forma} fill={`var(--kz-${cor})`} />
          <rect x="18" y="19" width={60 + vez * 8} height="11" rx="5.5" fill="#fff" />
          <rect
            x={92 + vez * 8}
            y="16"
            width="38"
            height="17"
            rx="8.5"
            fill="#fff"
            opacity="0.55"
          />
        </g>
      </g>
    )
  })

const RISCO = 'M34 118C60 44 102 44 122 96s62 57 88-10c10-26 20-26 26-18'

const pincel: Desenho = (parado) => (
  <>
    <rect
      x="8"
      y="24"
      width="244"
      height="158"
      rx="14"
      fill="var(--kz-roxo-degrau)"
      opacity="0.25"
    />
    <rect x="8" y="18" width="244" height="158" rx="14" fill="#fff" />
    <path
      d={RISCO}
      pathLength={1}
      fill="none"
      stroke="var(--kz-roxo)"
      strokeWidth="12"
      strokeLinecap="round"
      strokeDasharray="1"
      strokeDashoffset={parado ? 0 : 1}
    >
      {parado ? null : <Risca />}
    </path>
    <g transform={parado ? 'translate(204 88)' : undefined}>
      {parado ? null : (
        <animateMotion path={RISCO} keyPoints="0;1;1" {...JUNTOS} dur={`${VOLTA}s`} />
      )}
      {/* A ponta do pincel da ferramenta fica em (5, 87) do desenho dela. */}
      <g transform="translate(-4 -68) scale(0.78)">
        <ToolArtDesenho tool="pinta" />
      </g>
    </g>
  </>
)

const CUBOS = [
  [22, 74],
  [132, 74],
  [77, 12],
] as const

const cubos: Desenho = (parado) => (
  <>
    <ellipse cx="130" cy="168" rx="122" ry="18" fill="var(--kz-teal)" opacity="0.18" />
    {CUBOS.map(([x, y], vez) => (
      <g key={x} transform={`translate(${x} ${y}) scale(0.88)`}>
        <g>
          {parado ? null : <Cai vez={vez} />}
          <path d="M60 0 120 34 60 68 0 34Z" fill="#3ed1bf" />
          <path d="M0 34 60 68v50L0 84Z" fill="#07acb0" />
          <path d="M120 34 60 68v50l60-34Z" fill="#0a7889" />
        </g>
      </g>
    ))}
  </>
)

const CARTOES = [
  ['amarelo', -5, 'M39 26v26M26 39h26'],
  ['rosa', 3, 'M27 44q12 14 24 0M30 30h.01M48 30h.01'],
  ['azul', -3, 'M25 39h28M42 28l11 11-11 11'],
] as const

const cartoes: Desenho = (parado) =>
  CARTOES.map(([cor, giro, figura], vez) => (
    <g
      key={cor}
      transform={`translate(${5 + vez * 86} ${32 + (vez % 2) * 14}) rotate(${giro} 39 56)`}
    >
      <g>
        {parado ? null : <Cai vez={vez} />}
        <rect y="5" width="78" height="112" rx="12" fill={`var(--kz-${cor}-degrau)`} />
        <rect width="78" height="112" rx="12" fill="#fff" />
        <path d="M0 12A12 12 0 0 1 12 0h54a12 12 0 0 1 12 12v60H0Z" fill={`var(--kz-${cor})`} />
        <path
          d={figura}
          fill="none"
          stroke="#fff"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="12" y="82" width="54" height="7" rx="3.5" fill="var(--sz-line)" />
        <rect x="12" y="95" width="34" height="7" rx="3.5" fill="var(--sz-line)" />
      </g>
    </g>
  ))

const ESTRELA =
  'M12 2.4l2.95 6.1 6.65.93-4.84 4.64 1.18 6.6L12 17.5l-5.94 3.17 1.18-6.6L2.4 9.43l6.65-.93z'

const estrelas: Desenho = (parado) =>
  [0, 1, 2].map((vez) => (
    <g key={vez} transform={`translate(${vez * 86} ${vez === 1 ? 22 : 62}) scale(3.7)`}>
      <path
        d={ESTRELA}
        fill="#fff"
        stroke="var(--kz-verde)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d={ESTRELA}
        fill="var(--kz-amarelo)"
        stroke="var(--kz-verde)"
        strokeWidth="1.1"
        strokeLinejoin="round"
        opacity={parado ? 1 : 0}
      >
        {parado ? null : <Acende vez={vez} />}
      </path>
    </g>
  ))

const livro: Desenho = (parado) => (
  <>
    <g fill="#fff" stroke="var(--kz-laranja)" strokeWidth="6" strokeLinejoin="round">
      <path d="M130 44C96 22 42 22 6 34v122c36-12 90-12 124 10Z" />
      <path d="M130 44c34-22 88-22 124-10v122c-36-12-90-12-124 10Z" />
    </g>
    <g
      fill="none"
      stroke="var(--kz-amarelo)"
      strokeWidth="7"
      strokeLinecap="round"
      strokeDasharray="1"
      strokeDashoffset={parado ? 0 : 1}
    >
      {[0, 1, 2].map((linha) => (
        <g key={linha}>
          <path d={`M28 ${64 + linha * 27}q46-10 80 5`} pathLength={1}>
            {parado ? null : <Risca dur={3} vez={linha} />}
          </path>
          <path d={`M152 ${69 + linha * 27}q34-15 80-5`} pathLength={1}>
            {parado ? null : <Risca dur={3} vez={linha + 3} />}
          </path>
        </g>
      ))}
    </g>
  </>
)

type Espera = Readonly<{ cor: CorDeFuncao; desenho?: Desenho; icone?: LucideIcon }>

const ESPERAS: Readonly<Record<MomentoDaEspera, Espera>> = {
  estudio: { cor: 'azul', desenho: blocos },
  pinta: { cor: 'roxo', desenho: pincel },
  molda: { cor: 'teal', desenho: cubos },
  cenarios: { cor: 'teal', desenho: cubos },
  pensa: { cor: 'laranja', desenho: cartoes },
  sonora: { cor: 'rosa', icone: Music },
  jogo: { cor: 'azul', icone: Gamepad2 },
  atividade: { cor: 'verde', desenho: estrelas },
  mapa: { cor: 'verde', icone: Mapa },
  livro: { cor: 'laranja', desenho: livro },
  personagem: { cor: 'laranja', icone: CircleUserRound },
  quarto: { cor: 'laranja', icone: BedDouble },
  oficina: { cor: 'teal', icone: CalendarDays },
  pecas: { cor: 'azul', icone: Puzzle },
  confere: { cor: 'azul', icone: Gamepad2 },
}

export const corDaEspera = (momento: MomentoDaEspera): CorDeFuncao => ESPERAS[momento].cor

/** A cor e a figura de uma espera, prontas para a peça `Espera`. Com `capa`, a capa do jogo. */
export function useFiguraDaEspera(momento: MomentoDaEspera, capa?: string | null) {
  const parado = useMenosMovimento()
  const { cor, desenho, icone } = ESPERAS[momento]
  if (capa) return { cor, figura: <img src={capa} alt="" /> }
  if (!desenho) return { cor, icone }
  return {
    cor,
    figura: (
      <svg viewBox="0 0 260 190" aria-hidden>
        {desenho(parado)}
      </svg>
    ),
  }
}
