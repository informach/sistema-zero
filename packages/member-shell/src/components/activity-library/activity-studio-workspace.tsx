'use client'

import type { ActivityVariantStudio } from '@sistemazero/core/activity-library'
import { StudioProjectPlayer } from '@sistemazero/studio/player'
import { sanitizeProjectForHost } from '@sistemazero/studio/project-validation'
import { Button } from '@sistemazero/ui/button'
import { AvisoNoPalco, Botao, type EstadoDoGuardado } from '@sistemazero/ui/kids'
import { type ComponentType, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createTrainingRoundTracker, readTrainingRound } from '../../lib/training-round'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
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
type ActivityStudioEditorProps = Readonly<{
  source: ActivityProjectSource
  readOnly: boolean
  /** O Estúdio da variante: degrau, blocos e extensões permitidos, montador por cartões. */
  studio?: ActivityVariantStudio
  readOnlyText?: string
  idleText?: string
  onRevision: (saved: SavedProject) => void
  onConflict: () => void
  /**
   * A tela da atividade no Kids: a barra dela diz se está guardado, e o Estúdio enche o palco. Sem
   * ele, o andamento sai numa linha em cima do editor.
   */
  onEstado?: (estado: EstadoDoGuardado) => void
}>

export function ActivityStudioEditor(props: ActivityStudioEditorProps) {
  const [retry, setRetry] = useState(0)
  const owner = useRef({ key: props.source.key, writable: !props.readOnly })
  if (owner.current.key !== props.source.key || (!props.readOnly && !owner.current.writable))
    owner.current = { key: props.source.key, writable: !props.readOnly }
  else if (props.readOnly) owner.current.writable = false
  return (
    <CurrentActivityStudioEditor
      key={`${props.source.key}:${props.readOnly ? 'readonly' : 'edit'}:${retry}`}
      {...props}
      owner={owner.current}
      onRetry={() => setRetry((value) => value + 1)}
    />
  )
}

function CurrentActivityStudioEditor({
  source,
  readOnly,
  studio,
  readOnlyText = 'Só para ver: esta tentativa já foi encerrada.',
  idleText = 'Seu projeto é salvo enquanto você trabalha.',
  onRevision,
  onConflict,
  onEstado,
  onRetry,
  owner,
}: ActivityStudioEditorProps & { onRetry(): void; owner: { key: string; writable: boolean } }) {
  const [Studio, setStudio] = useState<StudioModule['StudioLesson'] | null>(null)
  const [initial, setInitial] = useState<Project | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const revision = useRef(0)
  const lastText = useRef('')
  // Repetir o MESMO salvamento (queda de rede) usa a mesma operação: nada de conflito falso.
  const pending = useRef<{ revision: number; text: string; operationId: string } | null>(null)
  const callbacks = useRef({ onRevision, onConflict, onEstado })
  callbacks.current = { onRevision, onConflict, onEstado }
  // A discarded editor cannot retarget its autosave or deliver an ACK to its successor.
  const active = useRef(false)
  const ownedSource = useRef(source).current
  const key = ownedSource.key
  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    if (!key) {
      setFailure('Tentativa inválida.')
      return
    }
    Promise.all([import('@sistemazero/studio'), ownedSource.load()])
      .then(([mod, loaded]) => {
        if (!alive || !active.current) return
        revision.current = loaded.revision
        lastText.current = loaded.text
        pending.current = null
        setStudio(() => mod.StudioLesson)
        setInitial(loaded.project as Project)
        callbacks.current.onRevision({ revision: loaded.revision, sha256: '', text: loaded.text })
      })
      .catch((error) => {
        if (!alive || !active.current) return
        setFailure(
          error instanceof ActivityRequestError
            ? error.message
            : 'Não deu para abrir o projeto agora. Tente de novo.',
        )
      })
    return () => {
      alive = false
    }
  }, [key, ownedSource])

  const persistence = useMemo(
    () => ({
      async load() {
        return null
      },
      async save(project: Project) {
        // Studio detach flushes its last edit after unmount. Keep that write on this
        // captured source; only its owner transport can close document authorization.
        // A read-only transition of this target still fences already-issued adapters.
        if (!owner.writable || readOnly || !key) return
        const text = JSON.stringify(project)
        if (text === lastText.current) return
        setSaving('saving')
        if (active.current) callbacks.current.onEstado?.('guardando')
        const same = pending.current?.revision === revision.current && pending.current.text === text
        const operation =
          same && pending.current ? pending.current.operationId : crypto.randomUUID()
        pending.current = { revision: revision.current, text, operationId: operation }
        try {
          const saved = await ownedSource.save(revision.current, project, operation)
          pending.current = null
          revision.current = saved.revision
          lastText.current = saved.text
          // The owning target may still have a live parent while this editor flushes on exit.
          // Its callback stays on this keyed instance; it can never notify the next target.
          callbacks.current.onRevision(saved)
          if (active.current) {
            setSaving('saved')
            callbacks.current.onEstado?.('guardado')
          }
        } catch (error) {
          if (!active.current) throw error
          setSaving('failed')
          callbacks.current.onEstado?.('falhou')
          if (error instanceof ActivityRequestError && error.code === 'ATTEMPT_PROJECT_CONFLICT')
            callbacks.current.onConflict()
          throw error
        }
      },
    }),
    [key, readOnly, ownedSource, owner],
  )

  if (failure && onEstado)
    return (
      <AvisoNoPalco
        urgente
        titulo={failure}
        acoes={
          <Botao papel="denovo" onClick={onRetry}>
            Tentar de novo
          </Botao>
        }
      />
    )
  if (failure)
    return (
      <div className="flex flex-col items-start gap-2">
        <p role="alert" className="text-sm">
          {failure}
        </p>
        <Button variant="outline" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    )
  if (!Studio || !initial) return <EsperaDaFaixa ferramenta="estudio" lugar="parte" />
  const estudio = (
    <Studio
      initialProject={initial}
      editingAccess={readOnly ? 'observer' : 'author'}
      autoRun={!readOnly}
      {...studioCuration(studio, readOnly)}
      persistence={persistence}
      blockUnloadWhenDirty={false}
    />
  )
  if (onEstado) return <div className="absolute inset-0">{estudio}</div>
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
        {estudio}
      </div>
    </div>
  )
}

