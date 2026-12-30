'use client'

import {
  type FaiscaGameConfig,
  type FaiscaGameMechanic,
  type FaiscaGamePlay,
  faiscaGameClaim,
  faiscaWayCheck,
} from '@sistemazero/core/activity-games'
import { Check, X } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../lib/cn'
import type { FaiscaGameProps } from './faisca-game-kit'
import { ControleDoJogo } from './faisca-game-kit'

/**
 * Peças comuns do Faísca Avançado (os quatro pilares: criar, achar todos, o Zappy errou? e mostrar
 * sem escrever), com o visual dos protótipos do canvas "Matemática · Faísca · Avançado".
 *
 * O estado da rodada que não é da jogada (`verdict`, `found`, `done`) chega em `round`
 * (`FaiscaRound`), que o despacho (`FaiscaGameFields`) põe em todo jogo. Nada aqui conhece a
 * solução: “vale?” e “já tem?” vêm de `faiscaWayCheck`, público, o mesmo que o servidor usa.
 */

/** O que a rodada guarda fora da jogada, e como mudar. Nenhuma destas funções confere sozinha:
 * quem decide é `faiscaGameDecides` no palco (ex.: `found` chegou ao pedido, `done` aumentou). */
export type FaiscaRound = Readonly<{
  /** A placa do Zappy: o que a criança respondeu (`null` = ainda não respondeu). */
  verdict: 'certo' | 'errado' | null
  /** Os jeitos guardados (criar; caminhos de N setas): jogadas inteiras. */
  found: readonly FaiscaGamePlay[]
  /** Quantas vezes apertou “Achei todos”. */
  done: number
  onVerdict: (verdict: 'certo' | 'errado') => void
  /** Guarda a lista de jeitos e já põe a jogada nova (`reset`, a jogada limpa para o próximo jeito). */
  onFound: (found: readonly FaiscaGamePlay[], reset: FaiscaGamePlay) => void
  /** “Achei todos”: soma um em `done` (com a jogada atual, ou `play` se vier) e o palco confere. */
  onDone: (play?: FaiscaGamePlay) => void
}>

/** Uma rodada sem estado extra (fora do Avançado ou num teste): nada acontece. */
export const FAISCA_ROUND_INERTE: FaiscaRound = {
  verdict: null,
  found: [],
  done: 0,
  onVerdict: () => {},
  onFound: () => {},
  onDone: () => {},
}

export const PEDIR_VEREDITO = 'Primeiro me diga: está certo ou não está?'
/** Os dois botões da placa, para quem ainda não lê. */
export const LEITURA_DA_PLACA =
  'O botão com o certinho é: está certo. O botão com o xis é: não está.'

/** As props de um jogo do Avançado: as de sempre, com `round` garantido. */
export type FaiscaAvGameProps<M extends FaiscaGameMechanic> = FaiscaGameProps<M> &
  Readonly<{ round: FaiscaRound }>

/**
 * O balão já traz a afirmação. A placa com “Está certo” / “Não está”. Some sozinha quando o jogo não tem
 * placa (`faiscaGameClaim(config)` = null) e depois que a criança responde.
 *
 * Uso: `<PlacaDoZappy config={config} round={round} onSay={onSay} disabled={disabled} />`
 * no topo do brinquedo. Ao responder, grava o veredito, e o pedido da prova entra no alto do balão
 * (`pedidoDaVez`). O Zappy diz a mesma coisa nos dois casos: às vezes ele acerta, às vezes não, e
 * quem descobre é a criança. O jogo confere a demonstração, não o veredito; enquanto a placa está à
 * vista, o brinquedo pode ficar travado (`placaAberta(config, round)`).
 */
export function PlacaDoZappy({
  config,
  round,
  onSay,
  disabled,
  className,
}: Readonly<{
  config: FaiscaGameConfig
  round: FaiscaRound
  onSay: (text: string) => void
  disabled?: boolean
  className?: string
}>) {
  const claim = faiscaGameClaim(config)
  if (!claim || round.verdict !== null) return null
  return (
    <fieldset
      className={cn('fg-placa flex min-w-0 flex-wrap justify-center gap-3 p-2', className)}
      disabled={disabled}
    >
      <legend className="sr-only">A afirmação está certa?</legend>
      <ControleDoJogo
        data-fluido=""
        type="button"
        aria-label="Está certo"
        disabled={disabled}
        onClick={() => {
          round.onVerdict('certo')
          onSay('Vamos descobrir juntos!')
        }}
        className="min-h-16 rounded-[1.25rem] bg-white px-4 text-lg font-black text-slate-900 shadow-[0_0_0_3px_var(--sz-line),0_5px_0_3px_var(--sz-card-step)] transition active:translate-y-1 disabled:opacity-50"
      >
        <span className="flex items-center gap-2">
          <Check className="size-6" strokeWidth={4} aria-hidden="true" /> Está certo
        </span>
      </ControleDoJogo>
      <ControleDoJogo
        data-fluido=""
        type="button"
        aria-label="Não está"
        disabled={disabled}
        onClick={() => {
          round.onVerdict('errado')
          onSay('Vamos descobrir juntos!')
        }}
        className="min-h-16 rounded-[1.25rem] bg-white px-4 text-lg font-black text-slate-900 shadow-[0_0_0_3px_var(--sz-line),0_5px_0_3px_var(--sz-card-step)] transition active:translate-y-1 disabled:opacity-50"
      >
        <span className="flex items-center gap-2">
          <X className="size-6" strokeWidth={4} aria-hidden="true" /> Não está
        </span>
      </ControleDoJogo>
    </fieldset>
  )
}

/** A placa ainda espera resposta (o brinquedo pode esperar por ela). */
export function placaAberta(config: FaiscaGameConfig, round: FaiscaRound): boolean {
  return Boolean(faiscaGameClaim(config)) && round.verdict === null
}

