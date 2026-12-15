'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { ArrowLeft, Play, Star, Users, X } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'

/**
 * A casca da tela de jogo da Faísca (proposta "A tela é o jogo", 15/12/2026): a barra de jogo, a
 * festa de cada rodada, o Sair que guarda e a gaveta do adulto. Quem hospeda (o Kids) dá a parada,
 * a saída, o texto do adulto e a tela de fim; o player cuida das rodadas, da pausa e da conclusão.
 *
 * As cores vêm das variáveis da ilha (`--fg-ilha`, `--fg-ilha-escura`, `--fg-ilha-clara`,
 * `--fg-ilha-linha`), que o host põe no contêiner da tela; sem elas, o verde do Aprender.
 */
export type FaiscaGameChrome = Readonly<{
  /** A pílula da barra: o número da parada (quando o jogo está numa trilha) e o rótulo pequeno. */
  stop: Readonly<{ number: number | null; eyebrow: string | null }>
  /** O nome do voltar ("Voltar ao mapa da trilha"). */
  exitLabel: string
  onExit: () => void
  /** O conteúdo da gaveta "Para o adulto", com o andamento das rodadas. */
  adult: (progress: Readonly<{ done: number; total: number }>) => ReactNode
  /** A tela de fim, com a tentativa concluída. */
  finish: (view: ActivityPlayerView) => ReactNode
}>

export const FAISCA_ILHA_PADRAO = {
  '--fg-ilha': '#0b7a54',
  '--fg-ilha-escura': '#005639',
  '--fg-ilha-clara': '#d5f2e1',
  '--fg-ilha-linha': '#9fd8b8',
} as CSSProperties

const ILHA = 'var(--fg-ilha, #0b7a54)'
const ILHA_ESCURA = 'var(--fg-ilha-escura, #005639)'
const ILHA_LINHA = 'var(--fg-ilha-linha, #9fd8b8)'

type Round = Readonly<{ id: string; done: boolean; current: boolean }>

