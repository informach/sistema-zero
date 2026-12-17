import type { ReactNode } from 'react'

export const TINTA = '#0f1a33'
export const AZUL = '#1b5cf3'
export const AZUL_CLARO = '#c4d5fb'
export const CINZA = '#46536e'

/** Formas desenhadas em torno de (0, 0), cabendo num quadrado de 52. */
export const FORMAS: Readonly<Record<string, ReactNode>> = {
  estrela: (
    <path
      d="M0 -20 L5.9 -6.5 20 -6.2 9.5 3.6 12.4 18 0 10 -12.4 18 -9.5 3.6 -20 -6.2 -5.9 -6.5Z"
      fill="#ffc02e"
      stroke={TINTA}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  ),
  lua: (
    <path
      d="M6 -19 A20 20 0 1 0 6 19 A15 15 0 1 1 6 -19Z"
      fill="#9aa6bd"
      stroke={TINTA}
      strokeWidth="2.5"
    />
  ),
  sol: (
    <>
      <circle r="11" fill="#f97316" stroke={TINTA} strokeWidth="2.5" />
      <path
        d="M0 -20V-15M0 15V20M-20 0H-15M15 0H20M-14 -14L-11 -11M11 11L14 14M-14 14L-11 11M11 -11L14 -14"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  nuvem: (
    <path
      d="M-16 8 A8 8 0 0 1 -12 -6 A10 10 0 0 1 6 -10 A9 9 0 0 1 18 2 A7 7 0 0 1 14 12 H-12 A6 6 0 0 1 -16 8Z"
      fill="#e2e8f0"
      stroke={TINTA}
      strokeWidth="2.5"
    />
  ),
  coracao: (
    <path
      d="M0 16 C-16 6 -20 -4 -14 -12 C-8 -18 -2 -14 0 -8 C2 -14 8 -18 14 -12 C20 -4 16 6 0 16Z"
      fill="#f368a6"
      stroke={TINTA}
      strokeWidth="2.5"
    />
  ),
  bola: <circle r="17" fill="#1b5cf3" stroke={TINTA} strokeWidth="2.5" />,
  quadrado: (
    <rect
      x="-16"
      y="-16"
      width="32"
      height="32"
      rx="3"
      fill="#16a34a"
      stroke={TINTA}
      strokeWidth="2.5"
    />
  ),
  triangulo: (
    <path
      d="M0 -19 L18 15 H-18Z"
      fill="#8b5cf6"
      stroke={TINTA}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  ),
}

export const ROTACAO_DA_SETA: Readonly<Record<string, number>> = {
  cima: -90,
  direita: 0,
  baixo: 90,
  esquerda: 180,
  diagonal: -45,
}

export function SetaDesenho({ cor = AZUL }: Readonly<{ cor?: string }>) {
  return (
    <path
      d="M-30 -9 H8 V-24 L34 0 L8 24 V9 H-30Z"
      fill={cor}
      stroke={TINTA}
      strokeWidth="3"
      strokeLinejoin="round"
    />
  )
}

/** Desenho da alternativa (forma ou seta) num quadrado de `tamanho` px. */
export function AlternativaDesenho({
  visual,
  tamanho,
}: Readonly<{
  visual: Readonly<{ kind: 'forma'; shape: string } | { kind: 'seta'; arrow: string }>
  tamanho: number
}>) {
  if (visual.kind === 'forma')
    return (
      <svg width={tamanho} height={tamanho} viewBox="-26 -26 52 52" aria-hidden="true">
        {FORMAS[visual.shape]}
      </svg>
    )
  return (
    <svg width={tamanho} height={tamanho} viewBox="-40 -40 80 80" aria-hidden="true">
      <g transform={`rotate(${ROTACAO_DA_SETA[visual.arrow] ?? 0})`}>
        <SetaDesenho />
      </g>
    </svg>
  )
}

export function Txt({
  x,
  y,
  children,
  size = 26,
  fill = TINTA,
  anchor = 'middle',
  weight = 800,
}: Readonly<{
  x: number
  y: number
  children: ReactNode
  size?: number
  fill?: string
  anchor?: 'start' | 'middle' | 'end'
  weight?: number
}>) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily="'Baloo 2', sans-serif"
      fontWeight={weight}
      fontSize={size}
      fill={fill}
    >
      {children}
    </text>
  )
}

/** Leitura segura dos valores públicos do desenho, com o padrão do canvas quando faltar. */
export type Valores = Readonly<Record<string, unknown>>
export const num = (v: Valores, chave: string, padrao: number) => {
  const x = v[chave]
  return typeof x === 'number' && Number.isFinite(x) ? x : padrao
}
export const txt = (v: Valores, chave: string, padrao: string) => {
  const x = v[chave]
  return typeof x === 'string' ? x : padrao
}
export const lista = <T,>(v: Valores, chave: string, padrao: readonly T[]): readonly T[] => {
  const x = v[chave]
  return Array.isArray(x) ? (x as T[]) : padrao
}
