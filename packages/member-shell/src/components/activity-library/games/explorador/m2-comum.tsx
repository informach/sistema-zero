'use client'

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'

/**
 * Peças comuns dos jogos E05–E08 do Explorador (acampamento 2, verde), com o visual dos protótipos
 * do canvas. As cores vêm das variáveis do acampamento (o Kids põe); sem elas, o verde do canvas.
 */
export const VERDE = {
  main: 'var(--fg-ilha, #0b7a54)',
  deep: 'var(--fg-ilha-escura, #075c3f)',
  linha: 'var(--fg-ilha-linha, #9cd1b5)',
  clara: 'var(--fg-ilha-clara, #d9efe4)',
  /** O texto escuro do acampamento (#06472f no canvas). */
  texto: 'color-mix(in srgb, var(--fg-ilha, #0b7a54) 55%, #00140c)',
  /** O fundo claro das casas e cabeçalhos (#e4f4ea no canvas). */
  casa: 'color-mix(in srgb, var(--fg-ilha-clara, #d9efe4) 55%, white)',
  /** O fundo do brinquedo (#f3faf6 no canvas). */
  fundo: 'color-mix(in srgb, var(--fg-ilha-clara, #d9efe4) 28%, white)',
} as const
export const TINTA = '#0f1a33'
/** As letras do canvas, também dentro dos SVG dos cartões. */
export const BALOO = "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)"
export const NUNITO = 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)'
export const ANEL_BRANCO = '0 0 0 3px #d6deea, 0 7px 0 3px #b9c6d9'
export const ANEL_OK = '0 0 0 5px #0f9a55, 0 8px 0 5px #0a6e3c'
export const ANEL_RUIM = '0 0 0 5px #cf3f36, 0 8px 0 5px #9e2a22'

/**
 * O ritmo das animações (o robô anda, as fitas deslizam). Mutável só para os testes de DOM
 * andarem rápido.
 */
export const M2_PACE = { passo: 520 }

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
export const palavraF = (n: number) => (n === 1 ? 'uma' : n === 2 ? 'duas' : palavra(n))
export const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Um índice que treme por meio segundo (a foto repetida, o voto na coluna errada). */
export function useTreme<T>(): readonly [T | null, (value: T) => void] {
  const [valor, setValor] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const tremer = (value: T) => {
    if (timer.current) clearTimeout(timer.current)
    setValor(value)
    timer.current = setTimeout(() => setValor(null), 900)
  }
  return [valor, tremer] as const
}

/** Recados e passos que vêm depois (o robô anda um comando de cada vez). */
export function useDepois() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer)
    },
    [],
  )
  const depois = (action: () => void, ms: number) => {
    timers.current.push(setTimeout(action, ms))
  }
  const cancelar = () => {
    for (const timer of timers.current) clearTimeout(timer)
    timers.current = []
  }
  return { depois, cancelar }
}

/** Botão grande do canvas (Andar, Tirar foto, Encostar na parede…). */
export function Botao({
  label,
  onClick,
  disabled,
  pressed,
  tom,
  className,
  style,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
  tom: 'amarelo' | 'branco' | 'verde' | 'contorno' | 'cinza' | 'laranja' | 'azulado'
  className?: string
  style?: CSSProperties
  children: ReactNode
}>) {
  const tons: Record<typeof tom, CSSProperties> = {
    amarelo: { background: '#ffc02e', color: TINTA, boxShadow: '0 8px 0 #b98100' },
    branco: { background: '#fff', color: TINTA, boxShadow: ANEL_BRANCO },
    verde: { background: VERDE.main, color: '#fff', boxShadow: `0 7px 0 ${VERDE.deep}` },
    contorno: {
      background: '#fff',
      color: VERDE.texto,
      boxShadow: `0 0 0 3px ${VERDE.linha}, 0 7px 0 3px ${VERDE.linha}`,
    },
    cinza: { background: '#3b4a6b', color: '#fff', boxShadow: '0 7px 0 #1f2a44' },
    laranja: { background: '#e8701a', color: '#fff', boxShadow: '0 7px 0 #a44c0c' },
    azulado: { background: '#0f9a55', color: '#fff', boxShadow: '0 7px 0 #0a6e3c' },
  }
  return (
    <ControleDoJogo
      data-fluido=""
      tom={tom}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'sz-display flex min-h-14 shrink-0 items-center justify-center gap-2.5 rounded-[24px] px-4 font-extrabold transition active:translate-y-1 disabled:opacity-50',
        className,
      )}
      style={{ ...tons[tom], ...style }}
    >
      {children}
    </ControleDoJogo>
  )
}

/**
 * As cartas de número do canvas: o algarismo grande, verde-escuro, no branco. A carta errada que
 * o servidor marcou (`carta-n`, ou `errada` local) fica vermelha e treme; a certa, verde.
 */
export function Cartas({
  options,
  value,
  disabled,
  marks,
  passou,
  errada,
  onPick,
  className,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  /** A carta escolhida está certa (no brinquedo do cartão, quem sabe é o próprio brinquedo). */
  passou?: boolean
  /** Uma carta errada que o brinquedo marcou sozinho (no cartão, sem servidor). */
  errada?: number | null
  onPick: (value: number) => void
  className?: string
}>) {
  return (
    <fieldset
      className={cn('flex flex-wrap justify-center gap-3 @min-[44rem]:gap-4', className)}
      disabled={disabled}
    >
      <legend className="sr-only">Escolha uma carta</legend>
      {options.map((option) => {
        const on = value === option
        const ruim = on && (marks.has(`carta-${option}`) || errada === option)
        const ok = on && Boolean(passou)
        return (
          <ControleDoJogo
            errado={ruim}
            certo={ok}
            key={option}
            type="button"
            aria-label={`${option}`}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn(
              // Em pé (contêiner estreito) as cartas ficam um pouco menores, para caber três numa linha.
              'fg-card sz-display grid h-[88px] w-[100px] shrink-0 place-items-center rounded-[24px] text-[48px] font-extrabold transition active:translate-y-1 @min-[44rem]:h-[104px] @min-[44rem]:w-[124px] @min-[44rem]:rounded-[26px] @min-[44rem]:text-[56px]',
              ruim && 'fg-wrong',
            )}
            style={{
              color: VERDE.texto,
              background: ok ? '#d5f2e1' : ruim ? '#fde8e6' : '#fff',
              boxShadow: ok ? ANEL_OK : ruim ? ANEL_RUIM : ANEL_BRANCO,
            }}
          >
            {option}
          </ControleDoJogo>
        )
      })}
    </fieldset>
  )
}

/** Uma pergunta curta escrita no brinquedo (o Zappy fala junto). */
export function Pergunta({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <p
      className={cn('sz-display text-[26px] leading-[1.1] font-extrabold', className)}
      style={{ color: VERDE.texto }}
    >
      {children}
    </p>
  )
}
