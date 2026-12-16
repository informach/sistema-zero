'use client'

import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'

/**
 * Peças de desenho do grupo A do Faísca Avançado (jogos 01–04), com as cores e medidas dos
 * protótipos do canvas (ilha 1, azul). As cores da ilha vêm das variáveis do host
 * (`--fg-ilha*`); sem elas, o azul do protótipo.
 */

export const COR = {
  ilha: 'var(--fg-ilha, #1b5cf3)',
  ilhaEscura: 'var(--fg-ilha-escura, #1343b8)',
  ilhaLinha: 'var(--fg-ilha-linha, #a9c0f0)',
  azul: '#1b5cf3',
  azulClaro: '#c4d5fb',
  tinta: '#0f1a33',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  cinza: '#9fb3c8',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
} as const

/** O anel de “acendeu” (a dica ou a conta que o Zappy aponta). */
export const ANEL_ACESO = '0 0 0 7px #f36a2b, 0 0 26px 8px rgba(243,106,43,.55)'
/** O anel do que está escolhido (a criança, a conta do bloco). */
export const ANEL_ESCOLHIDO = '0 0 0 5px #ffc02e, 0 5px 0 5px #b98100'
/** O botão branco com degrau, como os do canvas. */
export const SOMBRA_BOTAO = `0 0 0 3px ${COR.borda}, 0 5px 0 3px ${COR.bordaFundo}`

/** A família da Baloo 2: a variável do app (ou da prévia) e, se faltar, o nome dela. */
export const FONTE_BALOO = "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)"

/** A fonte dos números grandes do canvas (Baloo 2). */
export const BALOO: CSSProperties = {
  fontFamily: FONTE_BALOO,
  fontWeight: 800,
  lineHeight: 1,
}

/**
 * O fundo do brinquedo (o palco do canvas, 1152 × 552): cantos redondos, a cor da cena e os
 * enfeites atrás (`fundo`). O conteúdo vai por cima, em fluxo normal.
 */
export function Cena({
  cor,
  fundo,
  children,
  className,
  style,
}: Readonly<{
  cor: string
  fundo?: ReactNode
  children: ReactNode
  className?: string
  style?: CSSProperties
}>) {
  return (
    <div
      className={cn('relative isolate overflow-hidden rounded-[28px]', className)}
      style={{ background: cor, ...style }}
    >
      {fundo ? (
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          {fundo}
        </div>
      ) : null}
      {children}
    </div>
  )
}

/**
 * Um desenho de medida fixa (largura × altura, as do canvas) que, numa largura menor (o celular),
 * encolhe inteiro, na proporção, em vez de ser cortado. A altura acompanha a largura na hora (pela
 * proporção), então o palco mede certo; o desenho de dentro segue numa escala.
 */
