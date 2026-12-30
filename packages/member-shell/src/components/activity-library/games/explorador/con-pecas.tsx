'use client'

import type { QuadroDoCon, QuadroDoConDe } from '@sistemazero/core/activity-games'
import {
  type CSSProperties,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo, FaiscaEscala } from '../faisca-game-kit'
import { BALOO, COR, NUNITO } from './m1-pecas'

/**
 * As peças comuns dos quadros do Construtor (`aula_con_ano`): a caixa que encolhe o desenho até caber
 * no lugar dele, os botões, o contador, a fração em pé e o dinheiro. As medidas são as do quadro da
 * aula (1152 × 552); a área do material tem `CON_LARGURA` × `CON_ALTURA`.
 */
export const CON_LARGURA = 690
export const CON_ALTURA = 458

export type PropsDoCon<T extends QuadroDoCon['tipo']> = Readonly<{
  q: QuadroDoConDe<T>
  v: readonly number[]
  /** Nada mexe agora: a conferência não voltou, a etapa é outra ou o momento já passou. */
  travado: boolean
  /** O quadro já está certo: os botões de mexer saem, e o desenho fica para consulta. */
  parado: boolean
  marks: ReadonlySet<string>
  mudar: (valores: readonly number[]) => void
  dizer: (texto: string) => void
}>

export const troca = (v: readonly number[], i: number, novo: number) =>
  v.map((n, j) => (j === i ? novo : n))
export const contar = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)

/** As cores das coisas do quadro, sempre com o texto por cima em tinta escura. */
export const CORES_DO_CON = ['#3b82f6', '#fb923c', '#22c55e', '#a855f7', '#f43f5e'] as const
export const HEX_DO_BLOCO: Readonly<Record<string, string>> = {
  azul: '#60a5fa',
  amarelo: '#facc15',
  verde: '#4ade80',
  vermelho: '#f87171',
  roxo: '#c084fc',
}

/**
 * Encolhe o conteúdo até caber na caixa e o deixa no centro. O arraste de dentro acompanha o dedo: a
 * escala entra na do palco, como no `Quadro`.
 */
export function Encaixa({
  largura,
  altura,
  children,
  style,
  noAlto = false,
}: Readonly<{
  largura: number
  altura: number
  children: ReactNode
  style?: CSSProperties
  noAlto?: boolean
}>) {
  const dentro = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  const palco = useContext(FaiscaEscala)
  useLayoutEffect(() => {
    const el = dentro.current
    if (!el) return
    const medir = () => {
      const agora = Math.min(
        1,
        el.scrollHeight ? altura / el.scrollHeight : 1,
        el.scrollWidth ? largura / el.scrollWidth : 1,
      )
      setEscala((antes) => (Math.abs(antes - agora) < 0.004 ? antes : agora))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [altura, largura])
  return (
    <div
      className={cn('flex justify-center', noAlto ? 'items-start' : 'items-center')}
      style={{ width: largura, height: altura, ...style }}
    >
      <div
        ref={dentro}
        style={{
          width: largura,
          flexShrink: 0,
          transform: escala < 1 ? `scale(${escala})` : undefined,
          transformOrigin: noAlto ? 'top center' : 'center',
        }}
      >
        <FaiscaEscala.Provider value={palco * escala}>{children}</FaiscaEscala.Provider>
      </div>
    </div>
  )
}

/** O botão dos quadros: cheio na cor da aula, ou branco com a borda dela (`claro`). */
export function BotaoCon({
  children,
  rotulo,
  onClick,
  disabled = false,
  claro = false,
  aceso,
  treme = false,
  style,
}: Readonly<{
  children: ReactNode
  rotulo: string
  onClick: () => void
  disabled?: boolean
  claro?: boolean
  /** Botão de escolha: diz se é a escolhida. */
  aceso?: boolean
  treme?: boolean
  style?: CSSProperties
}>) {
  const branco = claro || aceso === false
  return (
    <ControleDoJogo
      tom={aceso ? 'amarelo' : branco ? 'branco' : 'ilha'}
      type="button"
      aria-label={rotulo}
      aria-pressed={aceso}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 border-0 transition active:translate-y-1',
        treme && 'fg-wrong',
      )}
      style={{
        ...BALOO,
        lineHeight: 1.05,
        minWidth: 56,
        minHeight: 54,
        padding: '4px 14px',
        borderRadius: 18,
        fontSize: 23,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled && !aceso ? 0.5 : 1,
        color: aceso ? COR.tinta : branco ? COR.ilhaEscura : '#fff',
        background: aceso ? COR.amarelo : branco ? '#fff' : COR.ilha,
        boxShadow: treme
          ? `0 0 0 4px ${COR.vermelho}`
          : aceso
            ? `inset 0 0 0 3px ${COR.amareloEscuro}, 0 5px 0 ${COR.amareloEscuro}`
            : branco
              ? `inset 0 0 0 3px ${COR.ilhaLinha}, 0 5px 0 ${COR.ilhaLinha}`
              : `0 5px 0 ${COR.ilhaEscura}`,
        ...style,
      }}
    >
      {children}
    </ControleDoJogo>
  )
}

/** Menos, o que está sendo contado e mais. */
export function Contador({
  nome,
  children,
  menos,
  mais,
  disabled,
  lado = 52,
}: Readonly<{
  nome: string
  children: ReactNode
  /** `null` desliga o botão: não dá para passar dali. */
  menos: (() => void) | null
  mais: (() => void) | null
  disabled: boolean
  lado?: number
}>) {
  const botao = (sinal: string, rotulo: string, acao: (() => void) | null) => (
    <BotaoCon
      claro
      rotulo={rotulo}
      disabled={disabled || !acao}
      onClick={() => acao?.()}
      style={{ minWidth: lado, minHeight: lado, padding: 0, fontSize: 30, borderRadius: 16 }}
    >
      {sinal}
    </BotaoCon>
  )
  return (
    <div role="group" aria-label={nome} className="flex items-center justify-center gap-2">
      {botao('−', `Menos: ${nome}`, menos)}
      {children}
      {botao('+', `Mais: ${nome}`, mais)}
    </div>
  )
}

