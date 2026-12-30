'use client'

import { k4TecladoMax } from '@sistemazero/core/activity-games/explorador/k4'
import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { CORES, pos } from './a3-comum'
import { LacunaAula, registroCom, type Teclado, type TemaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 16–20 do Construtor (protótipos `C16-Aros` …
 * `C20-Produtos`, tema D). As medidas são as do protótipo (página 1200 × 800): `pos` (de
 * `a3-comum`) as leva para dentro do quadro de 1152 × 552.
 *
 * `useRegistroK4` liga o registro parcial ao teclado de toque: o ✓ põe o número na jogada e decide
 * (o servidor confere). A tela diz qual lacuna deve estar aberta (`desejada`); o teclado vai para
 * ela no começo, quando a conferência volta (marcas `etapa-N` ou `lacuna-<i>`) e quando o quadro
 * destrava; enquanto a criança mexe no brinquedo, fica onde está.
 */

export { CORES, pos }

/** O anel dos protótipos: neutro do tema, alvo amarelo, certo verde, errado vermelho. */
export const ANEL_K4 = {
  certo: `0 0 0 4px ${CORES.verde}, 0 6px 0 4px ${CORES.verdeEscuro}`,
  errado: `0 0 0 5px ${CORES.vermelho}, 0 6px 0 5px ${CORES.vermelhoEscuro}`,
  alvo: `0 0 0 5px ${CORES.amarelo}, 0 6px 0 5px #b98100`,
} as const
export const TREME_K4 = 'fg-shake .35s ease 2'
export const TINTA = '#0f1a33'

type ComRegistro = Readonly<{ registro: readonly (number | null)[] }>

export type RegistroK4 = Readonly<{
  teclado: Teclado
  /** O número na lacuna `i` (ou `null`). */
  valor: (i: number) => number | null
  /** O servidor marcou a lacuna `i` como errada. */
  errada: (i: number) => boolean
  /** A lacuna `i` tem número e não está marcada errada. */
  feita: (i: number) => boolean
  /** Abre a lacuna `i` no teclado. */
  abrir: (i: number) => void
}>

export function useRegistroK4<P extends ComRegistro>({
  lacunas,
  play,
  marks,
  disabled,
  desejada,
  decide,
  onSay,
}: Readonly<{
  lacunas: readonly number[]
  play: P
  marks: ReadonlySet<string>
  disabled: boolean
  /** A lacuna que a tela quer aberta agora (`null` = teclado fechado). */
  desejada: number | null
  decide: (play: P) => void
  onSay: (texto: string) => void
}>): RegistroK4 {
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) => {
      const i = Number(alvo.slice(1))
      decide({ ...play, registro: registroCom(play.registro, i, numero, lacunas.length) })
    },
  })
  const chave = [...marks].sort().join(' ')
  const antes = useRef<{ primeira: boolean; travado: boolean }>({ primeira: true, travado: false })
  // biome-ignore lint/correctness/useExhaustiveDependencies: o teclado só muda com a conferência
  useEffect(() => {
    const { primeira, travado } = antes.current
    antes.current = { primeira: false, travado: disabled }
    if (disabled) {
      teclado.fecha()
      return
    }
    if (!primeira && !travado && !chave) return
    const alvo = desejada === null ? null : `r${desejada}`
    if (alvo === teclado.alvo) return
    if (desejada === null) teclado.fecha()
    else teclado.abre(`r${desejada}`, k4TecladoMax(lacunas[desejada] ?? 1))
  }, [chave, disabled])
  const valor = (i: number) => play.registro[i] ?? null
  const errada = (i: number) => marks.has(`lacuna-${i}`)
  return {
    teclado,
    valor,
    errada,
    feita: (i) => valor(i) !== null && !errada(i),
    abrir: (i) => teclado.abre(`r${i}`, k4TecladoMax(lacunas[i] ?? 1)),
  }
}

/**
 * A lacuna que a tela quer aberta: a marcada errada, ou a primeira vazia se `pode(i)` (o
 * brinquedo já chegou lá); senão `null` (teclado fechado).
 */
export function lacunaDesejada(
  lacunas: readonly number[],
  registro: readonly (number | null)[],
  marks: ReadonlySet<string>,
  pode: (i: number) => boolean = () => true,
): number | null {
  for (let i = 0; i < lacunas.length; i++) {
    if (marks.has(`lacuna-${i}`)) return i
    if ((registro[i] ?? null) === null) return pode(i) ? i : null
  }
  return null
}

/**
 * O registro sem os números que o servidor marcou errados: mexer no brinquedo apaga as marcas, e
 * o número errado não pode ficar parecendo aceito.
 */
