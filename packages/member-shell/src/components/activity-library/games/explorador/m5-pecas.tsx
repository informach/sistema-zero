'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'

/**
 * Peças de desenho do acampamento 5 do Explorador (E17–E18, vinho), com as cores e medidas dos
 * protótipos do canvas. As cores do acampamento vêm das variáveis do host (`--fg-ilha*`); sem
 * elas, o vinho do protótipo.
 */
export const M5_COR = {
  ilha: 'var(--fg-ilha, #a3195b)',
  escura: 'var(--fg-ilha-escura, #741040)',
  clara: 'var(--fg-ilha-clara, #f7deea)',
  linha: 'var(--fg-ilha-linha, #e0a0bf)',
  /** O tom mais fundo do texto (#5e0d33 no protótipo). */
  funda: 'color-mix(in srgb, var(--fg-ilha, #a3195b) 58%, black)',
  /** O fundo do brinquedo (#fff5f9 no protótipo). */
  fundo: 'color-mix(in srgb, var(--fg-ilha-clara, #f7deea) 28%, white)',
  /** O cor-de-rosa das bordas tracejadas apagadas (#efc2d7). */
  apagada: 'color-mix(in srgb, var(--fg-ilha-linha, #e0a0bf) 60%, white)',
  tinta: '#0f1a33',
  verde: '#0f9a55',
  vermelho: '#cf3f36',
  vermelhoClaro: '#fde8e6',
  laranja: '#ff8a3d',
  amarelo: '#ffd84a',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
} as const

export const M5_BALOO = "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)"
export const M5_NUNITO = 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)'

/** O texto grande do canvas (Baloo 2, 800). */
export const M5_TEXTO: CSSProperties = { fontFamily: M5_BALOO, fontWeight: 800, lineHeight: 1.1 }

/** O botão branco com degrau dos canvas. */
export const M5_SOMBRA_BOTAO = `0 0 0 3px ${M5_COR.borda}, 0 7px 0 3px ${M5_COR.bordaFundo}`
/** O botão cheio na cor do acampamento. */
export const M5_SOMBRA_CHEIO = `0 7px 0 ${M5_COR.escura}`
/** O anel vermelho do erro (o porquê aparece no material). */
export const M5_ANEL_ERRO = `0 0 0 5px ${M5_COR.vermelho}, 0 8px 0 5px #9e2a22`

/** O sapinho do calendário (o mesmo do protótipo). */
export function Sapo({ size }: Readonly<{ size: number | string }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="30" rx="19" ry="14" fill="#4cbb5e" stroke="#0f1a33" strokeWidth="2.6" />
      <circle cx="14" cy="15" r="7.5" fill="#4cbb5e" stroke="#0f1a33" strokeWidth="2.6" />
      <circle cx="34" cy="15" r="7.5" fill="#4cbb5e" stroke="#0f1a33" strokeWidth="2.6" />
      <circle cx="14" cy="15" r="4" fill="#fff" />
      <circle cx="34" cy="15" r="4" fill="#fff" />
      <circle cx="15" cy="16" r="2" fill="#0f1a33" />
      <circle cx="35" cy="16" r="2" fill="#0f1a33" />
      <path
        d="M15 31q9 7 18 0"
        stroke="#0f1a33"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** O bolo da festa. */
export function Bolo({ size = 30 }: Readonly<{ size?: number | string }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 4c3 4 3 7 0 8c-3-1-3-4 0-8z" fill="#ff8a3d" />
      <path d="M22 12h4v8h-4z" fill="#1b5cf3" />
      <rect
        x="8"
        y="20"
        width="32"
        height="12"
        rx="4"
        fill="#f8b4cf"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="4"
        y="31"
        width="40"
        height="13"
        rx="4"
        fill="#ffd666"
        stroke="#0f1a33"
        strokeWidth="3"
      />
    </svg>
  )
}

/**
 * Uma carta grande de resposta (número ou dia da semana), branca com degrau. Escolhida: o anel do
 * acampamento; marcada pela conferência: o anel vermelho e o tremor.
 */
export function CartaM5({
  label,
  chosen,
  wrong,
  disabled,
  onPick,
  children,
  width,
  height,
  fontSize = 42,
  className,
}: Readonly<{
  label: string
  chosen: boolean
  wrong: boolean
  disabled: boolean
  onPick: () => void
  children: ReactNode
  /** A medida fixa; sem ela, a de `className` (que pode mudar no celular). */
  width?: number
  height?: number
  fontSize?: number
  className?: string
}>) {
  return (
    <ControleDoJogo
      errado={wrong}
      type="button"
      aria-label={label}
      aria-pressed={chosen}
      disabled={disabled}
      onClick={onPick}
      className={cn(
        'fg-card flex shrink-0 items-center justify-center rounded-[26px] border-0 transition active:translate-y-1',
        wrong && 'fg-wrong',
        className,
      )}
      style={{
        ...M5_TEXTO,
        width,
        height,
        fontSize,
        color: M5_COR.funda,
        background: wrong ? M5_COR.vermelhoClaro : chosen ? M5_COR.clara : '#fff',
        boxShadow: wrong
          ? M5_ANEL_ERRO
          : chosen
            ? `0 0 0 5px ${M5_COR.ilha}, 0 8px 0 5px ${M5_COR.escura}`
            : M5_SOMBRA_BOTAO,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {children}
    </ControleDoJogo>
  )
}

/**
 * A moldura das figuras paradas dos cartões (o `cartao_fig` do canvas, 1104 × 262). A pergunta fica
 * só no balão: `topo` é onde o quadro começa.
 */
export function QuadroM5({
  label,
  topo,
  children,
}: Readonly<{ label: string; topo: number; children: ReactNode }>) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 ${topo} 1104 ${262 - topo}`}
      className="block h-auto w-full"
      style={{ maxWidth: 1104, margin: '0 auto' }}
    >
      <rect y={topo} width="1104" height={262 - topo} rx="22" style={{ fill: M5_COR.fundo }} />
      {children}
    </svg>
  )
}
