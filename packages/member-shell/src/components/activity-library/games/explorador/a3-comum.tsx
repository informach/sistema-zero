'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import type { useFaiscaDrag } from '../faisca-game-kit'
import { ControleDoJogo } from '../faisca-game-kit'
import { BALOO, em, Quadro } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 9–12 (tema roxo dos protótipos `A09`–`A12`). Os
 * protótipos desenham numa página de 1200 × 800 com a área do brinquedo em (24, 112), de
 * 1152 × 552: `pos` converte as medidas de lá para dentro da área, que encolhe inteira no celular.
 */

export const ROXO = {
  main: '#6d3bf5',
  step: '#4b22c9',
  bg: '#e5e0f7',
  light: '#d4caf3',
  edge: '#c0b2ee',
  deep: '#3a1a9e',
  board: '#f6f3ff',
} as const

export const CORES = {
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloClaro: '#fff3c4',
  laranja: '#ff7a1a',
} as const

/** Os anéis dos protótipos: neutro, escolhido (roxo), certo (verde) e errado (vermelho). */
export const ANEL = {
  neutro: '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9',
  escolhido: `0 0 0 5px ${ROXO.main}, 0 8px 0 5px ${ROXO.step}`,
  certo: `0 0 0 5px ${CORES.verde}, 0 8px 0 5px ${CORES.verdeEscuro}`,
  errado: `0 0 0 5px ${CORES.vermelho}, 0 8px 0 5px ${CORES.vermelhoEscuro}`,
  alvo: `0 0 0 4px ${CORES.amarelo}`,
} as const

/** Treme (o porquê no material). */
export const TREME = 'fg-shake .35s ease 2'
/** Pisca (a que sobrou, os X a contar). */
export const PISCA = 'fg-pop .6s ease-in-out 3'

/** Uma medida do protótipo (página 1200 × 800) dentro da área do brinquedo. */
export function pos(x: number, y: number, w?: number, h?: number): CSSProperties {
  return em(x - 24, y - 112, w, h)
}

/** A área do brinquedo do protótipo (1152 × 552), com a borda roxa. */
export function AreaAula({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <section aria-label={label} className="flex justify-center">
      <Quadro largura={1152} altura={552} fundo={ROXO.board} borda={false}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            boxShadow: `inset 0 0 0 3px ${ROXO.edge}`,
            pointerEvents: 'none',
          }}
        />
        {children}
      </Quadro>
    </section>
  )
}

type Bound = ReturnType<ReturnType<typeof useFaiscaDrag>['bind']>

/** Junta o arraste do kit a um estilo absoluto: o deslocamento do dedo entra no `transform`. */
export function arrastavel(
  bound: Bound,
  style: CSSProperties,
): Omit<Bound, 'style'> & { style: CSSProperties } {
  const deslocado = bound.style?.transform
  return {
    ...bound,
    style: {
      ...style,
      ...(deslocado
        ? {
            transform: `${deslocado}${style.transform && style.transform !== 'none' ? ` ${style.transform}` : ''}`,
            zIndex: 60,
          }
        : {}),
      touchAction: 'none',
    },
  }
}

/** Bolinhas de dado dentro da carta de 150 (as posições do protótipo). */
const PONTOS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  0: [],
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
}

/**
 * As cartas de número da Faísca (bolinhas de dado, o algarismo pequeno no canto), 150 × 150. A
 * escolhida que o servidor marcou (`carta-n`) fica vermelha e treme.
 */
export function CartasAula({
  opcoes,
  escolha,
  marks,
  disabled,
  onPick,
  style,
}: Readonly<{
  opcoes: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  disabled: boolean
  onPick: (n: number) => void
  style?: CSSProperties
}>) {
  return (
    <div style={{ display: 'flex', gap: 18, zIndex: 30, ...style }}>
      {opcoes.map((n) => {
        const errada = escolha === n && marks.has(`carta-${n}`)
        const escolhida = escolha === n
        return (
          <ControleDoJogo
            errado={errada}
            key={n}
            type="button"
            aria-label={`${n}`}
            aria-pressed={escolhida}
            disabled={disabled}
            onClick={() => onPick(n)}
            className={cn('fg-card', errada && 'fg-wrong')}
            style={{
              position: 'relative',
              width: 150,
              height: 150,
              border: 0,
              padding: 0,
              borderRadius: 30,
              cursor: 'pointer',
              background: errada ? CORES.vermelhoClaro : escolhida ? CORES.amareloClaro : '#fff',
              boxShadow: errada ? ANEL.errado : escolhida ? ANEL.escolhido : ANEL.neutro,
            }}
          >
            {(PONTOS[n] ?? []).map(([x, y], i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas iguais
                key={i}
                aria-hidden="true"
                style={{
                  ...em(x, y, 26, 26),
                  borderRadius: '50%',
                  background: ROXO.main,
                }}
              />
            ))}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: 12,
                bottom: 6,
                ...BALOO,
                fontSize: 26,
                color: ROXO.deep,
              }}
            >
              {n}
            </span>
          </ControleDoJogo>
        )
      })}
    </div>
  )
}

/** Um caminho de desenho do protótipo: `d`, preenchimento, traço e espessura. */
export type Traco = readonly [d: string, fill?: string, stroke?: string, width?: number]

/** Desenha uma lista de caminhos (as figurinhas dos protótipos, em viewBox 0 0 100 100). */
export function Tracos({ tracos }: Readonly<{ tracos: readonly Traco[] }>) {
  return (
    <>
      {tracos.map(([d, fill = 'none', stroke = 'none', width = 0], i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem do desenho é fixa
          key={i}
          d={d}
          fill={fill}
          stroke={stroke}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </>
  )
}

/** Círculo como caminho (os desenhos dos protótipos). */
export const circulo = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
/** Elipse como caminho. */
export const elipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`
