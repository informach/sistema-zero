'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { BALOO, COR, em, NUNITO, Tela, TINTA, VERDE } from './i2-comum'
import { PainelPorque, porqueAberto } from './porque'

/**
 * Peças comuns dos jogos V05–V08 do Explorador Avançado (acampamento 2, verde), com as medidas
 * dos protótipos do canvas “Matemática · Explorador · Avançado”. Cada rodada desenha no palco do
 * protótipo (o largo, 1152 × 552, ou o em pé do celular, 366 × 552) com as posições da PÁGINA do
 * protótipo (o palco largo começa em 24, 112; o em pé, em 12, 104): `noPalco` desconta a origem,
 * e o quadro encolhe inteiro na largura que tiver (o `Tela` do Intermediário).
 */
export { BALOO, COR, em, NUNITO, TINTA, VERDE }

export const PALCO = {
  largo: { x: 24, y: 112, w: 1152, h: 552 },
  emPe: { x: 12, y: 104, w: 366, h: 552 },
} as const

/** As cores do protótipo do Avançado que não mudam com o acampamento. */
export const COR_V = {
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  azul: '#5aa0e8',
  azulEscuro: '#1b4f8f',
  passa: '#f7b6b0',
  ruim: '#cf3f36',
  ok: '#0f9a55',
  okClaro: '#d5f2e1',
  verdeMain: '#0b7a54',
  verdeClaro: '#d9efe4',
  verdeMeio: '#9cd1b5',
  cinza: '#46536e',
} as const

/** Uma posição da página do protótipo, levada para o palco. */
export function noPalco(retrato: boolean) {
  const o = retrato ? PALCO.emPe : PALCO.largo
  return (x: number, y: number, w?: number, h?: number): CSSProperties => em(x - o.x, y - o.y, w, h)
}

/** O palco do protótipo (largo ou em pé), com a altura que a rodada pedir. */
export function Palco({
  retrato,
  altura,
  children,
}: Readonly<{ retrato: boolean; altura?: number; children: ReactNode }>) {
  const p = retrato ? PALCO.emPe : PALCO.largo
  return (
    <Tela largura={p.w} altura={altura ?? p.h}>
      {children}
    </Tela>
  )
}

/** Um SVG com as coordenadas da página do protótipo (o `viewBox` desconta a origem do palco). */
export function SvgPagina({
  retrato,
  altura,
  children,
  className,
}: Readonly<{ retrato: boolean; altura?: number; children: ReactNode; className?: string }>) {
  const p = retrato ? PALCO.emPe : PALCO.largo
  const h = altura ?? p.h
  return (
    <svg
      aria-hidden="true"
      width={p.w}
      height={h}
      viewBox={`${p.x} ${p.y} ${p.w} ${h}`}
      className={className}
      style={{ ...em(0, 0), pointerEvents: 'none', overflow: 'visible' }}
    >
      {children}
    </svg>
  )
}

/** Texto do palco na posição da página (Baloo verde-escuro, ou Nunito). */
export function Rotulo({
  at,
  children,
  tamanho,
  nunito = false,
  cor,
  largura,
  vivo = false,
}: Readonly<{
  at: CSSProperties
  children: ReactNode
  tamanho: number
  nunito?: boolean
  cor?: string
  largura?: number
  vivo?: boolean
}>) {
  return (
    <span
      aria-hidden={vivo ? undefined : true}
      aria-live={vivo ? 'polite' : undefined}
      style={{
        ...at,
        ...(largura === undefined ? {} : { width: largura }),
        fontFamily: nunito ? NUNITO : BALOO,
        fontWeight: nunito ? 900 : 800,
        fontSize: tamanho,
        lineHeight: 1.15,
        color: cor ?? VERDE.texto,
      }}
    >
      {children}
    </span>
  )
}

/**
 * O painel do porquê no lugar do protótipo: cobre o palco do `topo` (medida do palco) para baixo,
 * com o material que prova a resposta à vista em cima.
 */
export function PorqueNoPalco({
  porque,
  escolha,
  marks,
  disabled,
  onEscolher,
  topo,
  retrato,
  altura,
}: Readonly<{
  porque: Readonly<{ pergunta: string; itens: readonly string[] }> | undefined
  escolha: number | null | undefined
  marks: ReadonlySet<string>
  disabled: boolean
  onEscolher: (indice: number) => void
  topo: number
  retrato: boolean
  altura?: number
}>) {
  if (!porque || !porqueAberto(marks, escolha)) return null
  const p = retrato ? PALCO.emPe : PALCO.largo
  const h = altura ?? p.h
  return (
    <div style={{ ...em(0, topo, p.w, h - topo), zIndex: 36 }}>
      <PainelPorque
        porque={porque}
        escolha={escolha}
        marks={marks}
        disabled={disabled}
        onEscolher={onEscolher}
        className="h-full rounded-t-none"
      />
    </div>
  )
}

