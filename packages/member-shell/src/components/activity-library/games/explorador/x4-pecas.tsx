'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { CORES } from './a3-comum'
import { BALOO, NUNITO, Quadro } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 14–18 do Explorador (protótipos `E14-Codigo` …
 * `E18-Retangulos`): o tema laranja das aulas 13–16 e o vinho das aulas 17–18. Os protótipos
 * desenham numa página de 1200 × 800 com a área do brinquedo em (24, 112), de 1152 × 552: `pos`
 * (de `a3-comum`) converte as medidas de lá para dentro da área, que encolhe inteira no celular.
 * A cor principal vem das variáveis do host (`--fg-ilha*`); sem elas, a do protótipo.
 */

export type TemaX4 = Readonly<{
  main: string
  step: string
  light: string
  edge: string
  deep: string
  board: string
  /** As cores sem variável (para misturar em SVG e sombras). */
  mainCru: string
  stepCru: string
  edgeCru: string
}>

const tema = (
  main: string,
  step: string,
  light: string,
  edge: string,
  deep: string,
  board: string,
): TemaX4 => ({
  main: `var(--fg-ilha, ${main})`,
  step: `var(--fg-ilha-escura, ${step})`,
  light: `var(--fg-ilha-clara, ${light})`,
  edge: `var(--fg-ilha-linha, ${edge})`,
  deep,
  board,
  mainCru: main,
  stepCru: step,
  edgeCru: edge,
})

/** Aulas 13–16: laranja. */
export const LARANJA = tema('#c2410c', '#8f2f08', '#f6cdb3', '#eab08d', '#7a2806', '#fff7f1')
/** Aulas 17–18: vinho. */
export const VINHO = tema('#a3195b', '#741040', '#efc2d7', '#e0a0bf', '#5e0d33', '#fff5fa')

export const X4_COR = {
  ...CORES,
  tinta: '#0f1a33',
  amareloEscuro: '#b98100',
  rosa: '#f368a6',
  laranjaPeca: '#ff8a3d',
  madeira: '#f3d6a4',
  madeiraBorda: '#b07a3a',
  madeiraFundo: '#8a5a2b',
} as const

export const ANEL_X4 = {
  neutro: '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9',
  certo: `0 0 0 5px ${CORES.verde}, 0 8px 0 5px ${CORES.verdeEscuro}`,
  errado: `0 0 0 5px ${CORES.vermelho}, 0 8px 0 5px ${CORES.vermelhoEscuro}`,
  alvo: `0 0 0 5px ${CORES.amarelo}, 0 6px 0 5px #b98100`,
} as const

/** Treme (o porquê no material). */
export const TREME_X4 = 'fg-shake .35s ease 2'

/** A área do brinquedo do protótipo (1152 × 552), com a borda do tema. */
export function AreaX4({
  tema: t,
  label,
  children,
  largura = 1152,
  altura = 552,
}: Readonly<{
  tema: TemaX4
  label: string
  children: ReactNode
  largura?: number
  altura?: number
}>) {
  return (
    <section aria-label={label} className="flex justify-center">
      <Quadro largura={largura} altura={altura} fundo={t.board} borda={false}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            boxShadow: `inset 0 0 0 3px ${t.edge}`,
            pointerEvents: 'none',
          }}
        />
        {children}
      </Quadro>
    </section>
  )
}

/** Rótulo curto do protótipo (Nunito 900). */
export function Rotulo({
  children,
  style,
  cor,
}: Readonly<{ children: ReactNode; style?: CSSProperties; cor: string }>) {
  return (
    <span aria-hidden="true" style={{ ...NUNITO, fontSize: 20, color: cor, ...style }}>
      {children}
    </span>
  )
}

/**
 * As cartas de resposta dos protótipos (`cartas_html`): o algarismo grande. A escolhida que o
 * servidor marcou (`carta-n`) fica vermelha e treme; a certa, depois de passar, verde; a escolhida
 * esperando a conferência, com o anel do tema.
 */
export function CartasX4({
  opcoes,
  escolha,
  marks,
  certa = false,
  disabled,
  onPick,
  tema: t,
  largura = 130,
  altura = 110,
  fonte = 54,
  gap = 18,
  style,
}: Readonly<{
  opcoes: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  certa?: boolean
  disabled: boolean
  onPick: (n: number) => void
  tema: TemaX4
  largura?: number
  altura?: number
  fonte?: number
  gap?: number
  style?: CSSProperties
}>) {
  return (
    <div role="group" aria-label="Cartas" style={{ display: 'flex', gap, zIndex: 30, ...style }}>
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
            className={cn('fg-card shrink-0 transition active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...BALOO,
              minWidth: largura,
              height: altura,
              padding: '0 16px',
              border: 0,
              borderRadius: 28,
              fontSize: fonte,
              color: t.deep,
              cursor: 'pointer',
              background: boa
                ? CORES.verdeClaro
                : ruim
                  ? CORES.vermelhoClaro
                  : on
                    ? CORES.amareloClaro
                    : '#fff',
              boxShadow: boa
                ? ANEL_X4.certo
                : ruim
                  ? ANEL_X4.errado
                  : on
                    ? `0 0 0 5px ${t.main}, 0 8px 0 5px ${t.step}`
                    : ANEL_X4.neutro,
            }}
          >
            {n}
          </ControleDoJogo>
        )
      })}
    </div>
  )
}

/** O botão grande do tema (“+15 min”, “+1 dia”, “Guardar”). */
export function BotaoX4({
  children,
  label,
  onClick,
  disabled,
  tema: t,
  style,
}: Readonly<{
  children: ReactNode
  label?: string
  onClick: () => void
  disabled: boolean
  tema: TemaX4
  style: CSSProperties
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="transition active:translate-y-1"
      style={{
        ...BALOO,
        border: 0,
        borderRadius: 28,
        background: t.main,
        color: '#fff',
        boxShadow: `0 8px 0 ${t.step}`,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        ...style,
      }}
    >
      {children}
    </button>
  )
}