/**
 * A fileira de achados: uma miniatura por achado e as vagas vazias (tracejadas) que faltam.
 * `total` = quantos há para achar (`faiscaAllCount(config)`); sem `total`, sem vagas. `shake` é o
 * índice que acabou de repetir (“Esse já tem!”): ele treme. `marks` do servidor com `achado-i`
 * também fazem tremer.
 *
 * Uso: `<FileiraDeAchados total={n} shake={i} marks={marks}>{achados.map(a => <Mini …/>)}</FileiraDeAchados>`
 */
export function FileiraDeAchados({
  children,
  total,
  shake,
  marks,
  label = 'Achados',
  vazias = true,
  className,
}: Readonly<{
  children: readonly ReactNode[]
  total?: number | null
  shake?: number | null
  marks?: ReadonlySet<string>
  label?: string
  /** Mostra as vagas que faltam (no criar, sempre; no achar todos, como pista do quanto falta). */
  vazias?: boolean
  className?: string
}>) {
  const slots = Math.max(children.length, vazias && total ? total : 0)
  return (
    <ol aria-label={label} className={cn('flex flex-wrap items-center gap-2 sm:gap-3', className)}>
      {Array.from({ length: slots }, (_, index) => {
        const item = children[index]
        const tremendo = shake === index || marks?.has(`achado-${index}`)
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a ordem em que achou
            key={index}
            data-fg-achado={item ? index : undefined}
            className={cn(
              'flex min-h-16 min-w-16 items-center justify-center rounded-2xl p-1.5',
              item
                ? 'bg-white shadow-[0_0_0_3px_var(--fg-ilha-linha,var(--kz-guardado-suave))]'
                : 'border-[3px] border-dashed border-slate-300 bg-slate-50',
              tremendo && 'fg-wrong',
            )}
          >
            {item ?? <span className="sr-only">Vaga</span>}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * O botão “Achei todos” (ou “Achei todas”): soma um em `done`, e o palco confere. Na primeira vez
 * o servidor dá uma dica geral; da segunda em diante diz quantos faltam.
 */
export function BotaoAcheiTodos({
  round,
  play,
  disabled,
  texto = 'Achei todos',
  className,
}: Readonly<{
  round: FaiscaRound
  play?: FaiscaGamePlay
  disabled?: boolean
  texto?: string
  className?: string
}>) {
  return (
    <ControleDoJogo
      data-fluido=""
      type="button"
      disabled={disabled}
      onClick={() => round.onDone(play)}
      className={cn(
        'sz-display min-h-16 rounded-[1.6rem] bg-white px-5 text-2xl text-[var(--fg-ilha-escura,var(--kz-verde-degrau))] shadow-[0_0_0_3px_var(--fg-ilha-linha,var(--kz-guardado-suave)),0_7px_0_3px_var(--fg-ilha-linha,var(--kz-guardado-suave))] transition active:translate-y-1 disabled:opacity-50 sm:min-h-20 sm:text-[1.75rem]',
        className,
      )}
    >
      {texto}
    </ControleDoJogo>
  )
}

/**
 * “Guardar jeito” (criar; caminhos de N setas): confere este jeito com `faiscaWayCheck` (público).
 * Vale → entra em `found`, a jogada volta a `reset` e o Zappy diz `guardei` (o palco confere
 * sozinho quando `found` chega ao pedido). Não vale → o Zappy diz o porquê, e `marks` locais
 * destacam o que errou (ex.: `achado-1` quando repete). Devolve `[guardar, marcasLocais, tremendo]`.
 *
 * Uso:
 * ```tsx
 * const [guardar, locais, shake] = useGuardarJeito(config, round, onSay)
 * <GameButton onClick={() => guardar(play, resetPlay, 'Deu! Agora faça de OUTRO jeito.')}>Guardar</GameButton>
 * <FileiraDeAchados shake={shake} marks={locais}>…</FileiraDeAchados>
 * ```
 * Junte `locais` com os `marks` do servidor para destacar o que errou.
 */
export function useGuardarJeito(
  config: FaiscaGameConfig,
  round: FaiscaRound,
  onSay: (text: string) => void,
): readonly [
  (play: FaiscaGamePlay, reset: FaiscaGamePlay, guardei?: string) => boolean,
  ReadonlySet<string>,
  number | null,
] {
  const [locais, setLocais] = useState<ReadonlySet<string>>(new Set())
  const [shake, setShake] = useState<number | null>(null)
  function guardar(play: FaiscaGamePlay, reset: FaiscaGamePlay, guardei?: string) {
    const check = faiscaWayCheck(config, play, round.found)
    if (!check.ok) {
      const marks = new Set(check.marks ?? [])
      setLocais(marks)
      const repetido = [...marks].find((mark) => mark.startsWith('achado-'))
      setShake(repetido ? Number(repetido.slice('achado-'.length)) : null)
      onSay(check.feedback)
      return false
    }
    setLocais(new Set())
    setShake(null)
    round.onFound([...round.found, play], reset)
    if (guardei) onSay(guardei)
    return true
  }
  return [guardar, locais, shake] as const
}

/**
 * Um placeholder enquanto o jogo do grupo não está pronto (os stubs de `av-jogos-*.tsx`).
 * Some quando o agente do grupo trocar pelo brinquedo de verdade.
 */
export function AvEmConstrucao({ nome }: Readonly<{ nome: string }>) {
  return (
    <div
      data-fg-av-stub={nome}
      className="flex min-h-64 items-center justify-center rounded-3xl border-4 border-dashed border-slate-300 p-6 text-center text-2xl font-black text-slate-400"
    >
      {nome}
    </div>
  )
}