export function semErradas(
  registro: readonly (number | null)[],
  marks: ReadonlySet<string>,
): (number | null)[] {
  return registro.map((v, i) => (marks.has(`lacuna-${i}`) ? null : v))
}

/**
 * Uma lacuna do registro (as caixas de algarismo do kit), aberta só pela tela: tocar nela não
 * muda o teclado (o teclado aceita um algarismo a mais do que a lacuna mostra).
 */
export function LacunaK4({
  registro,
  i,
  digitos,
  tema,
  x,
  y,
  largura,
  altura,
  tamanho,
  gap,
  rotulo,
  inline = false,
}: Readonly<{
  registro: RegistroK4
  i: number
  digitos: number
  tema: TemaAula
  /** Medidas do protótipo (página 1200 × 800); com `inline`, ignoradas (a linha posiciona). */
  x?: number
  y?: number
  inline?: boolean
  largura?: number
  altura?: number
  tamanho?: number
  gap?: number
  rotulo: string
}>) {
  const v = registro.valor(i)
  const lacuna = (
    <LacunaAula
      teclado={registro.teclado}
      alvo={`r${i}`}
      max={digitos}
      valor={v}
      errada={registro.errada(i)}
      tema={tema}
      left={inline ? 0 : (x ?? 24) - 24}
      top={inline ? 0 : (y ?? 112) - 112}
      largura={largura}
      altura={altura}
      tamanho={tamanho}
      gap={gap}
      disabled
      rotulo={`${rotulo}: ${registro.feita(i) ? v : registro.teclado.alvo === `r${i}` ? registro.teclado.digitos || 'vazia' : 'vazia'}`}
    />
  )
  if (!inline) return lacuna
  // Dentro de uma linha de texto: a caixa ocupa o seu lugar (a lacuna do kit é absoluta).
  const ativa = registro.teclado.alvo === `r${i}`
  const n = Math.max(digitos, ativa ? registro.teclado.digitos.length : String(v ?? '').length)
  const w = largura ?? 54
  return (
    <span
      className="relative inline-block flex-none"
      style={{ width: n * w + (n - 1) * (gap ?? 6), height: altura ?? 70 }}
    >
      {lacuna}
    </span>
  )
}

/** Uma linha do registro: o texto em Baloo e, ao lado, a lacuna (coordenadas do protótipo). */
export function LinhaK4({
  x,
  y,
  children,
  tamanho = 44,
  cor = TINTA,
  style,
}: Readonly<{
  x: number
  y: number
  children: ReactNode
  tamanho?: number
  cor?: string
  style?: CSSProperties
}>) {
  return (
    <div
      className="fg-pop"
      style={{
        ...pos(x, y),
        gap: 8,
        ...BALOO,
        height: 74,
        display: 'flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
        fontSize: tamanho,
        color: cor,
        zIndex: 12,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

/** Rótulo curto do protótipo (Nunito 900). */
export function RotuloK4({
  children,
  cor,
  style,
}: Readonly<{ children: ReactNode; cor: string; style?: CSSProperties }>) {
  return (
    <span aria-hidden="true" style={{ ...NUNITO, fontSize: 20, color: cor, ...style }}>
      {children}
    </span>
  )
}

/** O botão branco do tema (cortes, colunas): anel neutro, alvo, certo ou errado. */
export function BotaoK4({
  label,
  onClick,
  disabled,
  tema,
  estado = 'neutro',
  style,
  className,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled: boolean
  tema: TemaAula
  estado?: 'neutro' | 'alvo' | 'certo' | 'errado'
  style: CSSProperties
  className?: string
  children: ReactNode
}>) {
  return (
    <ControleDoJogo
      certo={estado === 'certo'}
      errado={estado === 'errado'}
      tom={estado === 'alvo' ? 'amarelo' : 'branco'}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn('border-0 p-0 transition active:translate-y-1', className)}
      style={{
        ...BALOO,
        borderRadius: 20,
        cursor: disabled ? 'default' : 'pointer',
        color: tema.deep,
        background:
          estado === 'errado'
            ? CORES.vermelhoClaro
            : estado === 'certo'
              ? CORES.verdeClaro
              : estado === 'alvo'
                ? '#fff8dc'
                : '#ffffff',
        boxShadow:
          estado === 'errado'
            ? ANEL_K4.errado
            : estado === 'certo'
              ? ANEL_K4.certo
              : estado === 'alvo'
                ? ANEL_K4.alvo
                : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
        animation: estado === 'errado' ? TREME_K4 : undefined,
        ...style,
      }}
    >
      {children}
    </ControleDoJogo>
  )
}
