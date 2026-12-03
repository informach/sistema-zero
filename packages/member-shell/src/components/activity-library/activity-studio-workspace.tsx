'use client'

import { StudioProjectPlayer } from '@sistemazero/studio/player'
import { sanitizeProjectForHost } from '@sistemazero/studio/project-validation'
import { Button } from '@sistemazero/ui/button'
import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react'
import type { ActivityPlayStageProps, ActivityWorkspaceProps } from './activity-player'
import { ActivityRequestError } from './activity-player-api'

type StudioModule = typeof import('@sistemazero/studio')
type Project = Parameters<StudioModule['StudioLesson']>[0]['initialProject']

/**
 * Construir com o Estúdio real (P1-11). O projeto abre da revisão salva mais recente ou do ponto
 * de partida publicado; cada salvamento vai ao BFF com a revisão esperada (duas abas: a segunda
 * recebe conflito e a tela pede para recarregar, sem sobrescrever). Mesmo conteúdo não salva de
 * novo. Renderizar só no navegador (Blockly e Monaco).
 */
export function ActivityStudioWorkspace({
  attemptId,
  stepId,
  api,
  readOnly,
  onRevision,
  onConflict,
}: ActivityWorkspaceProps) {
  const [Studio, setStudio] = useState<StudioModule['StudioLesson'] | null>(null)
  const [initial, setInitial] = useState<Project | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const revision = useRef(0)
  const lastText = useRef('')
  // Repetir o MESMO salvamento (queda de rede) usa a mesma operação: nada de conflito falso.
  const pending = useRef<{ revision: number; text: string; operationId: string } | null>(null)
  const callbacks = useRef({ onRevision, onConflict })
  callbacks.current = { onRevision, onConflict }

  useEffect(() => {
    let alive = true
    // `attempt` é o contador do "Tentar novamente": cada clique abre o projeto de novo.
    setFailure(attempt >= 0 ? null : 'Tentativa inválida.')
    Promise.all([import('@sistemazero/studio'), api.loadProject(attemptId, stepId)])
      .then(([mod, loaded]) => {
        if (!alive) return
        revision.current = loaded.revision
        lastText.current = loaded.text
        setStudio(() => mod.StudioLesson)
        setInitial(loaded.project as Project)
        callbacks.current.onRevision({ revision: loaded.revision, sha256: '', text: loaded.text })
      })
      .catch((error) => {
        if (!alive) return
        setFailure(
          error instanceof ActivityRequestError
            ? error.message
            : 'Não deu para abrir o projeto agora. Tente de novo.',
        )
      })
    return () => {
      alive = false
    }
  }, [api, attemptId, stepId, attempt])

  const persistence = useMemo(
    () => ({
      async load() {
        return null
      },
      async save(project: Project) {
        if (readOnly) return
        const text = JSON.stringify(project)
        if (text === lastText.current) return
        setSaving('saving')
        const same = pending.current?.revision === revision.current && pending.current.text === text
        const operation =
          same && pending.current ? pending.current.operationId : crypto.randomUUID()
        pending.current = { revision: revision.current, text, operationId: operation }
        try {
          const saved = await api.saveProject(
            attemptId,
            stepId,
            revision.current,
            project,
            operation,
          )
          pending.current = null
          revision.current = saved.revision
          lastText.current = saved.text
          setSaving('saved')
          callbacks.current.onRevision(saved)
        } catch (error) {
          setSaving('failed')
          if (error instanceof ActivityRequestError && error.code === 'ATTEMPT_PROJECT_CONFLICT')
            callbacks.current.onConflict()
          throw error
        }
      },
    }),
    [api, attemptId, stepId, readOnly],
  )

  if (failure)
    return (
      <div className="flex flex-col items-start gap-2">
        <p role="alert" className="text-sm">
          {failure}
        </p>
        <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>
          Tentar novamente
        </Button>
      </div>
    )
  if (!Studio || !initial)
    return (
      <p role="status" aria-busy="true" className="text-sm">
        Abrindo o projeto...
      </p>
    )
  return (
    <div className="flex flex-col gap-2">
      <p role="status" aria-live="polite" className="text-sm">
        {saving === 'saving'
          ? 'Salvando...'
          : saving === 'saved'
            ? 'Salvo.'
            : saving === 'failed'
              ? 'Não deu para salvar agora. Seu trabalho continua na tela; tente de novo.'
              : readOnly
                ? 'Só para ver: esta tentativa já foi encerrada.'
                : 'Seu projeto é salvo enquanto você trabalha.'}
      </p>
      <div className="h-[36rem] min-h-[min(24rem,50dvh)] overflow-hidden rounded-2xl border border-border">
        <Studio
          initialProject={initial}
          features={{ extensions: false, professional: false, terminal: false }}
          persistence={persistence}
          blockUnloadWhenDirty={false}
        />
      </div>
    </div>
  )
}

/** Jogar a revisão salva, no player isolado do Estúdio (sem editar). */
export const ActivityStudioPlayStage: ComponentType<ActivityPlayStageProps> = ({
  project,
  title,
}) => {
  const [failed, setFailed] = useState(false)
  const safe = useMemo(() => sanitizeProjectForHost(project as never), [project])
  return (
    <div className="flex flex-col gap-2">
      {safe ? (
        <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-card">
          <StudioProjectPlayer project={safe} title={title} onError={() => setFailed(true)} />
        </div>
      ) : null}
      {failed || !safe ? (
        <p role="alert" className="text-sm">
          Não foi possível carregar o jogo. Recarregue a página para tentar de novo.
        </p>
      ) : null}
    </div>
  )
}
