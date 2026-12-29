'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, COR, NUNITO, Quadro, SOMBRA_CERTO, SOMBRA_ERRADO } from './m1-pecas'

/**
 * Peças comuns do Explorador Intermediário, acampamento 1 (I01–I04), com as medidas e as cores
 * dos protótipos do canvas (tema A, azul): as cartas de algarismo que quebram em linhas, o botão
 * de ação do brinquedo e o rótulo curto. A cor do acampamento vem das variáveis do host.
 */

/**
 * As cartas de número (só o algarismo). A escolhida fica azul; a que o servidor marcou
 * (`carta-n`) fica vermelha e treme; quebram em linhas na largura dada (`colunas`).
 */
export function CartasI({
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
              aria-label={String(option)}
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
              {option}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** O botão de ação do brinquedo (“Trocar 10 pontos por 1 barra”, “Uma jogada”…). */
export function AcaoI({
  children,
  onClick,
  disabled,
  primario = false,
  largura,
  altura = 68,
  fonte = 22,
  style,
  label,
}: Readonly<{
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  primario?: boolean
  largura?: number
  altura?: number
  fonte?: number
  style?: CSSProperties
  label?: string
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        width: largura,
        height: altura,
        borderRadius: 20,
        padding: '0 14px',
        fontSize: fonte,
        color: primario ? '#fff' : COR.noite,
        background: primario ? COR.ilha : '#fff',
        boxShadow: primario
          ? `0 6px 0 ${COR.ilhaEscura}`
          : `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px ${COR.azulLinha}`,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** Rótulo curto do desenho (Nunito 900), sem voz própria (o Zappy já fala). */
export function RotuloI({
  children,
  style,
  tamanho = 19,
  cor = COR.noite,
}: Readonly<{ children: ReactNode; style?: CSSProperties; tamanho?: number; cor?: string }>) {
  return (
    <span aria-hidden="true" style={{ ...NUNITO, fontSize: tamanho, color: cor, ...style }}>
      {children}
    </span>
  )
}

/** O anel verde de “deu certo” (a etapa que acende sem fechar a rodada). */
export const ANEL_VERDE = SOMBRA_CERTO

/**
 * O quadro do desenho (medidas do protótipo) sem moldura. `corte` tira o alto do desenho: no
 * celular em pé a frase do topo do protótipo repete o balão do Zappy logo acima, e a altura
 * que sobra vira tamanho para os alvos.
 */
export function QuadroI({
  largura,
  altura,
  corte = 0,
  children,
}: Readonly<{ largura: number; altura: number; corte?: number; children: ReactNode }>) {
  return (
    <Quadro largura={largura} altura={altura - corte} fundo="transparent" borda={false}>
      <div style={{ position: 'absolute', left: 0, top: -corte, width: largura, height: altura }}>
        {children}
      </div>
    </Quadro>
  )
}
