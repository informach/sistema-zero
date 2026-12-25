'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  cenaDecisao,
  type FaiscaGameConfigOf,
  type FaiscaGamePlayOf,
} from '@sistemazero/core/activity-games'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { ArrowLeft, ArrowRight, Play, Star, Users, X } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { falaDaRodada } from './faisca-fala'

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
  stop: Readonly<{
    number: number | null
    eyebrow: string | null
    planejamento?: boolean
    avancado?: boolean
  }>
  /** O nome do voltar ("Voltar ao mapa da trilha"). */
  exitLabel: string
  onExit: () => void
  /** O conteúdo da gaveta "Para o adulto", com o andamento das rodadas. */
  adult: (progress: Readonly<{ done: number; total: number }>) => ReactNode
  /**
   * A tela de fim, com a tentativa concluída. `playAgain` recomeça do zero e volta direto à
   * rodada 1 (uma tentativa nova, sem passar pela abertura).
   */
  finish: (
    view: ActivityPlayerView,
    actions: Readonly<{ playAgain: () => void; busy: boolean; error: string | null }>,
  ) => ReactNode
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

/** O Ouvir amarelo da barra (só o ícone no celular, como no canvas). */
export const FAISCA_OUVIR_BARRA =
  'min-h-14 shrink-0 gap-2 !rounded-[1.1rem] !border-0 !bg-[#ffc02e] px-5 font-black !text-[#0f1a33] text-xl shadow-[0_6px_0_#b98100] hover:!bg-[#ffcb52] max-sm:w-14 max-sm:px-0 sm:min-h-[4.25rem] sm:[@media(max-height:800px)]:min-h-14 sm:!rounded-[1.4rem] [&>svg]:size-6 max-sm:[&>span]:sr-only'