/**
 * O que a variante fixa no Estúdio (Jogo de Treino). Sem configuração, o Estúdio de sempre: paleta
 * inteira e só as extensões que o projeto já traz. Com `allowExtensions`, o painel de extensões
 * abre só com elas (o Estúdio recusa abrir projeto com extensão fora da lista).
 */
export function studioCuration(studio: ActivityVariantStudio | undefined, readOnly = false) {
  return {
    features: {
      preview: !readOnly,
      extensions: Boolean(studio?.allowExtensions?.length),
      professional: false,
      terminal: false,
    },
    ...(studio?.level ? { level: studio.level } : {}),
    ...(studio?.allowBlocks ? { allowBlocks: studio.allowBlocks } : {}),
    ...(studio?.allowExtensions ? { allowExtensions: studio.allowExtensions } : {}),
    assembler: studio?.assembler === true,
  } as const
}

/** O Estúdio da tentativa da criança (P1-11), pelo cliente do player. */
export function ActivityStudioWorkspace({
  attemptId,
  stepId,
  api,
  readOnly,
  studio,
  onRevision,
  onConflict,
  onEstado,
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
      studio={studio}
      onRevision={onRevision}
      onConflict={onConflict}
      onEstado={onEstado}
    />
  )
}

/**
 * Jogar a revisão salva, no player isolado do Estúdio (sem editar). Com `onRoundPlayed`, ouve o
 * aviso `sz:round-played` do Jogo de Treino: só da janela deste player (a origem da prévia pode
 * ser opaca, então a origem sozinha não identifica a janela), validado e sem repetir rodadas.
 */
export const ActivityStudioPlayStage: ComponentType<ActivityPlayStageProps> = ({
  project,
  title,
  onRoundPlayed,
}) => {
  const [failed, setFailed] = useState(false)
  const safe = useMemo(() => sanitizeProjectForHost(project as never), [project])
  const frame = useRef<HTMLIFrameElement>(null)
  const report = useRef(onRoundPlayed)
  useLayoutEffect(() => {
    report.current = onRoundPlayed
  })
  useEffect(() => {
    if (!safe) return
    const accept = createTrainingRoundTracker()
    const listen = (event: MessageEvent) => {
      const player = frame.current?.contentWindow
      if (!player || event.source !== player) return
      const round = readTrainingRound(event.data)
      if (round && accept(round)) report.current?.(round)
    }
    window.addEventListener('message', listen)
    return () => window.removeEventListener('message', listen)
  }, [safe])
  return (
    <div className="flex flex-col gap-2">
      {safe ? (
        <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-card">
          <StudioProjectPlayer
            ref={frame}
            project={safe}
            title={title}
            onError={() => setFailed(true)}
          />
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
