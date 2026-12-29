import {
  AvisoNoPalco,
  Botao,
  BotaoDeDesenho,
  Desenho,
  Passos,
  usePecasDoKids,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Eye, Flag, Play, RotateCw, X } from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import { IconPlay, IconRefresh } from '#ui'
import type { ProRunState } from '../../state/proRun'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import { OuvirFrase } from '../OuvirFrase'

/** Quem roda: o dev-server local (WebContainer), o compilador remoto (BFF) ou o Python. */
export type ProStageFlavor = 'local' | 'remote' | 'python' | 'classic'
/** O que a criança vê: um JOGO, uma PÁGINA (o clássico sem jogo) ou um PROGRAMA (Python). */
export type ProStageSubject = 'game' | 'page' | 'program'

const STEP_KEYS: Record<ProStageFlavor, readonly string[]> = {
  local: ['pro.stage.step.engine', 'pro.stage.step.parts', 'pro.stage.step.openGame'],
  remote: ['pro.stage.step.build'],
  python: ['pro.stage.step.python', 'pro.stage.step.program', 'pro.stage.step.openProgram'],
  classic: ['pro.stage.step.openGame'],
}

/**
 * O cartão de estado do palco do Pro (redesenho de 11/2026), compartilhado pelas três prévias:
 * parado (o ▶ grande e "Aperte Rodar…"), preparando (os passos nomeados, com o texto técnico
 * de sempre em "Ver detalhes"), erro (título curto, a mensagem técnica dobrada, "Tentar de
 * novo") e sem suporte. Nas fases rodando/esperando/concluído a prévia mostra o jogo e este
 * cartão não renderiza nada. `children` é a cauda de log ou a saída do build, dentro dos
 * detalhes (nunca no parado: a saída da rodada anterior não é o estado de agora). ⚠️ O botão do ▶ se chama "Rodar o jogo/programa", não "Rodar": o "Rodar" exato é
 * o da Topbar, o que carrega o `data-live-target` e o que os e2e clicam.
 */
