'use client'

import { StudioProjectPlayer } from '@sistemazero/studio/player'
import { sanitizeProjectForHost } from '@sistemazero/studio/project-validation'
import { Button } from '@sistemazero/ui/button'
import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react'
import type { ActivityPlayStageProps, ActivityWorkspaceProps } from './activity-player'
import { ActivityRequestError, type LoadedProject, type SavedProject } from './activity-player-api'

type StudioModule = typeof import('@sistemazero/studio')
type Project = Parameters<StudioModule['StudioLesson']>[0]['initialProject']

/** De onde vem e para onde vai o projeto da etapa (a tentativa da criança ou a demonstração). */
export type ActivityProjectSource = Readonly<{
  /** Muda quando o projeto é outro (dono ou etapa): abre de novo. */
  key: string
  load: () => Promise<LoadedProject>
  save: (expectedRevision: number, project: unknown, operationId: string) => Promise<SavedProject>
}>

/**
 * Construir com o Estúdio real. O projeto abre da revisão salva mais recente ou do ponto de
 * partida publicado; cada salvamento vai ao BFF com a revisão esperada (duas abas: a segunda
 * recebe conflito e a tela pede para recarregar, sem sobrescrever). Mesmo conteúdo não salva de
 * novo. Renderizar só no navegador (Blockly e Monaco). Comum à tentativa da criança (P1-11) e ao
 * "Experimentar como adulto" do responsável (Família).
 */
export function ActivityStudioEditor({
  source,
  readOnly,
  readOnlyText = 'Só para ver: esta tentativa já foi encerrada.',
  idleText = 'Seu projeto é salvo enquanto você trabalha.',
  onRevision,
  onConflict,
}: Readonly<{
  source: ActivityProjectSource
  readOnly: boolean
  readOnlyText?: string
  idleText?: string
  onRevision: (saved: SavedProject) => void
  onConflict: () => void
}>) {
  const [Studio, setStudio] = useState<StudioModule['StudioLesson'] | null>(null)
  const [initial, setInitial] = useState<Project | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const revision = useRef(0)
  const lastText = useRef('')
  // Repetir o MESMO salvamento (queda de rede) usa a mesma operação: nada de conflito falso.
  const pending = useRef<{ revision: number; text: string; operationId: string } | null>(null)
  const latest = useRef({ source, onRevision, onConflict })
  latest.current = { source, onRevision, onConflict }
  const key = source.key

  useEffect(() => {
    let alive = true
    // `attempt` é o contador do "Tentar novamente": cada clique abre o projeto de novo.
    setFailure(attempt >= 0 && key ? null : 'Tentativa inválida.')
    Promise.all([import('@sistemazero/studio'), latest.current.source.load()])
      .then(([mod, loaded]) => {
        if (!alive) return
        revision.current = loaded.revision
        lastText.current = loaded.text
        pending.current = null
        setStudio(() => mod.StudioLesson)
        setInitial(loaded.project as Project)
        latest.current.onRevision({ revision: loaded.revision, sha256: '', text: loaded.text })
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
  }, [key, attempt])

  const persistence = useMemo(
    () => ({
      async load() {
        return null
      },
      async save(project: Project) {
        if (readOnly || !key) return
        const text = JSON.stringify(project)
        if (text === lastText.current) return
        setSaving('saving')
        const same = pending.current?.revision === revision.current && pending.current.text === text
        const operation =
          same && pending.current ? pending.current.operationId : crypto.randomUUID()
        pending.current = { revision: revision.current, text, operationId: operation }
        try {
          const saved = await latest.current.source.save(revision.current, project, operation)
          pending.current = null
          revision.current = saved.revision
          lastText.current = saved.text
          setSaving('saved')
          latest.current.onRevision(saved)
        } catch (error) {
          setSaving('failed')
          if (error instanceof ActivityRequestError && error.code === 'ATTEMPT_PROJECT_CONFLICT')
            latest.current.onConflict()
          throw error
        }
      },
    }),
    [key, readOnly],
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
                ? readOnlyText
                : idleText}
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

/** O Estúdio da tentativa da criança (P1-11), pelo cliente do player. */
export function ActivityStudioWorkspace({
  attemptId,
  stepId,
  api,
  readOnly,
  onRevision,
  onConflict,
}: ActivityWorkspaceProps) {
  const source = useMemo<ActivityProjectSource>(
    () => ({
      key: `${attemptId}:${stepId}`,
      load: () => api.loadProject(attemptId, stepId),
      save: (expectedRevision, project, operationId) =>
        api.saveProject(attemptId, stepId, expectedRevision, project, operationId),
    }),
    [api, attemptId, stepId],
  )
  return (
    <ActivityStudioEditor
      source={source}
      readOnly={readOnly}
      onRevision={onRevision}
      onConflict={onConflict}
    />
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