export type TomCarta = 'nada' | 'ok' | 'achou' | 'ruim' | 'escolhida'

/**
 * As cartas de número do protótipo (só o algarismo). O tom de cada uma vem do jogo: verde (mede
 * certinho), verde claro (já achada), vermelho que treme (a que não serve), amarelo (escolhida).
 */
export function CartasV({
  options,
  tom,
  disabled,
  onPick,
  at,
  w,
  h,
  fs,
  gap,
  colunas,
}: Readonly<{
  options: readonly number[]
  tom: (value: number) => TomCarta
  disabled: boolean
  onPick: (value: number) => void
  at: CSSProperties
  w: number
  h: number
  fs: number
  gap: number
  colunas?: number
}>) {
  const cols = colunas ?? options.length
  return (
    <fieldset
      disabled={disabled}
      className="m-0 min-w-0 border-0 p-0"
      style={{
        ...at,
        zIndex: 30,
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, ${w}px)`,
        gap,
      }}
    >
      <legend className="sr-only">Escolha uma carta</legend>
      {options.map((option) => {
        const t = tom(option)
        return (
          <ControleDoJogo
            certo={t === 'ok' || t === 'achou'}
            errado={t === 'ruim'}
            key={option}
            type="button"
            aria-label={String(option)}
            aria-pressed={t !== 'nada'}
            onClick={() => onPick(option)}
            className={cn(
              'fg-card grid place-items-center transition active:translate-y-1',
              t === 'ruim' && 'fg-wrong',
            )}
            style={{
              width: w,
              height: h,
              borderRadius: Math.min(28, Math.floor(h / 4)),
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: fs,
              lineHeight: 1,
              color: VERDE.texto,
              background:
                t === 'ok' || t === 'achou'
                  ? COR_V.okClaro
                  : t === 'ruim'
                    ? COR.vermelhoClaro
                    : t === 'escolhida'
                      ? COR.amareloClaro
                      : '#fff',
              boxShadow:
                t === 'ok'
                  ? '0 0 0 5px #0f9a55, 0 7px 0 5px #0a6e3c'
                  : t === 'ruim'
                    ? '0 0 0 5px #cf3f36, 0 7px 0 5px #9e2a22'
                    : t === 'achou'
                      ? '0 0 0 3px #0f9a55, 0 7px 0 3px #0a6e3c'
                      : t === 'escolhida'
                        ? `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`
                        : '0 0 0 3px #d6deea, 0 7px 0 3px #b9c6d9',
            }}
          >
            {option}
          </ControleDoJogo>
        )
      })}
    </fieldset>
  )
}

/** Botão de ação do protótipo (`botao` da base): primário verde ou branco com borda. */
export function AcaoV({
  label,
  onClick,
  disabled,
  at,
  primario = false,
  tamanho,
  children,
  pressionado,
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  at: CSSProperties
  primario?: boolean
  tamanho: number
  children?: ReactNode
  pressionado?: boolean
}>) {
  return (
    <ControleDoJogo
      tom={primario ? 'ilha' : 'branco'}
      type="button"
      aria-label={label}
      aria-pressed={pressionado}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center gap-2 text-center transition active:translate-y-1 disabled:opacity-50"
      style={{
        ...at,
        zIndex: 20,
        border: 0,
        borderRadius: 20,
        padding: '0 14px',
        fontFamily: BALOO,
        fontWeight: 800,
        fontSize: tamanho,
        lineHeight: 1.05,
        ...(primario
          ? { background: VERDE.main, color: '#fff', boxShadow: `0 6px 0 ${VERDE.deep}` }
          : {
              background: '#fff',
              color: VERDE.texto,
              boxShadow: `0 0 0 3px ${VERDE.linha}, 0 6px 0 3px ${VERDE.linha}`,
            }),
      }}
    >
      {children ?? label}
    </ControleDoJogo>
  )
}

/** A ficha verde de um achado (“Peça de 30: 4 peças”). */
export function FichaAchado({
  at,
  children,
  tamanho,
}: Readonly<{ at: CSSProperties; children: ReactNode; tamanho: number }>) {
  return (
    <span
      className="grid place-items-center"
      style={{
        ...at,
        boxSizing: 'border-box',
        borderRadius: 16,
        background: COR_V.okClaro,
        boxShadow: `0 0 0 3px ${COR_V.ok}`,
        fontFamily: BALOO,
        fontWeight: 800,
        fontSize: tamanho,
        color: VERDE.texto,
      }}
    >
      {children}
    </span>
  )
}

/** Número por extenso até doze (falas). */
const PALAVRAS = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
] as const
export const palavra = (n: number) => PALAVRAS[n] ?? String(n)
export const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
