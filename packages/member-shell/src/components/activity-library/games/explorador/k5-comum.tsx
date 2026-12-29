'use client'

import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { cn } from '../../../../lib/cn'
import { CORES, pos } from './a3-comum'
import type { Teclado, TemaAula } from './kit-aulas'
import { BALOO } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 21–25 do Construtor (protótipos `C21-Divisao` …
 * `C25-Diagonais`, tema E). Os protótipos desenham numa página de 1200 × 800 com o quadro do
 * brinquedo em (24, 112): `pos` (de `a3-comum`) converte as medidas de lá para dentro do quadro.
 */

export const K5_COR = {
  ...CORES,
  tinta: '#0f1a33',
  cinza: '#46536e',
  rosa: '#f368a6',
  amareloEscuro: '#b98100',
  borda: '#d6deea',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
} as const

/** Treme (o porquê no material). */
export const TREME_K5 = 'fg-shake .35s ease 2'
/** Pisca (o que o número contou). */
export const PISCA_K5 = 'fg-pop .6s ease-in-out 3'

/**
 * Abre no teclado a lacuna que a jogada pede agora (`alvo`), e fecha quando nenhuma é pedida. Só
 * reage quando o alvo pedido muda: a criança pode abrir outra lacuna tocando nela.
 */
export function useLacunaAberta(teclado: Teclado, alvo: string | null, max: number) {
  const { abre, fecha } = teclado
  useEffect(() => {
    if (alvo) abre(alvo, max)
    else fecha()
  }, [alvo, max, abre, fecha])
}

/**
 * Uma lacuna do registro (caixas de algarismo, como `caixas_html` do protótipo), com as caixas à
 * vista (`caixas`, que crescem se a criança digitar mais) separadas dos algarismos que cabem
 * (`max`). Mostra o que está sendo tocado (cursor amarelo); o número errado que o servidor marcou
 * (`errada`, `lacuna-<i>`) fica vermelho e treme até a criança digitar de novo; o certo, verde.
 * Tocar na lacuna a abre no teclado.
 */
export function LacunaK5({
  teclado,
  alvo,
  caixas,
  max,
  valor,
  errada = false,
  certa = false,
  tema,
  left,
  top,
  largura = 54,
  altura = 70,
  tamanho = 44,
  gap = 6,
  disabled = false,
  rotulo = 'Lacuna',
}: Readonly<{
  teclado: Teclado
  alvo: string
  caixas: number
  max: number
  valor: number | null | undefined
  errada?: boolean
  certa?: boolean
  tema: TemaAula
  /** Medidas do protótipo (tela 1200 × 800). */
  left: number
  top: number
  largura?: number
  altura?: number
  tamanho?: number
  gap?: number
  disabled?: boolean
  rotulo?: string
}>) {
  const ativa = teclado.alvo === alvo
  const digitando = ativa && teclado.digitos !== ''
  const ruim = errada && !digitando && valor != null
  const fixa = certa && valor != null && !digitando
  const texto = digitando ? teclado.digitos : valor != null ? String(valor) : ''
  const vazia = ativa && !digitando && !ruim && valor == null
  const cursor = digitando ? texto.length : vazia ? 0 : -1
  const n = Math.max(caixas, texto.length)
  const parada = disabled || fixa
  return (
    <button
      type="button"
      aria-label={`${rotulo}: ${texto || 'vazia'}`}
      disabled={parada}
      onClick={() => teclado.abre(alvo, max)}
      className={cn('absolute flex border-0 bg-transparent p-0', ruim && 'fg-wrong')}
      style={{
        ...pos(left, top),
        gap,
        zIndex: 12,
        cursor: parada ? 'default' : 'pointer',
        pointerEvents: parada ? 'none' : undefined,
      }}
    >
      {Array.from({ length: n }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as caixas de algarismo são fixas
          key={i}
          className="grid place-items-center"
          style={{
            ...BALOO,
            width: largura,
            height: altura,
            borderRadius: 14,
            fontSize: tamanho,
            color: tema.deep,
            background: ruim
              ? K5_COR.vermelhoClaro
              : fixa
                ? K5_COR.verdeClaro
                : ativa
                  ? '#fffbe9'
                  : '#ffffff',
            boxShadow: ruim
              ? `0 0 0 3px ${K5_COR.vermelho}`
              : fixa
                ? `0 0 0 3px ${K5_COR.verde}`
                : i === cursor
                  ? `0 0 0 4px ${K5_COR.amarelo}`
                  : ativa
                    ? '0 0 0 3px #e8a317'
                    : `0 0 0 3px ${tema.edge}`,
          }}
        >
          {texto[i] ?? ''}
        </span>
      ))}
    </button>
  )
}

/** Texto do registro ou rótulo (Baloo), numa medida do protótipo, centrado na altura `h`. */
export function TextoK5({
  x,
  y,
  h,
  w,
  tamanho,
  cor,
  children,
  style,
}: Readonly<{
  x: number
  y: number
  h?: number
  w?: number
  tamanho: number
  cor: string
  children: ReactNode
  style?: CSSProperties
}>) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none whitespace-nowrap"
      style={{
        ...pos(x, y, w, h),
        ...BALOO,
        display: 'flex',
        alignItems: 'center',
        fontSize: tamanho,
        lineHeight: 1.1,
        color: cor,
        zIndex: 6,
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/** O painel branco do protótipo (lista, registro, etapas), com o rótulo no canto. */
export function PainelK5({
  x,
  y,
  w,
  h,
  tema,
  rotulo,
}: Readonly<{ x: number; y: number; w: number; h: number; tema: TemaAula; rotulo?: string }>) {
  return (
    <div
      aria-hidden="true"
      style={{
        ...pos(x, y, w, h),
        boxSizing: 'border-box',
        borderRadius: 24,
        background: '#fff',
        boxShadow: `0 0 0 3px ${tema.light}`,
        zIndex: 2,
      }}
    >
      {rotulo ? (
        <span
          className="absolute"
          style={{
            left: 16,
            top: 8,
            fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
            fontWeight: 900,
            fontSize: 18,
            color: tema.deep,
          }}
        >
          {rotulo}
        </span>
      ) : null}
    </div>
  )
}

/** O lugar da lacuna `i` (as alvos do teclado são `l0`, `l1`, …). */
export const alvoDe = (i: number) => `l${i}`
export const indiceDe = (alvo: string) => Number(alvo.slice(1))
/** O número com o ponto do milhar (“1.125”), como a criança escreve e lê. */
export const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
