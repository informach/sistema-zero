'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'

/**
 * Peças comuns do acampamento 4 (E13–E16, laranja): as cores do tema D do protótipo, a letra
 * grande, o botão de − e +, as cartas de algarismos e o fundo do brinquedo.
 */
export const M4 = {
  ilha: 'var(--fg-ilha, #c2410c)',
  ilhaEscura: 'var(--fg-ilha-escura, #8f2f08)',
  fundo: '#fff7f1',
  claro: '#fbe6d8',
  linha: '#f6cdb3',
  borda: '#eab08d',
  funda: '#7a2806',
  tinta: '#0f1a33',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  madeira: '#e8d3b0',
  madeiraBorda: '#c9a978',
  madeiraTexto: '#7a5a2b',
} as const

export const BALOO_M4: CSSProperties = {
  fontFamily: "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)",
  fontWeight: 800,
  lineHeight: 1.05,
}
export const NUNITO_M4: CSSProperties = {
  fontFamily: "var(--font-nunito, 'Nunito'), var(--font-sans, sans-serif)",
  fontWeight: 900,
}

/** Anéis do protótipo: certo (verde), errado (vermelho), neutro e o alvo escolhido. */
export const ANEL = {
  certo: `0 0 0 5px ${M4.verde}, 0 6px 0 5px ${M4.verdeEscuro}`,
  errado: `0 0 0 5px ${M4.vermelho}, 0 6px 0 5px ${M4.vermelhoEscuro}`,
  neutro: `0 0 0 3px ${M4.borda}, 0 6px 0 3px ${M4.borda}`,
  alvo: `0 0 0 5px ${M4.amarelo}, 0 5px 0 5px ${M4.amareloEscuro}`,
  carta: '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9',
} as const

/** O fundo do brinquedo (o palco do canvas): creme, cantos redondos, contorno laranja. */
export function PalcoM4({
  children,
  className,
  style,
}: Readonly<{ children: ReactNode; className?: string; style?: CSSProperties }>) {
  return (
    <div
      className={cn('relative w-full rounded-[28px] p-4 sm:p-5', className)}
      style={{
        background: M4.fundo,
        boxShadow: `0 0 0 3px ${M4.borda}, 0 8px 0 3px #d9946b`,
        color: M4.tinta,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

/** O − e o + grandes (84 px), como no protótipo. */
export function MaisMenos({
  sinal,
  label,
  disabled,
  onClick,
  cheio = false,
  tamanho = 84,
}: Readonly<{
  sinal: '-' | '+'
  label: string
  disabled?: boolean
  onClick: () => void
  /** O + cheio (laranja) dos controles do cofre. */
  cheio?: boolean
  tamanho?: number
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid shrink-0 place-items-center transition active:translate-y-1 disabled:opacity-50"
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho * 0.3,
        background: cheio ? M4.ilha : sinal === '-' && tamanho < 84 ? M4.claro : '#fff',
        boxShadow: cheio
          ? `0 5px 0 ${M4.ilhaEscura}`
          : tamanho < 84
            ? `0 5px 0 ${M4.borda}`
            : `0 0 0 3px ${M4.borda}, 0 7px 0 3px ${M4.borda}`,
      }}
    >
      <svg width={tamanho * 0.48} height={tamanho * 0.48} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d={sinal === '-' ? 'M5 12h14' : 'M12 5v14M5 12h14'}
          stroke={cheio ? '#fff' : M4.ilha}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

/**
 * As cartas de algarismos do protótipo (140 × 120, o número grande). A escolhida fica verde ou
 * vermelha conforme a conferência (`marks` com `carta-N`).
 */
export function CartasM4({
  options,
  value,
  marks,
  disabled,
  onPick,
}: Readonly<{
  options: readonly number[]
  value: number | null
  marks: ReadonlySet<string>
  disabled: boolean
  onPick: (value: number) => void
}>) {
  return (
    <fieldset className="flex flex-wrap justify-center gap-4" disabled={disabled}>
      <legend className="sr-only">Cartas com números</legend>
      {options.map((option) => {
        const on = value === option
        const ruim = on && marks.has(`carta-${option}`)
        return (
          <button
            key={option}
            type="button"
            aria-label={`Carta ${option}`}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn(
              'grid place-items-center transition active:translate-y-1',
              ruim && 'fg-wrong',
            )}
            style={{
              ...BALOO_M4,
              width: 140,
              height: 120,
              borderRadius: 28,
              fontSize: 60,
              color: M4.funda,
              background: ruim ? M4.vermelhoClaro : on ? '#fff3c4' : '#fff',
              boxShadow: ruim ? ANEL.errado : on ? ANEL.alvo : ANEL.carta,
            }}
          >
            {option}
          </button>
        )
      })}
    </fieldset>
  )
}

/** A figura do cartão A–E: o desenho do protótipo (1104 × 262), largura toda. */
export function FiguraM4({
  label,
  pergunta,
  children,
}: Readonly<{ label: string; pergunta: string; children: ReactNode }>) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 1104 262"
      className="block h-auto w-full"
      style={{ maxHeight: 262 }}
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill={M4.fundo} />
      <text
        x="552"
        y="44"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-nunito, 'Nunito'), sans-serif" }}
        fontWeight="900"
        fontSize="27"
        fill={M4.tinta}
      >
        {pergunta}
      </text>
      {children}
    </svg>
  )
}