export function Encolhe({
  largura,
  altura,
  children,
  className,
}: Readonly<{
  largura: number
  altura: number
  children: ReactNode
  /** Classes a mais (ex.: uma largura máxima menor no celular). */
  className?: string
}>) {
  const caixa = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const medir = () => {
      const agora = el.clientWidth ? Math.min(1, el.clientWidth / largura) : 1
      setEscala((antes) => (Math.abs(antes - agora) < 0.002 ? antes : agora))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [largura])
  return (
    <div
      ref={caixa}
      className={cn('relative max-w-full', className)}
      style={{
        width: largura,
        minWidth: 0,
        flexShrink: 1,
        aspectRatio: `${largura} / ${altura}`,
      }}
    >
      <div
        className="absolute top-0 left-0"
        style={{
          width: largura,
          height: altura,
          transform: escala < 1 ? `scale(${escala})` : undefined,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** O número numa bolinha escura (o andar, a figura 4). */
export function Selo({
  children,
  size = 48,
  font = 28,
  cor = COR.tinta,
  style,
}: Readonly<{
  children: ReactNode
  size?: number
  font?: number
  cor?: string
  style?: CSSProperties
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...BALOO,
        width: size,
        height: size,
        borderRadius: '50%',
        background: cor,
        color: '#fff',
        fontSize: font,
        display: 'grid',
        placeItems: 'center',
        flex: 'none',
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/** As bolinhas das cartas de número do canvas (`dotsDe`), na caixa de 150 × 150. */
const PONTOS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[62, 52]],
  2: [
    [30, 26],
    [94, 78],
  ],
  3: [
    [24, 20],
    [62, 52],
    [100, 84],
  ],
  4: [
    [30, 26],
    [94, 26],
    [30, 78],
    [94, 78],
  ],
  5: [
    [26, 20],
    [98, 20],
    [62, 52],
    [26, 84],
    [98, 84],
  ],
  6: [
    [30, 16],
    [94, 16],
    [30, 52],
    [94, 52],
    [30, 88],
    [94, 88],
  ],
  7: [
    [30, 14],
    [94, 14],
    [30, 50],
    [62, 50],
    [94, 50],
    [30, 86],
    [94, 86],
  ],
  8: [
    [22, 18],
    [62, 18],
    [102, 18],
    [42, 52],
    [82, 52],
    [22, 86],
    [62, 86],
    [102, 86],
  ],
  9: [
    [22, 16],
    [62, 16],
    [102, 16],
    [22, 52],
    [62, 52],
    [102, 52],
    [22, 88],
    [62, 88],
    [102, 88],
  ],
  10: [
    [14, 20],
    [46, 20],
    [78, 20],
    [110, 20],
    [30, 52],
    [94, 52],
    [14, 84],
    [46, 84],
    [78, 84],
    [110, 84],
  ],
  11: [
    [14, 16],
    [46, 16],
    [78, 16],
    [110, 16],
    [30, 52],
    [62, 52],
    [94, 52],
    [14, 88],
    [46, 88],
    [78, 88],
    [110, 88],
  ],
  12: [
    [14, 16],
    [46, 16],
    [78, 16],
    [110, 16],
    [14, 52],
    [46, 52],
    [78, 52],
    [110, 52],
    [14, 88],
    [46, 88],
    [78, 88],
    [110, 88],
  ],
}

export function pontosDe(n: number): readonly (readonly [number, number])[] {
  const fixed = PONTOS[n]
  if (fixed) return fixed
  // Fora da tabela: em fileiras de quatro.
  return Array.from({ length: n }, (_, i) => [14 + (i % 4) * 32, 8 + Math.floor(i / 4) * 26])
}

/**
 * As cartas de número do canvas (150 × 150, bolinhas azuis e o algarismo no canto). A escolhida
 * fica com o anel da ilha; a que o servidor marcou (`carta-n`) fica vermelha e treme.
 */
export function CartasDeNumero({
  options,
  value,
  disabled,
  marks,
  label,
  onPick,
  grade,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  label: string
  onPick: (value: number) => void
  /** Classes a mais da grade (ex.: as quatro numa linha, embaixo do prédio). */
  grade?: string
}>) {
  return (
    <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">{label}</legend>
      <div className={cn('grid grid-cols-2 gap-[18px]', grade)}>
        {options.map((option) => {
          const chosen = value === option
          const wrong = chosen && marks.has(`carta-${option}`)
          return (
            <button
              key={option}
              type="button"
              aria-label={String(option)}
              aria-pressed={chosen}
              onClick={() => onPick(option)}
              className={cn('relative active:translate-y-1', wrong && 'fg-wrong')}
              style={{
                width: 150,
                height: 150,
                borderRadius: 30,
                background: wrong ? '#fde8e6' : chosen ? '#e2ebff' : '#fff',
                boxShadow: wrong
                  ? `0 0 0 5px ${COR.vermelho}, 0 8px 0 5px ${COR.vermelhoEscuro}`
                  : chosen
                    ? `0 0 0 5px ${COR.ilha}, 0 8px 0 5px ${COR.ilhaEscura}`
                    : `0 0 0 3px ${COR.borda}, 0 8px 0 3px ${COR.bordaFundo}`,
              }}
            >
              {pontosDe(option).map(([x, y]) => (
                <span
                  key={`${x}-${y}`}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: COR.azul,
                  }}
                />
              ))}
              <span
                aria-hidden="true"
                style={{
                  ...BALOO,
                  position: 'absolute',
                  right: 12,
                  bottom: 8,
                  fontSize: 26,
                  color: '#0a2a7a',
                }}
              >
                {option}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/**
 * O botão grande da cena (Subir, Voltar o filme, Guardar): azul da ilha, com o ícone num
 * quadradinho branco, como os do rodapé do canvas.
 */
export function BotaoDaCena({
  label,
  icon,
  children,
  onClick,
  disabled,
  tom = 'ilha',
}: Readonly<{
  label: string
  icon: ReactNode
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  tom?: 'ilha' | 'verde'
}>) {
  const fundo = tom === 'verde' ? COR.verde : COR.ilha
  const degrau = tom === 'verde' ? COR.verdeEscuro : COR.ilhaEscura
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center gap-3 whitespace-nowrap text-white transition active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        height: 84,
        borderRadius: 28,
        padding: '0 30px 0 16px',
        background: fundo,
        fontSize: 30,
        boxShadow: `0 8px 0 ${degrau}`,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 54,
          height: 54,
          borderRadius: 17,
          background: '#fff',
          display: 'grid',
          placeItems: 'center',
          color: fundo,
        }}
      >
        {icon}
      </span>
      {children}
    </button>
  )
}

/** O tique do Guardar/Conferir. */
export function IconeTique() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="3.4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** O sol e a nuvem do céu (montanha-russa e filas). */
export function CeuDoParque({ chao = 132 }: Readonly<{ chao?: number }>) {
  return (
    <>
      <svg
        width="176"
        height="58"
        viewBox="79 20 176 58"
        aria-hidden="true"
        style={{ position: 'absolute', left: 79, top: 20 }}
      >
        <ellipse cx="160" cy="54" rx="80" ry="22" fill="#fff" />
        <ellipse cx="210" cy="42" rx="44" ry="20" fill="#fff" />
      </svg>
      <svg
        width="76"
        height="76"
        viewBox="0 0 76 76"
        aria-hidden="true"
        style={{ position: 'absolute', right: 34, top: 22 }}
      >
        <circle cx="38" cy="38" r="38" fill="#ffd966" />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: chao,
          background: '#c9e7b8',
        }}
      />
    </>
  )
}
