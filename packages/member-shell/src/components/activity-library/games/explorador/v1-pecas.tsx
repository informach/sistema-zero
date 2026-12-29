'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, COR, em, NUNITO, SOMBRA_ERRADO } from './m1-pecas'
import { PainelPorque } from './porque'

/**
 * Peças comuns do Explorador Avançado, acampamento 1 (V01–V04), com as medidas e as cores dos
 * protótipos do canvas (tema A, azul): as cartas de número (que passam do 999, com o espaço do
 * milhar), o painel do porquê preso na parte de baixo do palco, o “Achei todos” amarelo e o X
 * vermelho do “não vale”.
 */

/**
 * As cartas de número. A escolhida fica azul; a que o servidor marcou (`carta-n`) fica vermelha e
 * treme; quebram em linhas (`colunas`). `texto` escreve o número (“1 100”); o `aria-label` é o
 * mesmo texto.
 */
export function CartasV({
  options,
  value,
  disabled,
  marks,
  onPick,
  label,
  largura,
  altura,
  fonte,
  colunas,
  gap = 14,
  texto = String,
  style,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  onPick: (value: number) => void
  label: string
  largura: number
  altura: number
  fonte: number
  colunas?: number
  gap?: number
  texto?: (value: number) => string
  style?: CSSProperties
}>) {
  const n = colunas ?? options.length
  return (
    <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0" style={style}>
      <legend className="sr-only">{label}</legend>
      <div
        className="grid"
        style={{
          gap,
          gridTemplateColumns: `repeat(${n}, ${largura}px)`,
          width: n * largura + (n - 1) * gap,
        }}
      >
        {options.map((option) => {
          const chosen = value === option
          const wrong = chosen && marks.has(`carta-${option}`)
          return (
            <button
              key={option}
              type="button"
              aria-label={texto(option)}
              aria-pressed={chosen}
              onClick={() => onPick(option)}
              className={cn('active:translate-y-1', wrong && 'fg-wrong')}
              style={{
                ...BALOO,
                width: largura,
                height: altura,
                borderRadius: Math.min(28, Math.floor(altura / 4)),
                fontSize: fonte,
                color: COR.noite,
                background: wrong ? COR.vermelhoClaro : chosen ? COR.fundo3 : '#fff',
                boxShadow: wrong
                  ? SOMBRA_ERRADO
                  : chosen
                    ? `0 0 0 5px ${COR.ilha}, 0 7px 0 5px ${COR.ilhaEscura}`
                    : `0 0 0 3px ${COR.borda}, 0 7px 0 3px ${COR.bordaFundo}`,
              }}
            >
              {texto(option)}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/**
 * O painel do porquê do protótipo: cobre o palco do `topo` para baixo (o material que prova a
 * resposta fica à vista em cima). No celular em pé os três cartões empilham sozinhos.
 */
export function PorqueNoPalco({
  topo,
  largura,
  altura,
  porque,
  escolha,
  marks,
  disabled,
  onEscolher,
}: Readonly<{
  topo: number
  largura: number
  altura: number
  porque: Readonly<{ pergunta: string; itens: readonly string[] }>
  escolha: number | null | undefined
  marks: ReadonlySet<string>
  disabled: boolean
  onEscolher: (indice: number) => void
}>) {
  return (
    <div style={{ ...em(0, topo, largura, altura - topo), zIndex: 36 }}>
      <PainelPorque
        porque={porque}
        escolha={escolha}
        marks={marks}
        disabled={disabled}
        onEscolher={onEscolher}
        className="h-full overflow-hidden"
      />
    </div>
  )
}

/** O “Achei todos” amarelo do protótipo (decide: o jogo confere se falta algum). */
export function AcheiTodosV({
  onClick,
  disabled,
  style,
  fonte,
}: Readonly<{ onClick: () => void; disabled: boolean; style: CSSProperties; fonte: number }>) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        borderRadius: 22,
        fontSize: fonte,
        color: COR.tinta,
        background: COR.amarelo,
        boxShadow: `0 6px 0 ${COR.amareloEscuro}`,
        ...style,
      }}
    >
      Achei todos
    </button>
  )
}

/** O X vermelho do “não vale”. */
export function XVermelho({ tamanho }: Readonly<{ tamanho: number }>) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flex: 'none', display: 'block' }}
    >
      <path
        d="M5 5l14 14M19 5L5 19"
        stroke={COR.vermelho}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Texto do desenho (Baloo), sem voz própria (o Zappy já fala). */
export function TextoV({
  children,
  tamanho,
  style,
  cor = COR.noite,
}: Readonly<{ children: ReactNode; tamanho: number; style?: CSSProperties; cor?: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{ ...BALOO, fontSize: tamanho, lineHeight: 1.15, color: cor, ...style }}
    >
      {children}
    </span>
  )
}

/** Rótulo pequeno (Nunito 900). */
export function RotuloV({
  children,
  tamanho,
  style,
  cor = COR.noite,
}: Readonly<{ children: ReactNode; tamanho: number; style?: CSSProperties; cor?: string }>) {
  return (
    <span aria-hidden="true" style={{ ...NUNITO, fontSize: tamanho, color: cor, ...style }}>
      {children}
    </span>
  )
}
