'use client'

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { BALOO, em, Quadro } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 10–13 do Explorador (grupo 3), com as medidas e as cores
 * dos protótipos `E10-Caminhos` … `E13-Caixas`. O desenho é a área do brinquedo do protótipo
 * (1152 × 552, em pixels do canvas) e encolhe inteiro numa tela menor; as posições do protótipo
 * (na tela de 1200 × 800) entram aqui menos o canto da área (24, 112). A cor da aula vem das
 * variáveis do host (`--fg-ilha*`); sem elas, a do tema do protótipo.
 */

export const X3_LARGURA = 1152
export const X3_ALTURA = 552

export type X3Tema = Readonly<{
  main: string
  step: string
  bg: string
  light: string
  edge: string
  deep: string
  board: string
}>

/** Tema C (aulas 9–12): roxo. */
export const X3_ROXO: X3Tema = {
  main: 'var(--fg-ilha, #6d3bf5)',
  step: 'var(--fg-ilha-escura, #4b22c9)',
  bg: 'var(--fg-ilha-clara, #e6e0f8)',
  light: '#d4caf3',
  edge: 'var(--fg-ilha-linha, #c0b2ee)',
  deep: '#3a1a9e',
  board: '#f7f4ff',
}
/** Tema D (aulas 13–16): laranja. */
export const X3_LARANJA: X3Tema = {
  main: 'var(--fg-ilha, #c2410c)',
  step: 'var(--fg-ilha-escura, #8f2f08)',
  bg: 'var(--fg-ilha-clara, #fbe6d8)',
  light: '#f6cdb3',
  edge: 'var(--fg-ilha-linha, #eab08d)',
  deep: '#7a2806',
  board: '#fff7f1',
}

export const X3_COR = {
  tinta: '#0f1a33',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloForte: '#e8a317',
  amareloEscuro: '#b98100',
  creme: '#fff3c4',
  nova: '#ff8a3d',
  novaEscura: '#c95f17',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
} as const

export const X3_ANEL_BRANCO = `0 0 0 3px ${X3_COR.borda}, 0 8px 0 3px ${X3_COR.bordaFundo}`
export const X3_ANEL_CERTO = `0 0 0 5px ${X3_COR.verde}, 0 8px 0 5px ${X3_COR.verdeEscuro}`
export const X3_ANEL_ERRADO = `0 0 0 5px ${X3_COR.vermelho}, 0 8px 0 5px ${X3_COR.vermelhoEscuro}`
export const X3_ANEL_ESCOLHIDO = `0 0 0 5px ${X3_COR.amarelo}, 0 8px 0 5px ${X3_COR.amareloForte}`

/** O ritmo das animações (o vermelho que some, a peça que volta). Mutável só para os testes. */
export const X3_PACE = { aviso: 900 }

/** As animações dos protótipos que o kit comum não tem. */
function X3Estilos() {
  return (
    <style>{`@keyframes fg-x3-pisca{0%,100%{opacity:1}50%{opacity:.25}}
.fg-x3-pisca{animation:fg-x3-pisca .6s ease 4}
@keyframes fg-x3-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
.fg-x3-pulsa{animation:fg-x3-pulsa .5s ease 3}
@keyframes fg-x3-chega{0%{transform:scale(0)}100%{transform:scale(1)}}
.fg-x3-chega{animation:fg-x3-chega .3s ease both}
@keyframes fg-x3-brilha{0%,100%{box-shadow:0 0 0 0 rgba(255,192,46,0)}50%{box-shadow:0 0 0 10px rgba(255,192,46,.55)}}
.fg-x3-brilha{animation:fg-x3-brilha 1.2s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.fg-x3-pisca,.fg-x3-pulsa,.fg-x3-chega,.fg-x3-brilha{animation:none}}`}</style>
  )
}

/** A área do brinquedo do protótipo: o fundo da aula, a borda e os cantos redondos. */
export function X3Prancha({
  tema,
  altura = X3_ALTURA,
  largura = X3_LARGURA,
  children,
}: Readonly<{ tema: X3Tema; altura?: number; largura?: number; children: ReactNode }>) {
  return (
    <Quadro largura={largura} altura={altura} fundo={tema.board} borda={false}>
      <X3Estilos />
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[28px]"
        style={{ boxShadow: `inset 0 0 0 3px ${tema.edge}`, zIndex: 70 }}
      />
    </Quadro>
  )
}

