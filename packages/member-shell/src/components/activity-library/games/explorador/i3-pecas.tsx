'use client'

import {
  type CSSProperties,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../../lib/cn'
import { FaiscaEscala } from '../faisca-game-kit'
import { em, useRetrato } from './m1-pecas'
import { M3_ANEL_CERTO, M3_ANEL_ERRO, M3_COR, M3_NUNITO, M3_TEXTO, M3Estilos } from './m3-pecas'

/**
 * Peças comuns do acampamento 3 do Explorador Intermediário (I09–I12, roxo), com as cores e
 * medidas dos protótipos do canvas. Cada jogo desenha dois quadros de medida fixa: o largo (o do
 * computador, as coordenadas do palco 1152 × 552 do canvas) e o em pé (o do celular, 330 de
 * largura, o que o dedo toca de verdade). `useRetrato` escolhe qual.
 */

export { em, M3_COR as I3_COR, M3_NUNITO as I3_NUNITO, M3_TEXTO as I3_TEXTO, useRetrato }

/** A largura do desenho em pé (o palco do celular tem ~334 px reais). */
export const I3_RETRATO = 330

/**
 * Um desenho de medida fixa que, numa largura menor, encolhe inteiro, na proporção (como o
 * `M3Quadro`). Antes da primeira medida o desenho fica escondido e encolhido: sem isso, o quadro
 * largo (1152 de largura) passaria da tela no primeiro instante e o palco acharia que a página
 * rola (e guardaria uma sobra errada embaixo).
 */
export function I3Quadro({
  largura,
  altura,
  children,
}: Readonly<{ largura: number; altura: number; children: ReactNode }>) {
  const caixa = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState<number | null>(null)
  const fora = useContext(FaiscaEscala)
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const medir = () => {
      const agora = el.clientWidth ? Math.min(1, el.clientWidth / largura) : 1
      setEscala((antes) => (antes !== null && Math.abs(antes - agora) < 0.002 ? antes : agora))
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
      className="relative max-w-full"
      style={{ width: largura, minWidth: 0, flexShrink: 1, aspectRatio: `${largura} / ${altura}` }}
    >
      <div
        className="absolute top-0 left-0"
        style={{
          width: largura,
          height: altura,
          transform: escala === null ? 'scale(0)' : escala < 1 ? `scale(${escala})` : undefined,
          visibility: escala === null ? 'hidden' : undefined,
          transformOrigin: 'top left',
        }}
      >
        <FaiscaEscala.Provider value={fora * (escala ?? 1)}>{children}</FaiscaEscala.Provider>
      </div>
    </div>
  )
}

/**
 * O fundo do brinquedo (o lilás claro do canvas). No celular, sem margem: cada px conta. Corta o
 * que passa (no primeiro desenho o quadro largo ainda não encolheu e faria a página rolar, e o
 * palco mediria a sobra errada).
 */
export function I3Cena({ retrato, children }: Readonly<{ retrato: boolean; children: ReactNode }>) {
  return (
    <div
      className={cn(
        '@container/m3 relative isolate flex w-full justify-center overflow-hidden',
        retrato ? 'p-0' : 'rounded-[28px] p-3',
      )}
      style={{ background: retrato ? 'transparent' : M3_COR.fundo }}
    >
      <M3Estilos />
      {children}
    </div>
  )
}

/** Texto do canvas (Baloo 800 ou Nunito 900), posicionado. */
export function I3Texto({
  children,
  style,
  nunito,
  tamanho,
  cor = M3_COR.funda,
}: Readonly<{
  children: ReactNode
  style?: CSSProperties
  nunito?: boolean
  tamanho: number
  cor?: string
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...(nunito ? { fontFamily: M3_NUNITO, fontWeight: 900 } : M3_TEXTO),
        fontSize: tamanho,
        lineHeight: 1.2,
        color: cor,
        pointerEvents: 'none',
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/**
 * As cartas de algarismo do canvas (`cartas_html`): a escolhida fica roxa; a que a conferência
 * marcou (`carta-n`) fica vermelha e treme; a certa, verde.
 */
export function I3Cartas({
  options,
  value,
  marks,
  certo,
  disabled,
  label,
  onPick,
  w,
  h,
  fonte,
  gap = 12,
  style,
  colunas,
}: Readonly<{
  options: readonly number[]
  value: number | null
  marks: ReadonlySet<string>
  /** A escolhida acendeu verde (o brinquedo confirmou). */
  certo?: boolean
  disabled: boolean
  label: string
  onPick: (value: number) => void
  w: number
  h: number
  fonte: number
  gap?: number
  style?: CSSProperties
  colunas?: number
}>) {
  return (
    <fieldset
      disabled={disabled}
      className="m-0 min-w-0 border-0 p-0"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${colunas ?? options.length}, ${w}px)`,
        gap,
        ...style,
      }}
    >
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const on = value === option
        const ruim = on && marks.has(`carta-${option}`)
        const ok = on && certo
        return (
          <button
            key={option}
            type="button"
            aria-label={String(option)}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn('fg-card border-0 transition active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...M3_TEXTO,
              width: w,
              height: h,
              borderRadius: Math.min(26, h / 3.4),
              fontSize: fonte,
              lineHeight: 1,
              color: M3_COR.funda,
              background: ok ? M3_COR.verdeClaro : ruim ? M3_COR.vermelhoClaro : '#fff',
              boxShadow: ok
                ? M3_ANEL_CERTO
                : ruim
                  ? M3_ANEL_ERRO
                  : on
                    ? `0 0 0 5px ${M3_COR.ilha}, 0 7px 0 5px ${M3_COR.escura}`
                    : `0 0 0 3px ${M3_COR.borda}, 0 7px 0 3px ${M3_COR.bordaFundo}`,
              cursor: disabled ? 'default' : 'pointer',
            }}
          >
            {option}
          </button>
        )
      })}
    </fieldset>
  )
}

/** O botão cheio do canvas (`botao(..., primario=True)`), com a cor do acampamento. */
export function I3Botao({
  label,
  onClick,
  disabled,
  children,
  style,
  className,
  branco,
  fonte = 24,
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
  style?: CSSProperties
  className?: string
  branco?: boolean
  fonte?: number
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2 border-0 px-4 text-center transition active:translate-y-1 disabled:opacity-50',
        className,
      )}
      style={{
        ...M3_TEXTO,
        fontSize: fonte,
        lineHeight: 1.1,
        borderRadius: 24,
        color: branco ? M3_COR.funda : '#fff',
        background: branco ? '#fff' : M3_COR.ilha,
        boxShadow: branco
          ? `0 0 0 3px ${M3_COR.borda}, 0 7px 0 3px ${M3_COR.bordaFundo}`
          : `0 7px 0 ${M3_COR.escura}`,
        cursor: disabled ? 'default' : 'pointer',
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/**
 * A figura parada do cartão: a larga do canvas (1104 × 262) ou, no celular em pé, a de 342 × 236
 * (texto em linhas curtas, figura no alto do palco).
 */
export function I3Figura({
  label,
  largo,
  retrato,
}: Readonly<{ label: string; largo: ReactNode; retrato: ReactNode }>) {
  const [medida, emPe] = useRetrato()
  const [w, h] = emPe ? [342, 236] : [1104, 262]
  return (
    <div ref={medida} className="w-full">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${w} ${h}`}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: w }}
      >
        <rect width={w} height={h} rx={emPe ? 18 : 22} style={{ fill: M3_COR.fundo }} />
        {emPe ? retrato : largo}
      </svg>
    </div>
  )
}

/** As linhas de texto da figura do cartão (a última em roxo, a pergunta). */
export function I3FiguraTexto({
  linhas,
  retrato,
}: Readonly<{ linhas: readonly string[]; retrato: boolean }>) {
  const fs = retrato ? 16 : 26
  const passo = retrato ? 22 : 34
  const y0 = retrato ? 24 : 38
  return (
    <>
      {linhas.map((linha, index) => (
        <text
          key={linha}
          x={retrato ? 171 : 552}
          y={y0 + index * passo}
          textAnchor="middle"
          style={{
            fontFamily: M3_NUNITO,
            fontWeight: 900,
            fontSize: retrato ? fs : Math.min(fs, Math.floor(1060 / (linha.length * 0.54))),
            fill: index === linhas.length - 1 ? M3_COR.funda : M3_COR.tinta,
          }}
        >
          {linha}
        </text>
      ))}
    </>
  )
}

/** O fundo do quadro largo (o palco do canvas) com os cantos redondos. */
export const I3_PALCO: CSSProperties = { position: 'absolute', inset: 0 }
