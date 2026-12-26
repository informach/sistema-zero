'use client'

import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import {
  emptyPensaBoard,
  PensaBoardDocumentSchema,
  type PensaBoardView,
} from '@sistemazero/core/pensa'
import type { PensaHostAdapter, PensaTransport } from '@sistemazero/pensa'
import type { PensaLessonHandle } from '@sistemazero/pensa/lesson'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useBodyScrollLock } from '@sistemazero/ui/scroll-lock'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { Maximize2, Minimize2, Send } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '../../lib/api'
import { useLearningRequestInstance } from '../../lib/learning-request-instance'
import { useReportActivityExpanded } from '../../lib/lesson-activity-expansion'
import { LessonDraftOutdatedError } from '../../lib/lesson-draft-cloud'
import { PendingLearningOperation } from '../../lib/pending-learning-operation'
import { createPensaLessonTransport, preparePensaLessonDraft } from '../../lib/pensa-lesson-draft'
import { createPensaLessonStore } from '../../lib/pensa-lesson-store'
import type { PensaBlock, PensaStateView } from '../../lib/types'
import { useCreatorPresentationState } from '../creator/use-creator-presentation-state'
import { renderZappyPlatformListen } from '../creator/zappy-platform-listen'
import { EsperaDaFaixa, NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import {
  LessonDraftStatus,
  useLessonDraftEditor,
  useLessonDraftRetry,
  useLessonDraftState,
} from '../lesson-draft-status'
import { useLessonPlayer } from '../lesson-player-context'
import { LessonVideoToggle } from '../lesson-video-float'

const PensaLesson = dynamic(
  () => import('@sistemazero/pensa/lesson').then((mod) => mod.PensaLesson),
  { ssr: false },
)
type DraftTransport = ReturnType<typeof createPensaLessonTransport>
interface Props {
  blockId: string
  blockRevision?: string
  content: PensaBlock
  pensaState: PensaStateView | null
  fillHeight?: boolean
}

export function PensaBlockView(props: Props) {
  const player = useLessonPlayer()
  return (
    <PensaBlockSession
      key={`${player?.viewerId}:${player?.lessonId}:${props.blockId}`}
      {...props}
    />
  )
}

function PensaBlockSession({
  blockId,
  blockRevision,
  content,
  pensaState,
  fillHeight = false,
}: Props) {
  const player = useLessonPlayer()
  const viewerId = player?.viewerId ?? ''
  const lessonId = player?.lessonId ?? ''
  const readOnly = !viewerId || !lessonId || Boolean(player?.creatorPreferencesReadOnly)
  const channel =
    !readOnly && player?.lessonDrafts?.pensa?.supported ? player.lessonDrafts.pensa : null
  const presentation = useCreatorPresentationState({
    tool: 'pensa',
    band: player?.creatorBand ?? null,
    viewerId: viewerId || null,
    endpoint: player?.creatorPreferencesEndpoint,
    readOnly,
  })
  const handle = useRef<PensaLessonHandle | null>(null)
  const pending = useRef(new PendingLearningOperation())
  const fingerprintJob = useRef(0)
  const [transport, setTransport] = useState<PensaTransport | null>(null)
  const draftTransport = useRef<DraftTransport | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loadOutdated, setLoadOutdated] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [other, setOther] = useState(false)
  const [generation, setGeneration] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [reviewed, setReviewed] = useState(pensaState?.reviewed ?? false)
  const [invalid, setInvalid] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [submittedAt, setSubmittedAt] = useState(pensaState?.submittedAt ?? null)
  const [sentFingerprint, setSentFingerprint] = useState(pensaState?.contentFingerprint ?? null)
  const [currentFingerprint, setCurrentFingerprint] = useState<string | null>(null)
  const capture = useLearningRequestInstance(
    `${viewerId}:${lessonId}:${blockId}:${blockRevision}`,
    () => {
      setInvalid(true)
      setSubmitting(false)
    },
  )
  const initial = useRef({ content, pensaState })
  const draftState = useLessonDraftState(channel, blockId)
  useEffect(() => {
    setReviewed(pensaState?.reviewed ?? false)
  }, [pensaState?.reviewed])
  useBodyScrollLock(expanded)
  useReportActivityExpanded(expanded)
  const submissionUrl = `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/pensa-submission`

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt reabre o recurso explicitamente após uma falha; a faixa não reinicializa o quadro.
  useEffect(() => {
    let alive = true
    setLoadError(false)
    setLoadOutdated(false)
    setTransport(null)
    const store = !readOnly ? createPensaLessonStore({ viewerId, lessonId, blockId }) : null
    const readSubmission = async () => {
      const result = await apiGet<{ board: unknown | null }>(submissionUrl, {
        'x-sz-viewer': viewerId,
      })
      return result.board
    }
    void (async () => {
      if (!store) {
        // Prévia e suporte não escrevem em IndexedDB, fila, progresso ou conta.
        const remote = await player?.lessonDrafts?.pensa?.peek(blockId)
        const document = PensaBoardDocumentSchema.parse(
          remote
            ? await remote.load()
            : initial.current.pensaState?.submitted
              ? await readSubmission()
              : (initial.current.content.initialBoard ?? emptyPensaBoard()),
        )
        const board: PensaBoardView = {
          id: blockId,
          revision: 1,
          updatedAt: new Date().toISOString(),
          document,
        }
        const preview: PensaTransport = {
          async request<T>(path: string, init?: Parameters<PensaTransport['request']>[1]) {
            if ((init?.method ?? 'GET') !== 'GET')
              throw Error('Esta visualização permite somente consultar.')
            if (path === `/boards/${blockId}`) return board as T
            if (path === `/boards/${blockId}/versions`) return [] as T
            throw Error('Esta visualização permite somente consultar.')
          },
        }
        if (alive) setTransport(preview)
        return
      }
      const source = initial.current.pensaState
      const prepared = await preparePensaLessonDraft({
        store,
        channel,
        blockId,
        initialBoard: initial.current.content.initialBoard,
        submission: source?.submittedAt
          ? { at: Date.parse(source.submittedAt), fingerprint: source.contentFingerprint ?? null }
          : null,
        readSubmission,
      })
      const connected = createPensaLessonTransport({
        store,
        channel,
        blockId,
        readOnly: false,
        onOther: () => {
          if (alive) setOther(true)
        },
        onSaved: () => {
          const job = ++fingerprintJob.current
          void store
            .read()
            .then(async (row) => {
              const fingerprint = row ? await pensaContentFingerprint(row.board.document) : null
              if (alive && job === fingerprintJob.current) setCurrentFingerprint(fingerprint)
            })
            .catch(() => {})
        },
      })
      if (!alive) return
      draftTransport.current = connected
      setOther(prepared.other)
      const job = ++fingerprintJob.current
      setTransport(connected)
      const row = await store.read()
      const fingerprint = row ? await pensaContentFingerprint(row.board.document) : null
      if (alive && job === fingerprintJob.current) setCurrentFingerprint(fingerprint)
    })().catch((error) => {
      if (alive) {
        setLoadError(true)
        setLoadOutdated(error instanceof LessonDraftOutdatedError)
      }
    })
    return () => {
      alive = false
      draftTransport.current = null
      void store?.close().catch(() => {})
    }
  }, [
    viewerId,
    lessonId,
    blockId,
    readOnly,
    channel,
    attempt,
    submissionUrl,
    player?.lessonDrafts?.pensa,
  ])

  const retryDraft = useLessonDraftRetry(player?.lessonDrafts, lessonId, blockId)
  const saving = useLessonDraftEditor(player?.lessonDrafts, lessonId, 'pensa', blockId, {
    async save() {
      if (readOnly) return
      if (!handle.current || !(await handle.current.flush()))
        throw Error('Toque em “Guardar a ideia” antes de continuar.')
      draftTransport.current?.queue()
    },
    async matchesSubmission() {
      if (!sentFingerprint) return true
      const document = await handle.current?.flush()
      return Boolean(document && (await pensaContentFingerprint(document)) === sentFingerprint)
    },
  })

  async function send() {
    if (readOnly || invalid || submitting || !blockRevision) return
    const isCurrent = capture()
    setSubmitting(true)
    setError(null)
    try {
      const board = await handle.current?.flush()
      if (!board) throw Error('Toque em “Guardar a ideia” antes de enviar o quadro.')
      draftTransport.current?.queue()
      await channel?.flush(4000).catch(() => {})
      const fingerprint = await pensaContentFingerprint(board)
      if (!fingerprint || !isCurrent()) return
      const command = pending.current.capture(`${viewerId}:${lessonId}:${blockId}`, {
        revision: blockRevision,
        board,
        fingerprint,
        ...(message.trim() ? { message: message.trim() } : {}),
      })
      const response = await apiSend<{ submittedAt: string }>(submissionUrl, 'POST', command, {
        'x-sz-viewer': viewerId,
      })
      if (!isCurrent()) return
      pending.current.confirmed(command.operationId)
      setSubmittedAt(response.submittedAt)
      setSentFingerprint(fingerprint)
      setReviewed(false)
      setConfirmOpen(false)
      player?.refreshAfterStudio?.()
    } catch (caught) {
      if (isCurrent())
        setError(
          caught instanceof Error &&
            caught.message === 'Toque em “Guardar a ideia” antes de enviar o quadro.'
            ? caught.message
            : 'Não foi possível enviar o quadro. Sua edição continua neste aparelho.',
        )
    } finally {
      if (isCurrent()) setSubmitting(false)
    }
  }

  const adapter: PensaHostAdapter | null = transport
    ? {
        viewerId,
        mode: player?.creatorBand === 'realizador' ? 'adult' : 'kids',
        transport,
        ...(player?.creatorZappyVoice ? { renderPlatformListen: renderZappyPlatformListen } : {}),
        readOnly: readOnly || invalid,
        onOpenGame() {},
        onOpenMission() {},
      }
    : null
  const canSend =
    !readOnly &&
    !invalid &&
    !saving &&
    !submitting &&
    !swapping &&
    content.purpose !== 'experiment' &&
    Boolean(blockRevision) &&
    (!player?.submissionAllowedBlockIds || player.submissionAllowedBlockIds.includes(blockId)) &&
    !player?.deliveryUnavailable?.pensa
  return (
    <section
      inert={saving || submitting || swapping || undefined}
      data-pensa-block=""
      className={`flex flex-col gap-3 ${expanded ? 'fixed inset-0 z-50 bg-background p-3' : fillHeight ? 'min-h-0 flex-1' : ''}`}
      aria-busy={saving || submitting || undefined}
    >
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto">
          <LessonDraftStatus state={draftState} tool="pensa" onRetry={retryDraft} />
        </span>
        <LessonVideoToggle expanded={expanded} size="sm" />
        {other && !readOnly ? (
          <Button
            variant="outline"
            size="sm"
            disabled={dirty || submitting || saving || swapping}
            onClick={async () => {
              setError(null)
              setSwapping(true)
              try {
                if (!(await handle.current?.flush()))
                  throw Error('Toque em “Guardar a ideia” antes de trocar de versão.')
                if (await draftTransport.current?.swapOther()) setGeneration((value) => value + 1)
              } catch {
                setError('Não foi possível trocar de versão. Seu quadro continua guardado.')
              } finally {
                setSwapping(false)
              }
            }}
          >
            Outra versão
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={() => setExpanded((value) => !value)}>
          {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          {expanded ? 'Recolher' : 'Expandir'}
        </Button>
        {content.purpose !== 'experiment' && !readOnly ? (
          <Button size="sm" disabled={!canSend || !transport} onClick={() => setConfirmOpen(true)}>
            <Send className="size-4" />
            {submittedAt ? 'Enviar de novo' : 'Enviar quadro'}
          </Button>
        ) : null}
      </div>
      <div
        className={`min-h-96 overflow-auto rounded-2xl border border-border ${expanded || fillHeight ? 'min-h-0 flex-1' : ''}`}
      >
        {loadError && !loadOutdated ? (
          <NaoAbriuDaFaixa
            ferramenta="pensa"
            titulo="Seu quadro não abriu"
            detalhe="Ele continua guardado."
            tentarDeNovo={() => setAttempt((value) => value + 1)}
            padrao={
              <div role="alert" className="p-4">
                <p>Não foi possível abrir o quadro desta aula.</p>
                <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>
                  Tentar de novo
                </Button>
              </div>
            }
          />
        ) : loadError ? (
          <div role="alert" className="p-4">
            <p>
              {loadOutdated
                ? 'Este quadro foi guardado por uma versão mais nova do Pensa. Atualize a página para abrir.'
                : 'Não foi possível abrir o quadro desta aula.'}
            </p>
            <Button
              variant="outline"
              onClick={() =>
                loadOutdated ? window.location.reload() : setAttempt((value) => value + 1)
              }
            >
              {loadOutdated ? 'Atualizar página' : 'Tentar de novo'}
            </Button>
          </div>
        ) : adapter ? (
          <PensaLesson
            key={generation}
            adapter={adapter}
            boardId={blockId}
            presentation={presentation.presentation}
            presentationControls={presentation.controls}
            handleRef={handle}
            onDirtyChange={setDirty}
          />
        ) : (
          <EsperaDaFaixa
            ferramenta="pensa"
            lugar="parte"
            padrao={
              <div role="status" className="flex items-center gap-2 p-4">
                <Spinner />
                Abrindo o quadro…
              </div>
            }
          />
        )}
      </div>
      {submittedAt ? (
        <p className="text-sm text-muted-foreground">
          Quadro enviado em {new Date(submittedAt).toLocaleString('pt-BR')}.
          {sentFingerprint && currentFingerprint && sentFingerprint !== currentFingerprint
            ? ' Você mudou o quadro depois do envio.'
            : reviewed
              ? ' O professor já conferiu esta versão.'
              : ''}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {invalid ? <p role="alert">A sessão mudou. Abra a aula novamente para continuar.</p> : null}
      {player?.deliveryUnavailable?.pensa && !readOnly ? (
        <p className="text-sm text-muted-foreground">{player.deliveryUnavailable.pensa}</p>
      ) : null}
      <Dialog
        open={confirmOpen}
        onClose={() => {
          if (!submitting) setConfirmOpen(false)
        }}
        title="Enviar seu quadro?"
        footer={
          <>
            <Button variant="outline" disabled={submitting} onClick={() => setConfirmOpen(false)}>
              Voltar ao quadro
            </Button>
            <Button disabled={submitting || !canSend} onClick={() => void send()}>
              {submitting ? <Spinner /> : <Send className="size-4" />}Enviar
            </Button>
          </>
        }
      >
        <label className="flex flex-col gap-2 text-sm">
          Quer contar algo ao professor? É opcional.
          <Textarea
            value={message}
            maxLength={1000}
            disabled={submitting}
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </Dialog>
    </section>
  )
}