/** A barra de jogo: voltar, a parada, as estrelas das rodadas, o adulto e o Ouvir. */
export function FaiscaGameBar({
  title,
  stop,
  exitLabel,
  onExit,
  onAdult,
  listen,
  rounds,
  onSelect,
  disabled = false,
}: Readonly<{
  title: string
  stop: FaiscaGameChrome['stop']
  exitLabel: string
  onExit: () => void
  onAdult: () => void
  listen: readonly string[]
  /** Ausente na abertura: a barra sem as estrelas. */
  rounds?: readonly Round[]
  onSelect?: (id: string) => void
  disabled?: boolean
}>) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3" data-faisca-bar>
      <button
        type="button"
        onClick={onExit}
        aria-label={exitLabel}
        className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white text-[#0f1a33] sm:order-1 sm:size-16"
        style={{ boxShadow: `0 5px 0 ${ILHA_LINHA}` }}
      >
        <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
      </button>
      <div
        className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-[1.1rem] py-1.5 pr-4 pl-1.5 text-white sm:order-2 sm:min-h-16 sm:flex-none"
        style={{ background: ILHA, boxShadow: `0 5px 0 ${ILHA_ESCURA}` }}
      >
        {stop.number !== null ? (
          <span
            className="sz-display grid size-11 shrink-0 place-items-center rounded-xl bg-white text-2xl sm:size-12"
            style={{ color: ILHA }}
          >
            {stop.number}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-col">
          {stop.eyebrow ? (
            <span className="hidden truncate font-black text-xs uppercase tracking-[0.06em] opacity-90 sm:block">
              {stop.eyebrow}
            </span>
          ) : null}
          <span className="sz-display break-words text-lg leading-tight sm:text-2xl">{title}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={onAdult}
        aria-label="Para o adulto"
        className="flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-white px-3 font-extrabold text-[#33405c] text-sm sm:order-4 sm:px-4"
        style={{ boxShadow: `0 0 0 2px ${ILHA_LINHA}` }}
      >
        <Users className="size-5" aria-hidden />
        <span className="hidden md:inline">Para o adulto</span>
      </button>
      {/* No celular, as estrelas e o Ouvir descem para a segunda linha. */}
      <span aria-hidden className="basis-full sm:hidden" />
      {rounds ? (
        <nav aria-label="Rodadas" className="flex flex-1 justify-center sm:order-3">
          <ol className="m-0 flex list-none items-center p-0">
            {rounds.map((round, index) => (
              <li key={round.id} className="flex items-center">
                {index ? (
                  <span
                    aria-hidden
                    className="h-1.5 w-5 rounded-full sm:w-8"
                    style={{ background: round.done || round.current ? ILHA : ILHA_LINHA }}
                  />
                ) : null}
                <button
                  type="button"
                  aria-current={round.current ? 'step' : undefined}
                  aria-label={`Rodada ${index + 1}${round.done ? ', feita' : round.current ? ', agora' : ''}`}
                  disabled={disabled}
                  onClick={() => onSelect?.(round.id)}
                  className="grid size-12 place-items-center rounded-full bg-white disabled:cursor-default sm:size-14 aria-[current=step]:ring-4 aria-[current=step]:ring-[#ffc02e]"
                  style={{ boxShadow: `0 4px 0 ${ILHA_LINHA}` }}
                >
                  <Star
                    aria-hidden
                    className={cn(
                      'size-8 sm:size-9',
                      round.done ? 'fill-[#ffc02e] text-[#b98100]' : 'text-slate-300',
                    )}
                    strokeWidth={1.6}
                  />
                </button>
              </li>
            ))}
          </ol>
        </nav>
      ) : (
        <span className="flex-1 sm:order-3" />
      )}
      <ZappyOuvirButton
        textos={listen}
        className="fx-ouvir min-h-12 shrink-0 px-4 sm:order-5 sm:min-h-16"
      />
    </div>
  )
}

/** A festa da rodada: a estrela que voa, o Zappy e o próximo passo. */
export function FaiscaRoundWin({
  round,
  last,
  busy,
  onNext,
  onFinish,
  onClose,
}: Readonly<{
  round: number
  last: boolean
  busy: boolean
  onNext: () => void
  onFinish: () => void
  onClose: () => void
}>) {
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      style={{ background: `color-mix(in srgb, ${ILHA} 95%, transparent)` }}
      role="presentation"
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Rodada ${round} feita`}
        className="flex w-full max-w-xl flex-col items-center gap-5 text-center text-white outline-none"
      >
        <Star
          aria-hidden
          className="fg-voa size-36 fill-[#ffc02e] text-[#b98100] sm:size-44"
          strokeWidth={1}
        />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <ZappyStill expression="celebrating" className="fg-hop size-24 sm:size-28" />
          <p className="sz-display text-3xl leading-tight sm:text-5xl" aria-live="polite">
            {last ? 'Você ganhou a última estrela!' : 'Você ganhou uma estrela!'}
          </p>
        </div>
        {last ? (
          <button
            type="button"
            className="fx-botao fx-botao--g w-full sm:w-auto"
            style={{ background: '#ffc02e', color: '#0f1a33', boxShadow: '0 7px 0 #b98100' }}
            disabled={busy}
            aria-busy={busy}
            onClick={onFinish}
          >
            <Star className="size-8 fill-current" aria-hidden />
            <span>{busy ? 'Guardando...' : 'Ver as estrelas'}</span>
          </button>
        ) : (
          <button
            type="button"
            className="fx-botao fx-botao--g w-full sm:w-auto"
            style={{ background: '#ffc02e', color: '#0f1a33', boxShadow: '0 7px 0 #b98100' }}
            disabled={busy}
            onClick={onNext}
          >
            <Play className="size-8 fill-current" aria-hidden />
            <span>Próxima rodada</span>
          </button>
        )}
      </div>
    </div>
  )
}

/** O Sair: o jogo fica guardado. */
export function FaiscaExitDialog({
  busy,
  onStay,
  onLeave,
}: Readonly<{ busy: boolean; onStay: () => void; onLeave: () => void }>) {
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose: onStay })
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0f1a33]/50 sm:items-center sm:p-5"
      onClick={onStay}
      role="presentation"
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="faisca-sair-titulo"
        onClick={(event) => event.stopPropagation()}
        className="flex w-full flex-col items-center gap-4 rounded-t-[2rem] bg-white px-5 pt-7 pb-9 text-[#0f1a33] outline-none sm:max-w-xl sm:rounded-[2rem] sm:p-8"
        style={{ boxShadow: `0 10px 0 ${ILHA_LINHA}` }}
      >
        <ZappyStill expression="thinking" className="size-24" />
        <h2 id="faisca-sair-titulo" className="sz-display text-center text-3xl leading-tight">
          Quer parar agora?
          <br />O jogo fica guardado.
        </h2>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            className="fx-botao"
            style={{ background: ILHA, boxShadow: `0 6px 0 ${ILHA_ESCURA}` }}
            onClick={onStay}
          >
            Continuar jogando
          </button>
          <button
            type="button"
            className="fx-botao fx-botao--branco"
            style={{ color: '#0f1a33' }}
            disabled={busy}
            aria-busy={busy}
            onClick={onLeave}
          >
            {busy ? 'Guardando...' : 'Parar e guardar'}
          </button>
        </div>
      </div>
    </div>
  )
}

/** A gaveta do adulto: painel de lado no computador, folha que sobe no celular. */
export function FaiscaAdultDrawer({
  onClose,
  children,
  footer,
}: Readonly<{ onClose: () => void; children: ReactNode; footer?: ReactNode }>) {
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-[#0f1a33]/45 sm:items-stretch sm:justify-end"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="faisca-adulto-titulo"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[88dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-[1.75rem] bg-white px-5 pt-3 pb-8 text-[#0f1a33] outline-none sm:max-h-none sm:w-[28rem] sm:rounded-none sm:p-7"
        data-faisca-adulto
      >
        <span aria-hidden className="mx-auto h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <h2 id="faisca-adulto-titulo" className="sz-display text-2xl sm:text-3xl">
            Para o adulto
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid size-12 place-items-center rounded-2xl bg-[#e9eef6]"
          >
            <X className="size-5" strokeWidth={3} aria-hidden />
          </button>
        </div>
        {children}
        {footer}
      </div>
    </div>
  )
}
