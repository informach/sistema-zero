import type { ActivityAttemptState, ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { useCallback, useRef, useState } from 'react'
import { type ActivityPlayerApi, ActivityRequestError } from '../activity-player-api'

const ABERTA: readonly ActivityAttemptState[] = [
  'created',
  'in_progress',
  'paused',
  'ready_for_review',
]
export const estaAberta = (state: ActivityAttemptState) => ABERTA.includes(state)

/** A tentativa na tela: o que o servidor disse por último, a etapa aberta e o que está por guardar. */
export function usePartida(initial: ActivityPlayerView, api: ActivityPlayerApi) {
  const [view, setView] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)
  const [interactionDirty, setInteractionDirty] = useState(false)
  const [versionConflict, setVersionConflict] = useState(false)
  /** Muda quando a etapa aberta precisa ser lida de novo do servidor. */
  const [reloadKey, setReloadKey] = useState(0)
  const [current, setCurrent] = useState(
    () => view.steps.find((step) => !step.done)?.stepId ?? view.steps[0]?.stepId ?? '',
  )
  /** Guarda a resposta pela metade antes de sair. `undefined`: não foi possível. */
  const saveOnExit = useRef<() => Promise<ActivityPlayerView | undefined>>(null)

  const run = useCallback(async (work: () => Promise<ActivityPlayerView>, success?: string) => {
    setBusy(true)
    setMessage(null)
    try {
      const next = await work()
      setView(next)
      setVersionConflict(false)
      if (success) setMessage({ tone: 'info', text: success })
      return next
    } catch (error) {
      if (error instanceof ActivityRequestError && error.status === 409) setVersionConflict(true)
      setMessage({
        tone: 'error',
        text:
          error instanceof ActivityRequestError
            ? error.message
            : 'Não deu para falar com a atividade agora. Tente de novo.',
      })
      return null
    } finally {
      setBusy(false)
    }
  }, [])

  /** O andamento mudou em outra tela: relê a partida e a resposta guardada. */
  const seguirDeLa = async () => {
    const next = await run(() => api.get(view.attempt.id))
    if (!next) return false
    setReloadKey((value) => value + 1)
    setInteractionDirty(false)
    return true
  }

  return {
    api,
    view,
    setView,
    busy,
    setBusy,
    message,
    setMessage,
    interactionDirty,
    setInteractionDirty,
    versionConflict,
    reloadKey,
    current,
    setCurrent,
    saveOnExit,
    run,
    seguirDeLa,
    attempt: view.attempt,
    open: estaAberta(view.attempt.state),
    step: view.content.steps.find((item) => item.id === current),
    progress: view.steps.find((item) => item.stepId === current),
    /** As etapas na ordem do conteúdo, com o que já ficou pronto. */
    rounds: view.content.steps.map((item) => ({
      item,
      done:
        view.steps.find((entry) => entry.stepId === item.id)?.done === true &&
        !(interactionDirty && item.id === current),
    })),
    /** Na prova, as respostas só têm devolutiva depois da entrega. */
    feedbackMode:
      view.content.interactionPolicy?.mode === 'assessment' && view.attempt.state !== 'completed'
        ? ('after_finish' as const)
        : ('immediate' as const),
  }
}
export type Partida = ReturnType<typeof usePartida>