export function ProStageState({
  state,
  subject,
  flavor,
  onRun,
  onSeeProblem,
  idleHintKey = 'pro.stage.idle.hint',
  seeProblemKey = 'pro.stage.seeProblem',
  children,
}: {
  state: ProRunState
  subject: ProStageSubject
  flavor: ProStageFlavor
  onRun?: () => void
  onSeeProblem?: () => void
  /** O texto de baixo do parado: "no código" no Pro, "nos blocos" no clássico. */
  idleHintKey?: string
  /** O botão do problema: "Ver o que aconteceu" no Pro, "Mostrar o bloco" no clássico. */
  seeProblemKey?: string
  children?: ReactNode
}): JSX.Element | null {
  const t = useT()
  const kids = usePecasDoKids()
  const { faisca, explorador } = useStudioConfig()
  const primeiras = faisca || explorador
  if (kids && state.phase === 'idle')
    return (
      <AvisoNoPalco
        titulo={t(`pro.stage.idle.${subject}`)}
        ouvir={primeiras ? <OuvirFrase texto={t(`pro.stage.idle.${subject}`)} /> : null}
        // Do Construtor em diante, o play grande. Nas duas primeiras faixas, o Rodar delas.
        figura={
          primeiras ? undefined : (
            <BotaoDeDesenho
              rotulo={t(`pro.stage.idle.action.${subject}`)}
              icone={Play}
              className="sz-jogo__play"
              disabled={!state.canRun || !onRun}
              onClick={onRun}
            />
          )
        }
        acoes={
          primeiras ? (
            <Botao papel="terminar" icone={Flag} disabled={!state.canRun || !onRun} onClick={onRun}>
              {t(`pro.stage.idle.action.${subject}`)}
            </Botao>
          ) : null
        }
      >
        {t(idleHintKey)}
      </AvisoNoPalco>
    )
  if (state.phase === 'idle') {
    return (
      <div role="status" className="sz-pro-stage-state">
        <button
          type="button"
          className="sz-pro-play"
          aria-label={t(`pro.stage.idle.action.${subject}`)}
          disabled={!state.canRun || !onRun}
          onClick={onRun}
        >
          <IconPlay />
        </button>
        <p className="sz-pro-stage-state__title">{t(`pro.stage.idle.${subject}`)}</p>
        <p className="sz-pro-stage-state__hint">{t(idleHintKey)}</p>
      </div>
    )
  }
  if (state.phase === 'preparing') {
    const steps = STEP_KEYS[flavor]
    const current = state.step?.index ?? 1
    if (kids)
      return (
        <AvisoNoPalco
          titulo={t('pro.stage.preparing')}
          figura={
            <span className="sz-jogo__zappy" aria-hidden>
              <ZappyDaCasa jeito="thinking" />
            </span>
          }
          depois={
            <>
              <Passos nomes={steps.map((key) => t(key))} atual={current - 1} emPe />
              {state.detail || children ? (
                <details className="sz-problema__disse">
                  <summary>{t('pro.stage.details')}</summary>
                  {state.detail ? <p className="sz-pro-stage-state__tech">{state.detail}</p> : null}
                  {children}
                </details>
              ) : null}
            </>
          }
        >
          {t('pro.stage.preparingHint')}
        </AvisoNoPalco>
      )
    return (
      <div role="status" className="sz-pro-stage-state">
        <p className="sz-pro-stage-state__title">{t('pro.stage.preparing')}</p>
        <ol className="sz-pro-steps">
          {steps.map((key, i) => {
            const index = i + 1
            const done = index < current
            const now = index === current
            const tone = done ? ' sz-pro-step--done' : now ? ' sz-pro-step--current' : ''
            return (
              <li
                key={key}
                className={`sz-pro-step${tone}`}
                aria-current={now ? 'step' : undefined}
              >
                <span className="sz-pro-step__dot" aria-hidden="true">
                  {done ? '✓' : index}
                </span>
                <span>{t(key)}</span>
                {done || now ? (
                  <span className="sr-only">
                    {` (${t(done ? 'pro.stage.stepDone' : 'pro.stage.stepCurrent')})`}
                  </span>
                ) : null}
              </li>
            )
          })}
        </ol>
        <p className="sz-pro-stage-state__hint">{t('pro.stage.preparingHint')}</p>
        {state.detail || children ? (
          <details className="sz-pro-stage-state__details">
            <summary>{t('pro.stage.details')}</summary>
            {state.detail ? <p className="sz-pro-stage-state__tech">{state.detail}</p> : null}
            {children}
          </details>
        ) : null}
      </div>
    )
  }
  if (state.phase === 'error') {
    // O jogo que ABRIU e parou no meio (clássico): "Opa, o jogo parou", a dica do erro em
    // português e "Rodar de novo". Sem `errorKind`, o cartão de sempre ("não conseguiu abrir").
    const runtime = state.errorKind === 'runtime'
    const titulo = t(runtime ? `stage.error.stopped.${subject}` : `pro.stage.error.${subject}`)
    const dica = runtime
      ? (state.errorHint ?? t('stage.error.stopped.hint'))
      : t('pro.stage.error.hint')
    // No clássico o texto técnico ("O que o computador disse") começa fechado: a frase de cima já
    // diz o que fazer.
    const tecnico =
      state.error || children ? (
        <details
          className={kids ? 'sz-problema__disse' : 'sz-pro-stage-state__details'}
          open={!runtime}
        >
          <summary>{t(runtime ? 'stage.error.technical' : 'pro.stage.details')}</summary>
          {state.error ? <pre className="sz-pro-stage-state__tech">{state.error}</pre> : null}
          {children}
        </details>
      ) : null
    if (kids)
      return (
        <AvisoNoPalco
          urgente
          titulo={titulo}
          figura={
            primeiras ? null : (
              <span className="kz-no-palco__sinal">
                <Desenho icone={X} />
              </span>
            )
          }
          // A dica do erro pode citar um nome que a criança escreveu: a voz lê só a frase fixa.
          ouvir={
            primeiras ? (
              <OuvirFrase texto={state.errorHint ? titulo : `${titulo}. ${dica}`} />
            ) : null
          }
          acoes={
            <>
              {onRun ? (
                <Botao papel="denovo" icone={RotateCw} disabled={!state.canRun} onClick={onRun}>
                  {t(runtime ? 'run.runAgain' : 'pro.stage.retry')}
                </Botao>
              ) : null}
              {onSeeProblem ? (
                <Botao papel="outro" icone={Eye} onClick={onSeeProblem}>
                  {t(seeProblemKey)}
                </Botao>
              ) : null}
            </>
          }
          depois={tecnico}
        >
          {dica}
        </AvisoNoPalco>
      )
    return (
      <div role="alert" className="sz-pro-stage-state">
        <p className="sz-pro-stage-state__title">{titulo}</p>
        <p className="sz-pro-stage-state__hint">{dica}</p>
        <div className="sz-pro-stage-state__actions">
          {onRun ? (
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--primary"
              disabled={!state.canRun}
              onClick={onRun}
            >
              {runtime ? <IconRefresh /> : null}
              {t(runtime ? 'run.runAgain' : 'pro.stage.retry')}
            </button>
          ) : null}
          {onSeeProblem ? (
            <button type="button" className="sz-pro-btn" onClick={onSeeProblem}>
              {t(seeProblemKey)}
            </button>
          ) : null}
        </div>
        {tecnico}
      </div>
    )
  }
  if (kids && state.phase === 'unsupported')
    return (
      <AvisoNoPalco titulo={t('pro.stage.unsupported.title')}>
        {t('pro.stage.unsupported.hint')}
      </AvisoNoPalco>
    )
  if (state.phase === 'unsupported') {
    return (
      <div role="status" className="sz-pro-stage-state">
        <p className="sz-pro-stage-state__title">{t('pro.stage.unsupported.title')}</p>
        <p className="sz-pro-stage-state__hint">{t('pro.stage.unsupported.hint')}</p>
      </div>
    )
  }
  return null
}