/** Um rótulo pequeno do quadro. */
export function Rotulo({
  children,
  tamanho = 17,
  cor = COR.cinzaTexto,
  style,
}: Readonly<{ children: ReactNode; tamanho?: number; cor?: string; style?: CSSProperties }>) {
  return <span style={{ ...NUNITO, fontSize: tamanho, color: cor, ...style }}>{children}</span>
}

/** Texto grande do quadro. */
export function Numero({
  children,
  tamanho = 30,
  cor = COR.tinta,
  style,
}: Readonly<{ children: ReactNode; tamanho?: number; cor?: string; style?: CSSProperties }>) {
  return (
    <span style={{ ...BALOO, lineHeight: 1.1, fontSize: tamanho, color: cor, ...style }}>
      {children}
    </span>
  )
}

const FRACAO = /^(\d+)\/(\d+)$/
/** “3/4” com o traço deitado; qualquer outro texto fica como veio. */
export function Fracao({
  texto,
  tamanho = 26,
  cor = COR.tinta,
}: Readonly<{ texto: string; tamanho?: number; cor?: string }>) {
  const partes = FRACAO.exec(texto)
  if (!partes)
    return (
      <Numero tamanho={tamanho} cor={cor}>
        {texto}
      </Numero>
    )
  return (
    <span
      role="img"
      aria-label={texto}
      className="inline-flex flex-col items-center"
      style={{ ...BALOO, fontSize: tamanho, color: cor, lineHeight: 1 }}
    >
      <span aria-hidden="true">{partes[1]}</span>
      <span
        aria-hidden="true"
        style={{ width: tamanho * 1.1, height: 3, margin: '2px 0', background: cor }}
      />
      <span aria-hidden="true">{partes[2]}</span>
    </span>
  )
}

/** Uma caixa branca com a borda da aula. */
export const CAIXA: CSSProperties = {
  borderRadius: 20,
  background: '#fff',
  boxShadow: `inset 0 0 0 3px ${COR.borda}`,
}
export const ERRO = `0 0 0 5px ${COR.vermelho}`

const NOTAS: Readonly<Record<number, readonly [string, string]>> = {
  200: ['#cfe8ff', '#1f5f99'],
  500: ['#e6d8ff', '#6338aa'],
  1000: ['#ffd3cb', '#a8323a'],
  2000: ['#ffeaa8', '#8a6100'],
  5000: ['#ffd9b0', '#9a4d08'],
  10000: ['#c9f0f2', '#0f6a70'],
}
const escreve = (valor: number) =>
  valor >= 100 ? `${valor / 100} ${valor === 100 ? 'real' : 'reais'}` : `${valor} centavos`
/** A nota ou a moeda, com o valor escrito (em centavos). */
export function Dinheiro({ valor, escala = 1 }: Readonly<{ valor: number; escala?: number }>) {
  const nota = NOTAS[valor]
  if (nota)
    return (
      <span
        role="img"
        aria-label={`nota de ${escreve(valor)}`}
        className="inline-grid shrink-0 place-items-center"
        style={{
          ...BALOO,
          width: 82 * escala,
          height: 42 * escala,
          borderRadius: 7 * escala,
          fontSize: 21 * escala,
          color: nota[1],
          background: nota[0],
          boxShadow: `inset 0 0 0 ${2.5 * escala}px ${nota[1]}, inset 0 0 0 ${5 * escala}px #ffffffb0`,
        }}
      >
        {`R$ ${valor / 100}`}
      </span>
    )
  const lado = (valor === 100 ? 54 : valor === 50 ? 50 : valor === 25 ? 52 : 46) * escala
  const dourada = valor === 25 || valor === 10
  return (
    <span
      role="img"
      aria-label={`moeda de ${escreve(valor)}`}
      className="inline-grid shrink-0 place-items-center"
      style={{
        ...BALOO,
        width: lado,
        height: lado,
        borderRadius: 99,
        lineHeight: 0.95,
        fontSize: (valor === 100 ? 15 : 17) * escala,
        color: COR.tinta,
        background:
          valor === 100 ? '#eef1f5' : dourada ? '#f7d469' : valor === 50 ? '#e3e8ee' : '#eab08a',
        boxShadow: `inset 0 0 0 ${(valor === 100 ? 7 : 3) * escala}px ${
          valor === 100 || dourada ? '#d19c1d' : valor === 50 ? '#94a3b8' : '#a3582c'
        }`,
      }}
    >
      {valor === 100 ? (
        <span className="flex flex-col items-center">
          R$<span>1</span>
        </span>
      ) : (
        valor
      )}
    </span>
  )
}

/** O número escondido da conta ("□ + 4 = 10"): o glifo da letra sai pequeno demais para se ler. */
export function Quadradinho({ tamanho = 25 }: Readonly<{ tamanho?: number }>) {
  return (
    <span
      role="img"
      aria-label="número escondido"
      style={{
        display: 'inline-block',
        width: tamanho * 0.9,
        height: tamanho * 0.9,
        borderRadius: tamanho * 0.18,
        verticalAlign: '-0.12em',
        background: COR.amareloClaro,
        boxShadow: `inset 0 0 0 ${Math.max(2, Math.round(tamanho / 9))}px ${COR.tinta}`,
      }}
    />
  )
}