/** Um texto curto da cena (rótulo de até três palavras), em Baloo. */
export function X3Rotulo({
  children,
  x,
  y,
  tamanho = 28,
  cor,
  style,
}: Readonly<{
  children: ReactNode
  x: number
  y: number
  tamanho?: number
  cor: string
  style?: CSSProperties
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...em(x, y),
        ...BALOO,
        fontSize: tamanho,
        color: cor,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/** O contador do protótipo: o rótulo pequeno e o número grande, numa caixa branca. */
export function X3Contador({
  rotulo,
  valor,
  x,
  y,
  w,
  h,
  tema,
  deitado = false,
}: Readonly<{
  rotulo: string
  valor: string
  x: number
  y: number
  w: number
  h: number
  tema: X3Tema
  /** O rótulo ao lado do número (e não em cima). */
  deitado?: boolean
}>) {
  return (
    <div
      role="status"
      aria-label={`${rotulo}: ${valor}`}
      className={cn('flex items-center justify-center', deitado ? 'gap-4' : 'flex-col')}
      style={{
        ...em(x, y, w, h),
        boxSizing: 'border-box',
        borderRadius: 26,
        background: '#fff',
        boxShadow: `0 0 0 3px ${tema.light}`,
        zIndex: 10,
      }}
    >
      <span style={{ ...BALOO, fontSize: deitado ? 30 : 24, color: tema.deep }}>{rotulo}</span>
      <span style={{ ...BALOO, fontSize: deitado ? 60 : 56, color: tema.main }}>{valor}</span>
    </div>
  )
}

/**
 * As cartas de resposta do protótipo (130 × 110, o algarismo grande). A escolhida fica amarela; a
 * que o servidor marcou (`carta-n`) fica vermelha e treme; a certa, depois de passar, verde. Um
 * toque escolhe e já confere.
 */
export function X3Cartas({
  opcoes,
  escolha,
  marks,
  certa,
  disabled,
  onPick,
  tema,
  x,
  y,
  rotulo,
}: Readonly<{
  opcoes: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  /** A escolhida passou (fica verde). */
  certa: boolean
  disabled: boolean
  onPick: (n: number) => void
  tema: X3Tema
  x: number
  y: number
  /** A pergunta, para o leitor de tela. */
  rotulo: string
}>) {
  return (
    <div
      role="group"
      aria-label={rotulo}
      className="flex gap-[18px]"
      style={{ ...em(x, y), zIndex: 30 }}
    >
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
            className={cn('border-0 p-0 active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...BALOO,
              minWidth: 130,
              height: 110,
              padding: '0 16px',
              boxSizing: 'border-box',
              borderRadius: 28,
              fontSize: 54,
              color: tema.deep,
              cursor: disabled ? 'default' : 'pointer',
              background: boa
                ? X3_COR.verdeClaro
                : ruim
                  ? X3_COR.vermelhoClaro
                  : on
                    ? X3_COR.creme
                    : '#fff',
              boxShadow: boa
                ? X3_ANEL_CERTO
                : ruim
                  ? X3_ANEL_ERRADO
                  : on
                    ? X3_ANEL_ESCOLHIDO
                    : X3_ANEL_BRANCO,
            }}
          >
            {n}
          </ControleDoJogo>
        )
      })}
    </div>
  )
}

export { useArrasto as useX3Arrasto } from './use-arrasto'

/**
 * Um destaque que some sozinho (o ponto vermelho do passo recusado, a casa que já tem peça):
 * `acender(valor)` mostra e, depois de `X3_PACE.aviso`, apaga.
 */
export function useX3Aviso<T>() {
  const [valor, setValor] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const acender = (novo: T) => {
    if (timer.current) clearTimeout(timer.current)
    setValor(novo)
    timer.current = setTimeout(() => setValor(null), X3_PACE.aviso)
  }
  return [valor, acender] as const
}

/** A estrela de cinco pontas dos protótipos. */
export const X3_ESTRELA = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
