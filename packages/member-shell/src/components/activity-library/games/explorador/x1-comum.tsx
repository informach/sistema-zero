'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { BALOO, COR, em, NUNITO, Quadro } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 1–4 do Explorador (protótipos `E01`…`E04`, tema A,
 * azul). O quadro do brinquedo é a área `board` do protótipo (1152 × 552); as coordenadas dos
 * protótipos, que são da tela (1200 × 800), entram aqui menos 24 e 112. A cor do tema vem das
 * variáveis do host (`--fg-ilha*`); sem elas, o azul do protótipo.
 */

export const X1_LARGURA = 1152
export const X1_ALTURA = 552
export const X1_COR = {
  ...COR,
  /** O fundo do quadro do tema A. */
  quadro: '#f3f7ff',
  /** O azul fundo dos números e títulos. */
  funda: '#0a2a7a',
  linha: '#a9c0f0',
  clara: '#c4d5fb',
  vermelhoTranslucido: 'rgba(207,63,54,.6)',
  vermelhoFraco: 'rgba(207,63,54,.08)',
} as const

/** O quadro do brinquedo, do tamanho da área do protótipo. */
export function QuadroX1({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Quadro largura={X1_LARGURA} altura={X1_ALTURA} fundo={X1_COR.quadro}>
      {children}
    </Quadro>
  )
}

/** Uma animação de entrada com atraso (contar de 1 em 1, um número depois do outro). */
export const entraDepois = (segundos: number): CSSProperties => ({
  animation: `fg-pop 0.3s ease-out ${segundos}s both`,
})

/**
 * As cartas de resposta do protótipo (`cartas_html`): o algarismo grande, 130 × 110. A escolhida
 * que o servidor marcou (`carta-n`) fica vermelha e treme; a certa, depois de passar, verde; a
 * escolhida esperando a conferência, com o anel do tema. Um toque escolhe e já confere.
 */
export function CartasX1({
  opcoes,
  escolha,
  marks,
  certa,
  disabled,
  onPick,
  style,
  largura = 130,
  gap = 18,
  fonte = 54,
  folga = 16,
}: Readonly<{
  opcoes: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  /** A escolhida passou: fica verde. */
  certa: boolean
  disabled: boolean
  onPick: (n: number) => void
  style?: CSSProperties
  largura?: number
  gap?: number
  /** O tamanho do algarismo (54 sem o campo). Menor quando quatro cartas dividem a linha. */
  fonte?: number
  /** O respiro de cada lado do algarismo (16 sem o campo). */
  folga?: number
}>) {
  return (
    <div className="flex" style={{ gap, zIndex: 30, ...style }} role="group" aria-label="Cartas">
      {opcoes.map((n) => {
        const on = escolha === n
        const ruim = on && marks.has(`carta-${n}`)
        const boa = on && certa
        return (
          <ControleDoJogo
            errado={ruim}
            certo={boa}
            key={n}
            type="button"
            aria-label={String(n)}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onPick(n)}
            className={cn('relative shrink-0 border-0 active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...BALOO,
              minWidth: largura,
              height: 110,
              padding: `0 ${folga}px`,
              borderRadius: 28,
              fontSize: fonte,
              color: X1_COR.funda,
              cursor: disabled ? 'default' : 'pointer',
              background: boa
                ? X1_COR.verdeClaro
                : ruim
                  ? X1_COR.vermelhoClaro
                  : on
                    ? X1_COR.fundo3
                    : '#fff',
              boxShadow: boa
                ? `0 0 0 5px ${X1_COR.verde}, 0 8px 0 5px ${X1_COR.verdeEscuro}`
                : ruim
                  ? `0 0 0 5px ${X1_COR.vermelho}, 0 8px 0 5px ${X1_COR.vermelhoEscuro}`
                  : on
                    ? `0 0 0 5px ${X1_COR.ilha}, 0 8px 0 5px ${X1_COR.ilhaEscura}`
                    : `0 0 0 3px ${X1_COR.borda}, 0 8px 0 3px ${X1_COR.bordaFundo}`,
            }}
          >
            {n}
          </ControleDoJogo>
        )
      })}
    </div>
  )
}

/** Um rótulo curto da cena (até três palavras), em Baloo. */
export function Rotulo({
  children,
  left,
  top,
  width,
  tamanho = 30,
  cor = X1_COR.funda,
  alinhar = 'left',
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  width?: number
  tamanho?: number
  cor?: string
  alinhar?: 'left' | 'right' | 'center'
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...em(left, top, width),
        ...BALOO,
        fontSize: tamanho,
        color: cor,
        textAlign: alinhar,
        pointerEvents: 'none',
      }}
    >
      {children}
    </span>
  )
}

/** O rótulo pequeno (Nunito), como o “o número:” do protótipo. */
export function RotuloPequeno({ children }: Readonly<{ children: ReactNode }>) {
  return <span style={{ ...NUNITO, fontSize: 18, color: X1_COR.cinzaTexto }}>{children}</span>
}

/** A conta que aparece ao acertar (“5 + 3 = 8”), num selo branco com anel verde. */
export function Conta({
  texto,
  left,
  top,
}: Readonly<{ texto: string; left: number; top: number }>) {
  return (
    <span
      aria-live="polite"
      className="fg-pop"
      style={{
        ...em(left, top),
        ...BALOO,
        height: 72,
        padding: '0 26px',
        borderRadius: 22,
        background: '#fff',
        boxShadow: `0 0 0 4px ${X1_COR.verde}`,
        color: X1_COR.verdeEscuro,
        fontSize: 46,
        lineHeight: '72px',
        whiteSpace: 'nowrap',
        zIndex: 14,
      }}
    >
      {texto}
    </span>
  )
}