/**
 * A barra de jogo, numa linha só (canvas "A tela é o jogo"). Na abertura: voltar, a parada,
 * "Para o adulto" e o Ouvir; no celular o adulto desce para baixo do "Vamos!" (quem hospeda põe).
 * Na rodada: sair, a parada (só no computador), as estrelas, o adulto (só no computador) e o Ouvir.
 */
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
  alvosGrandes = false,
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
  /**
   * Explorador: no celular, as estrelas das rodadas viram alvos de 56 px (a meta dos canvas do
   * Explorador). Na rodada a parada some no celular, então a barra cabe até em 360 px.
   */
  alvosGrandes?: boolean
}>) {
  const inGame = Boolean(rounds)
  const plano = stop.planejamento
  return (
    <div className="flex items-center gap-2 sm:gap-3.5" data-faisca-bar>
      <button
        type="button"
        onClick={onExit}
        aria-label={exitLabel}
        className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white text-[#0f1a33] sm:size-[4.25rem] sm:[@media(max-height:800px)]:size-14 sm:rounded-[1.4rem]"
        style={{ boxShadow: `0 5px 0 ${ILHA_LINHA}` }}
      >
        <ArrowLeft className="size-7 sm:size-8" strokeWidth={3} aria-hidden />
      </button>
      <div
        className={cn(
          'min-h-14 min-w-0 items-center gap-2 rounded-[1.1rem] py-1.5 pr-3 pl-1.5 text-white sm:min-h-[4.25rem] sm:[@media(max-height:800px)]:min-h-14 sm:min-w-44 sm:flex-initial sm:gap-3 sm:rounded-[1.5rem] sm:pr-5 sm:pl-2',
          inGame ? 'hidden sm:flex' : 'flex flex-1',
          plano && !inGame && 'max-[340px]:gap-1 max-[340px]:pr-1.5',
        )}
        style={{ background: ILHA, boxShadow: `0 5px 0 ${ILHA_ESCURA}` }}
      >
        {stop.number !== null ? (
          <span
            className={cn(
              'sz-display grid size-11 shrink-0 place-items-center rounded-[0.9rem] bg-white text-2xl sm:size-[3.25rem] sm:rounded-[1.05rem] sm:text-[1.8rem]',
              plano && !inGame && 'max-[340px]:size-8 max-[340px]:rounded-xl max-[340px]:text-xl',
            )}
            style={{ color: ILHA }}
          >
            {stop.number}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-col">
          {stop.eyebrow && !inGame && !plano ? (
            <span className="hidden truncate font-black text-[0.8rem] uppercase tracking-[0.06em] opacity-90 sm:block">
              {stop.eyebrow}
            </span>
          ) : null}
          <span className="sz-display break-words text-lg leading-[1.05] sm:text-[1.65rem] sm:max-lg:text-[1.3rem] sm:max-lg:[overflow-wrap:normal]">
            {stop.avancado ? title.replace(/ · Moedinhas e planos$/, '') : title}
          </span>
          {plano && (
            <span className="hidden text-sm font-extrabold sm:block">
              {/* Fora da trilha (o desafio final) não há biblioteca. */}
              {stop.number === null
                ? 'Faísca'
                : libraryLearnerName(
                    `educacao-financeira-faisca-${stop.avancado ? 'avancado' : 'intermediario'}`,
                  )?.title}
            </span>
          )}
        </span>
      </div>
      {plano && !rounds ? (
        <div className="fp-rounds" aria-hidden>
          <b>1</b>
          <span />
          <b>2</b>
          <span />
          <b>3</b>
        </div>
      ) : rounds ? (
        <nav aria-label="Rodadas" className="flex min-w-max flex-1 justify-center">
          <ol className="m-0 flex list-none items-center p-0">
            {rounds.map((round, index) => (
              <li key={round.id} className="flex items-center">
                {index ? (
                  <span
                    aria-hidden
                    className={cn(
                      'h-1.5 w-3 rounded-full min-[400px]:w-4 sm:h-2 sm:w-8 sm:max-lg:w-4',
                      alvosGrandes && 'max-sm:w-2 min-[400px]:max-sm:w-3',
                    )}
                    style={{ background: round.done || round.current ? ILHA : ILHA_LINHA }}
                  />
                ) : null}
                <button
                  type="button"
                  aria-current={round.current ? 'step' : undefined}
                  aria-label={`Rodada ${index + 1}${round.done ? ', feita' : round.current ? ', agora' : ''}`}
                  disabled={disabled}
                  onClick={() => onSelect?.(round.id)}
                  className={cn(
                    'grid size-12 place-items-center rounded-full bg-white disabled:cursor-default sm:size-[3.75rem] sm:max-lg:size-12 sm:[@media(max-height:800px)]:size-12 aria-[current=step]:ring-4 aria-[current=step]:ring-[#ffc02e] sm:aria-[current=step]:ring-[5px]',
                    alvosGrandes && 'max-sm:size-14',
                  )}
                  style={
                    plano && round.current
                      ? undefined
                      : { boxShadow: `0 5px 0 ${round.current ? '#b98100' : ILHA_LINHA}` }
                  }
                >
                  {plano && !round.done ? (
                    index + 1
                  ) : (
                    <Star
                      aria-hidden
                      className={cn(
                        'size-8 sm:size-10',
                        round.done ? 'fill-[#ffc02e] text-[#b98100]' : 'text-slate-300',
                      )}
                      strokeWidth={1.6}
                    />
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      ) : (
        <span className="hidden flex-1 sm:block" />
      )}
      <button
        type="button"
        onClick={onAdult}
        aria-label="Para o adulto"
        className={cn(
          'hidden shrink-0 items-center justify-center gap-2 rounded-[1.1rem] bg-white font-extrabold text-[#33405c] sm:flex',
          inGame ? 'size-14' : 'min-h-14 px-4 text-base',
        )}
        style={plano ? undefined : { boxShadow: `0 0 0 2px ${ILHA_LINHA}` }}
      >
        <Users className="size-6" aria-hidden />
        {inGame && !plano ? null : <span>Para o adulto</span>}
      </button>
      <ZappyOuvirButton
        textos={listen}
        // Na abertura o único amarelo é o "Vamos!".
        className={cn(
          FAISCA_OUVIR_BARRA,
          !inGame && '!bg-white hover:!bg-white shadow-[0_6px_0_var(--fg-ilha-linha,#cfe0ff)]',
          // Seis rodadas (o desafio final) no tablet: o Ouvir fica só com o ícone, como no celular.
          (rounds?.length ?? 0) > 3 && 'max-lg:w-14 max-lg:px-0 max-lg:[&>span]:sr-only',
        )}
      />
    </div>
  )
}

/** A festa da rodada: a estrela que voa, o Zappy com a fala da rodada e o próximo passo. */
export function FaiscaRoundWin({
  decision,
  round,
  last,
  busy,
  message,
  onNext,
  onFinish,
  onClose,
}: Readonly<{
  decision?: { config: FaiscaGameConfigOf<'decisoes'>; play: FaiscaGamePlayOf<'decisoes'> }
  round: number
  last: boolean
  busy: boolean
  /** O que o Zappy disse no acerto ("Isso! Três e mais dois: cinco sapos."). */
  message?: string | null
  onNext: () => void
  onFinish: () => void
  onClose: () => void
}>) {
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose })
  const fala =
    falaDaRodada(message?.trim() ?? '') ||
    (last ? 'Você ganhou a última estrela!' : 'Você ganhou uma estrela!')
  if (decision && decision.play.answer !== null) {
    const { question, options } = cenaDecisao(decision.config)
    const { prediction } = decision.play
    return (
      <div className="dec-win" role="presentation">
        <div
          ref={ref}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`Rodada ${decision.config.round} feita`}
        >
          <div className="dec-victory">
            <ZappyStill expression="celebrating" className="size-24" />
            <div>
              <Star aria-hidden className="fg-voa mx-auto size-14 fill-[#ffc02e] text-[#b98100]" />
              Rodada {decision.config.round} completa!
            </div>
          </div>
          <div className="fp-bubble">
            <p>{fala}</p>
            <ZappyOuvirButton textos={[fala]} compacto rotulo="Ouvir o Zappy" />
          </div>
          <div className="dec-receipt">
            <small>{question}</small>
            <strong>{options[decision.play.answer]}</strong>
            {prediction !== null && (
              <div>
                <small>Sua ideia</small>
                <b>{options[prediction]}</b>
                <ArrowRight aria-label="Depois de testar" />
                <b>{options[decision.play.answer]}</b>
              </div>
            )}
          </div>
          <div className="dec-reflect">
            <ZappyOuvirButton
              textos={['Como você descobriu? Pode mostrar com o dedo.']}
              compacto
              rotulo="Ouvir convite"
            />
            Como você descobriu? Pode mostrar com o dedo.
          </div>
          <div className="dec-buttons">
            <button type="button" disabled={busy} onClick={onClose}>
              Ver minha jogada
            </button>
            <button type="button" disabled={busy} onClick={last ? onFinish : onNext}>
              {last ? (busy ? 'Guardando...' : 'Ver as estrelas') : 'Próxima rodada'}
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      style={{ background: `color-mix(in srgb, ${ILHA} 92%, transparent)` }}
      role="presentation"
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Rodada ${round} feita`}
        className="flex w-full max-w-3xl flex-col items-center gap-5 text-center text-white outline-none sm:gap-6"
      >
        <Star
          aria-hidden
          className="fg-voa size-36 fill-[#ffc02e] text-[#b98100] sm:size-44"
          strokeWidth={1}
        />
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5 sm:text-left">
          <ZappyStill
            expression="celebrating"
            className="fg-hop size-24 shrink-0 sm:size-[7.5rem]"
          />
          <p className="sz-display text-3xl leading-[1.1] sm:text-[2.6rem]" aria-live="polite">
            {fala}
          </p>
        </div>
        <ZappyOuvirButton textos={[fala]} rotulo="Ouvir o Zappy" className={FAISCA_OUVIR_BARRA} />
        {last ? (
          <button
            type="button"
            className="fx-botao fx-botao--g w-full sm:w-auto sm:px-10"
            style={{ background: '#ffc02e', color: '#0f1a33', boxShadow: '0 9px 0 #b98100' }}
            disabled={busy}
            aria-busy={busy}
            onClick={onFinish}
          >
            <Star className="size-9 fill-current" aria-hidden />
            <span>{busy ? 'Guardando...' : 'Ver as estrelas'}</span>
          </button>
        ) : (
          <button
            type="button"
            className="fx-botao fx-botao--g w-full sm:w-auto sm:px-10"
            style={{ background: '#ffc02e', color: '#0f1a33', boxShadow: '0 9px 0 #b98100' }}
            disabled={busy}
            onClick={onNext}
          >
            <Play className="size-9 fill-current" aria-hidden />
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
