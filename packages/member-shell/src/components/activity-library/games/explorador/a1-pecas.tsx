'use client'

import { type CSSProperties, useContext, useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo, FaiscaAlgarismos } from '../faisca-game-kit'
import { BALOO, COR } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 1–4 (tema azul dos protótipos `A01`…`A04`): o quadro
 * do brinquedo tem 1152 de largura (a área `board` do protótipo) e encolhe inteiro no celular.
 */

export const A1_LARGURA = 1152
/** O fundo do quadro do tema azul. */
export const A1_FUNDO = '#f3f8ff'
export const A1_COR = {
  ...COR,
  /** A linha do tema azul (bordas tracejadas, contornos). */
  linha: '#a9c0f0',
  clara: '#c4d5fb',
  chao: '#e3ecff',
  funda: '#0a2a7a',
  anelBotao: `0 0 0 3px ${COR.borda}, 0 8px 0 3px ${COR.bordaFundo}`,
  anelErrado: `0 0 0 5px ${COR.vermelho}, 0 8px 0 5px ${COR.vermelhoEscuro}`,
  anelCerto: `0 0 0 5px ${COR.verde}, 0 8px 0 5px ${COR.verdeEscuro}`,
  anelEscolhido: `0 0 0 5px ${COR.amarelo}, 0 8px 0 5px #e8a317`,
} as const

/** As bolinhas de cada número na carta de 150 (como num dado, iguais às do protótipo). */
const DOTS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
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
 * As cartas de quantidade da Faísca (150 × 150): as bolinhas como num dado e o algarismo pequeno
 * no canto. A escolhida fica amarela; a que o servidor marcou (`carta-n`) fica vermelha e treme;
 * `certa` (depois de passar) fica verde. Um toque escolhe e já confere.
 */
export function CartasAula({
  opcoes,
  escolha,
  marks,
  certa = false,
  disabled,
  onPick,
  style,
}: Readonly<{
  opcoes: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  /** A escolhida passou: fica verde. */
  certa?: boolean
  disabled: boolean
  onPick: (n: number) => void
  style?: CSSProperties
}>) {
  const algarismos = useContext(FaiscaAlgarismos)
  return (
    <div className="flex gap-[18px]" style={style} role="group" aria-label="Cartas">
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
            className={cn(
              'fg-card relative shrink-0 rounded-[30px] border-0 p-0 transition active:translate-y-1',
              ruim && 'fg-wrong',
            )}
            style={{
              width: 150,
              height: 150,
              background: boa
                ? A1_COR.verdeClaro
                : ruim
                  ? A1_COR.vermelhoClaro
                  : on
                    ? A1_COR.amareloClaro
                    : '#fff',
              boxShadow: boa
                ? A1_COR.anelCerto
                : ruim
                  ? A1_COR.anelErrado
                  : on
                    ? A1_COR.anelEscolhido
                    : A1_COR.anelBotao,
            }}
          >
            {algarismos ? (
              <span style={{ ...BALOO, fontSize: 84, color: A1_COR.funda }}>{n}</span>
            ) : (
              <>
                {(DOTS[n] ?? []).map(([x, y]) => (
                  <span
                    key={`${x}-${y}`}
                    aria-hidden="true"
                    className="absolute rounded-full"
                    style={{ left: x, top: y, width: 26, height: 26, background: A1_COR.ilha }}
                  />
                ))}
                <span
                  aria-hidden="true"
                  className="absolute"
                  style={{ ...BALOO, right: 12, bottom: 8, fontSize: 26, color: A1_COR.funda }}
                >
                  {n}
                </span>
              </>
            )}
          </ControleDoJogo>
        )
      })}
    </div>
  )
}

/** Os temporizadores do brinquedo (piscar, espalhar, contar): somem quando a tela sai. */
export function useTemporizadores() {
  const [timers] = useState(() => {
    let lista: ReturnType<typeof setTimeout>[] = []
    return {
      depois(acao: () => void, ms: number) {
        lista.push(setTimeout(acao, ms))
      },
      limpar() {
        for (const timer of lista) clearTimeout(timer)
        lista = []
      },
    }
  })
  useEffect(() => () => timers.limpar(), [timers])
  return timers
}
