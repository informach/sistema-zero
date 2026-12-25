'use client'

import type { CSSProperties, ReactNode, RefObject } from 'react'
import { cn } from '../../../../lib/cn'
import type { useFaiscaDrag } from '../faisca-game-kit'
import { em, Quadro } from './m1-pecas'
import { M4 } from './m4-comum'

/**
 * Peças comuns do Explorador Intermediário · acampamento 4 (I13–I16, laranja, tema D do canvas).
 * Os jogos desenham em coordenadas do palco do protótipo: 1152 × 552 no computador e 366 × 552 no
 * celular em pé (`useRetrato`), dentro de um `Quadro` que encolhe inteiro quando falta largura.
 */

export const I4 = {
  ...M4,
  ilha: 'var(--fg-ilha, #c2410c)',
  ilhaEscura: 'var(--fg-ilha-escura, #8f2f08)',
  fundo: '#fff7f1',
  claro: '#fbe6d8',
  linha: '#f6cdb3',
  borda: '#eab08d',
  funda: '#7a2806',
  marrom: '#7a5428',
  cinza: '#46536e',
  amareloClaro: '#fff3c4',
} as const

/** O palco de cada formato (as medidas do protótipo). */
export const PALCO = {
  largo: { W: 1152, H: 552 },
  retrato: { W: 366, H: 552 },
} as const

export const BALOO4: CSSProperties = {
  fontFamily: "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)",
  fontWeight: 800,
  lineHeight: 1.1,
}
export const NUNITO4: CSSProperties = {
  fontFamily: "var(--font-nunito, 'Nunito'), var(--font-sans, sans-serif)",
  fontWeight: 900,
  lineHeight: 1.15,
}

export const ANEL4 = {
  certo: `0 0 0 5px ${M4.verde}, 0 7px 0 5px ${M4.verdeEscuro}`,
  errado: `0 0 0 5px ${M4.vermelho}, 0 7px 0 5px ${M4.vermelhoEscuro}`,
  escolhido: `0 0 0 5px ${M4.amarelo}, 0 7px 0 5px ${M4.amareloEscuro}`,
  carta: '0 0 0 3px #d6deea, 0 7px 0 3px #b9c6d9',
  branco: '0 0 0 3px #eab08d, 0 6px 0 3px #eab08d',
  alerta: '0 0 0 5px #e8a317, 0 6px 0 5px #b98100',
} as const

/**
 * O palco do jogo: o `Quadro` do tamanho do protótipo, numa caixa que corta o que passa dele. Sem
 * o corte, no primeiro quadro (antes de o `Quadro` medir a escala) o desenho inteiro empurra a
 * página e o palco do Kids guarda essa sobra como espaço abaixo dele (o jogo fica pequeno).
 */
export function Palco4({
  medida,
  largura,
  altura,
  children,
}: Readonly<{
  medida: RefObject<HTMLDivElement | null>
  largura: number
  altura: number
  children: ReactNode
}>) {
  return (
    <div ref={medida} style={{ overflow: 'hidden', paddingBottom: 10 }}>
      <Quadro largura={largura} altura={altura} fundo="transparent" borda={false}>
        {children}
      </Quadro>
    </div>
  )
}

/** Texto do palco (Baloo, posição absoluta). */
export function Texto({
  x,
  y,
  w,
  size,
  cor = I4.funda,
  children,
  style,
  live = false,
}: Readonly<{
  x: number
  y: number
  w?: number
  size: number
  cor?: string
  children: ReactNode
  style?: CSSProperties
  live?: boolean
}>) {
  return (
    <span
      aria-live={live ? 'polite' : undefined}
      style={{ ...BALOO4, ...em(x, y, w), fontSize: size, color: cor, ...style }}
    >
      {children}
    </span>
  )
}

/** O botão do brinquedo (branco com degrau, ou laranja cheio quando é a ação principal). */
export function Botao4({
  label,
  onClick,
  disabled,
  primario = false,
  x,
  y,
  w,
  h,
  size = 22,
  children,
  className,
  style,
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  primario?: boolean
  x: number
  y: number
  w: number
  h: number
  size?: number
  children?: ReactNode
  className?: string
  style?: CSSProperties
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2 transition active:translate-y-1 disabled:opacity-60',
        className,
      )}
      style={{
        ...BALOO4,
        ...em(x, y, w, h),
        borderRadius: 20,
        padding: '0 14px',
        fontSize: size,
        color: primario ? '#fff' : I4.funda,
        background: primario ? I4.ilha : '#fff',
        boxShadow: primario ? `0 6px 0 ${I4.ilhaEscura}` : ANEL4.branco,
        ...style,
      }}
    >
      {children ?? label}
    </button>
  )
}

/** O − e o + do protótipo (branco, contorno laranja). */
export function MaisMenos4({
  sinal,
  label,
  onClick,
  disabled,
  size,
}: Readonly<{
  sinal: '-' | '+'
  label: string
  onClick: () => void
  disabled?: boolean
  size: number
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid shrink-0 place-items-center transition active:translate-y-1 disabled:opacity-60"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size / 3),
        background: '#fff',
        boxShadow: ANEL4.branco,
      }}
    >
      <svg width={size / 2} height={size / 2} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d={sinal === '-' ? 'M5 12h14' : 'M12 5v14M5 12h14'}
          stroke={I4.ilha}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

/**
 * As cartas de algarismos (o protótipo `cartas_html`): a escolhida fica amarela; a que a
 * conferência marcou (`carta-N`) fica vermelha e treme.
 */
export function Cartas4({
  options,
  escolha,
  marks,
  disabled,
  onPick,
  x,
  y,
  w,
  h,
  size,
  gap,
  largura,
  legenda,
}: Readonly<{
  options: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  disabled: boolean
  onPick: (value: number) => void
  x: number
  y: number
  w: number
  h: number
  size: number
  gap: number
  /** Largura da caixa (as cartas quebram linha dentro dela). */
  largura?: number
  legenda: string
}>) {
  return (
    <fieldset
      disabled={disabled}
      className="m-0 flex min-w-0 flex-wrap border-0 p-0"
      style={{ ...em(x, y, largura), gap, zIndex: 30 }}
    >
      <legend className="sr-only">{legenda}</legend>
      {options.map((option) => {
        const on = escolha === option
        const ruim = on && marks.has(`carta-${option}`)
        return (
          <button
            key={option}
            type="button"
            aria-label={String(option)}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn('transition active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...BALOO4,
              width: w,
              height: h,
              borderRadius: Math.min(28, Math.round(h / 4)),
              fontSize: size,
              color: I4.funda,
              background: ruim ? M4.vermelhoClaro : on ? I4.amareloClaro : '#fff',
              boxShadow: ruim ? ANEL4.errado : on ? ANEL4.escolhido : ANEL4.carta,
            }}
          >
            {option}
          </button>
        )
      })}
    </fieldset>
  )
}

type Bound = ReturnType<ReturnType<typeof useFaiscaDrag>['bind']>

/** Mistura o `bind` do arraste com uma posição absoluta (o `bind` sozinho põe `relative`). */
export function arrastavel(
  bound: Bound,
  style: CSSProperties,
): Omit<Bound, 'style'> & { style: CSSProperties } {
  return {
    ...bound,
    style: {
      ...style,
      ...(bound.style ? { transform: bound.style.transform, zIndex: 60 } : {}),
      touchAction: 'none',
    },
  }
}

/** A figura do cartão no formato do protótipo: 1104 × 262 (largo) ou 342 × 236 (celular). */
export function FiguraI4({
  retrato,
  label,
  recorte,
  children,
}: Readonly<{
  retrato: boolean
  label: string
  /** O pedaço desenhado (de onde a onde, na altura): a pergunta fica só no balão do Zappy. */
  recorte: readonly [de: number, ate: number]
  children: ReactNode
}>) {
  const w = retrato ? 342 : 1104
  const [topo, fim] = recorte
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 ${topo} ${w} ${fim - topo}`}
      className="mx-auto block h-auto w-full"
      style={{ maxWidth: w }}
    >
      <rect y={topo} width={w} height={fim - topo} rx={retrato ? 18 : 22} fill={I4.fundo} />
      {children}
    </svg>
  )
}

/** Texto de SVG das figuras (Nunito 900 ou Baloo 800). */
export function TextoSvg({
  x,
  y,
  size,
  children,
  anchor = 'middle',
  baloo = false,
  cor = I4.tinta,
}: Readonly<{
  x: number
  y: number
  size: number
  children: ReactNode
  anchor?: 'start' | 'middle' | 'end'
  baloo?: boolean
  cor?: string
}>) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontWeight={baloo ? 800 : 900}
      fontSize={size}
      style={{ fontFamily: (baloo ? BALOO4 : NUNITO4).fontFamily, fill: cor }}
    >
      {children}
    </text>
  )
}
