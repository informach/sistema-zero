'use client'

import type { ConversationSubmissionView } from '@sistemazero/core/conversations'

import {
  type GallerySubmission,
  isGallerySubmission,
  isPintaLessonDelivery,
  type PintaLessonDelivery,
} from '@sistemazero/core/learning'
/**
 * A entrega do Pinta, a do Molda e a do Estúdio moram na MESMA tabela (`studio_submissions`), e a
 * linha não carrega o kind do bloco. O PAYLOAD discrimina: desenho tem `kind` num dos 7 tipos do
 * Pinta; modelo do Molda tem `kind: 'model'` e um `formatVersion` numérico (`isMoldaSceneLike`); projeto do
 * Estúdio tem `files`. A régua vem do PACOTE (`isPintaAssetLike`) — copiar a lista
 * aqui seria a terceira cópia dos mesmos 7 nomes.
 */
import { isPintaAssetLike, pintaAssetFromWire } from '@sistemazero/pinta/assets'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import type { EditableStudioProject, StudioHandle } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  ArrowRight,
  CheckCheck,
  Download,
  History,
  Maximize2,
  MessageSquare,
  Minimize2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { refreshProfessorCounts } from '@/components/admin/professor-counts-store'
import { SpokenChip } from '@/components/admin/spoken-chip'
import { useConfirm } from '@/components/admin/use-confirm'
import { PintaEmbed } from '@/components/pinta/pinta-embed'
import { PintaSubmissionDocument } from '@/components/pinta/pinta-submission-document'
import { GallerySubmissionViewer } from '@/components/professor/gallery-submission-viewer'
import { MoldaSubmissionCard } from '@/components/professor/molda-submission-card'
import { PensaSubmissionCard } from '@/components/professor/pensa-submission-card'
import { StudioEmbed } from '@/components/studio/studio-embed'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { isMoldaSceneLike, prepareMoldaDownload } from '@/lib/molda-submission'
import { downloadPensaBoard, isPensaBoardLike } from '@/lib/pensa-submission'
import { preparePintaDownload } from '@/lib/pinta-download'
import type { StudioSubmissionDetailView, StudioSubmissionPreviousView } from '@/lib/types'
import { TeacherThreadPanel } from './teacher-thread-panel'

/** Baixa o desenho como `.pinta.json`, o mesmo envelope que a galeria do Pinta restaura. */
function downloadPintaJson(asset: unknown): void {
  const download = preparePintaDownload(asset)
  if (!download) {
    toast.error('Este envio não tem um desenho do Pinta que dê para baixar.')
    return
  }
  const blob = new Blob([download.content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = download.filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Baixa o modelo 3D entregue como `.molda.json` (o JSON canônico que o members guardou). */
function downloadMoldaJson(scene: unknown): void {
  const download = prepareMoldaDownload(scene)
  if (!download) {
    toast.error('Este envio não tem um modelo do Molda que dê para baixar.')
    return
  }
  const blob = new Blob([download.content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = download.filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

async function downloadProjectJson(raw: unknown): Promise<void> {
  const project = await prepareEditableStudioProject(raw).catch(() => null)
  if (!project) {
    toast.error('Não consegui conferir o projeto completo deste envio.')
    return
  }
  const name = project.name || 'projeto'

  const safe = name.replace(/[^\w.-]+/g, '-').slice(0, 60) || 'projeto'
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${safe}.szproject.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

interface Props {
  /** Private review selected from a factual conversation header. */
  conversationId?: string
  open: boolean
  onClose: () => void
  /** Bloco + aluno da entrega — o detalhe vem do endpoint por-bloco existente. */
  blockId: string
  userId: string
  /** Rótulos já resolvidos na lista (evita re-hidratar identidade no viewer). */
  studentName: string
  responsible?: string | null
  /** Contexto p/ o canal de RETORNO (conversa com o aluno). */
  audience: 'adult' | 'kids'
  courseId: string
  lessonId: string
  lessonTitle: string
  /**
   * "Próximo esperando" (fila global): troca o projeto SEM fechar o dialog, e a
   * equipe confere a fila em sequência. Opcional (a aba por curso não passa).
   */
  onNext?: () => void
  nextLabel?: string
}

function gallerySnapshot(value: unknown): GallerySubmission | null {
  return isGallerySubmission(value) ? value : null
}

/**
 * Viewer de UMA entrega do Estúdio, compartilhado pela aba "Entregas" por curso.
 * Busca o projeto pelo endpoint por-bloco (`/blocks/:blockId/studio-submissions/:userId`)
 * e o abre num Estúdio embutido (read-only). Tem um botão **maximizar/restaurar**
 * (overlay CSS — o modal ocupa quase a tela p/ o professor ter espaço; mais confiável
 * que a Fullscreen API do browser com o iframe do preview).
 */
export function StudioSubmissionViewer(props: Props) {
  return (
    <StudioSubmissionContent
      key={props.conversationId ?? `${props.blockId}:${props.userId}`}
      {...props}
    />
  )
}

function StudioSubmissionContent({
  conversationId,
  open,
  onClose,
  blockId,
  userId,
  studentName,
  responsible,
  onNext,
  nextLabel,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<(StudioSubmissionDetailView & { revision?: string }) | null>(
    null,
  )
  const [loadError, setLoadError] = useState<string | null>(null)
  const activeLoad = useRef<AbortController | null>(null)
  const nativeBase = conversationId
    ? `/api/members/teacher-threads/${encodeURIComponent(conversationId)}/submission`
    : null
  const [studioProject, setStudioProject] = useState<EditableStudioProject | null>(null)
  const [previousGallery, setPreviousGallery] = useState<GallerySubmission | null>(null)
  const gallery = gallerySnapshot(detail?.project)
  const raw = detail?.project
  const nativePinta = isPintaLessonDelivery(raw) ? raw : null
  const newerPinta =
    raw &&
    typeof raw === 'object' &&
    'kind' in raw &&
    raw.kind === 'pinta-lesson-delivery' &&
    !nativePinta
  const legacyPinta = useMemo(() => pintaAssetFromWire(detail?.project), [detail?.project])
  const [previousPinta, setPreviousPinta] = useState<PintaLessonDelivery | null>(null)
  const [maximized, setMaximized] = useState(false)
  // "Já conferi": o estado vive aqui (e não só no detalhe recarregado) p/ o botão
  // responder na hora — a lista atrás só recarrega quando o professor fecha.
  const [reviewed, setReviewed] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const { confirm, confirmDialog } = useConfirm()
  // Handle exigido pelo StudioEmbed; na inspeção é só leitura (não usamos getProject).
  const viewerRef = useRef<StudioHandle | null>(null)
  // Idem para a entrega de DESENHO (o embed exige o ref; aqui ninguém lê).
  const pintaViewerRef = useRef<PintaHandle | null>(null)

  // Extraído do effect: o "Restaurar versão anterior" recarrega o detalhe sem
  // fechar o dialog. Devolve o cancelador do padrão `active`.
  const load = useCallback(() => {
    activeLoad.current?.abort()
    const controller = new AbortController()
    activeLoad.current = controller
    setLoading(true)
    setLoadError(null)
    apiGet<StudioSubmissionDetailView & { revision?: string }>(
      nativeBase ?? `/api/members/blocks/${blockId}/studio-submissions/${userId}`,
      { signal: controller.signal },
    )
      .then(async (res) => {
        if (nativeBase && !res.revision)
          throw new Error('Não conseguimos conferir a versão desta entrega.')
        const raw = res.project
        const recognized =
          isGallerySubmission(raw) ||
          isMoldaSceneLike(raw) ||
          isPensaBoardLike(raw) ||
          isPintaLessonDelivery(raw) ||
          isPintaAssetLike(raw) ||
          (raw && typeof raw === 'object' && 'kind' in raw && raw.kind === 'pinta-lesson-delivery')
        const prepared = recognized ? null : await prepareEditableStudioProject(raw)
        if (controller.signal.aborted) return
        setStudioProject(prepared)
        setDetail(res)
        setPreviousGallery(null)
        setPreviousPinta(null)
        setReviewed(res.reviewed)
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setLoadError((err as ApiError).message ?? 'Não conseguimos abrir o projeto.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [blockId, userId, nativeBase])
  useEffect(() => () => activeLoad.current?.abort(), [])

  useEffect(() => {
    if (!open) return
    setMaximized(false)
    setDetail(null)
    return load()
  }, [open, load])

  /**
   * Carimba (ou tira) o "já conferi". É o que fecha a entrega quando o aluno NÃO
   * mandou recado — não há conversa para responder. Não manda nada para a
   * criança além do selo dela na aula.
   */
  async function toggleReviewed(): Promise<void> {
    const next = !reviewed
    setReviewing(true)
    try {
      if (nativeBase) {
        if (!detail?.revision) throw new Error('Abra novamente a entrega para conferir a versão.')
        const updated = await apiSend<ConversationSubmissionView>(`${nativeBase}/review`, 'POST', {
          expectedRevision: detail.revision,
          reviewed: next,
        })
        setDetail(updated)
        setReviewed(updated.reviewed)
      } else {
        await apiSend(`/api/members/studio-submissions/${blockId}/${userId}/review`, 'POST', {
          reviewed: next,
        })
        setReviewed(next)
      }
      toast.success(next ? 'Marcado como visto.' : 'O visto foi tirado.')
      // Sem isto o número de pendentes da barra lateral mente por até 60s.
      refreshProfessorCounts()
    } catch (err) {
      toast.error(
        (err as ApiError).message ?? 'Não conseguimos confirmar o visto. Atualizamos a entrega.',
      )
      if (nativeBase) load()
    } finally {
      setReviewing(false)
    }
  }

  /** Baixa a versão ANTERIOR (backup do reenvio) sem trocar a atual. */
  async function downloadPrevious(): Promise<void> {
    try {
      const prev = await apiGet<StudioSubmissionPreviousView>(
        nativeBase
          ? `${nativeBase}/previous`
          : `/api/members/blocks/${blockId}/studio-submissions/${userId}/previous`,
      )
      if (isPintaLessonDelivery(prev.project)) setPreviousPinta(prev.project)
      else if (isGallerySubmission(prev.project)) setPreviousGallery(prev.project)
      else if (isPintaAssetLike(prev.project)) downloadPintaJson(prev.project)
      else if (isPensaBoardLike(prev.project)) downloadPensaBoard(prev.project)
      else if (isMoldaSceneLike(prev.project)) downloadMoldaJson(prev.project)
      else downloadProjectJson(prev.project)
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não conseguimos abrir a versão anterior.')
    }
  }

  /**
   * Restaura a versão anterior (TROCA atual↔anterior — reversível: restaurar de
   * novo desfaz). É o undo do professor para o reenvio acidental do template por
   * cima da entrega boa. A correção automática é zerada; o "aprovado" da criança
   * e o carimbo de conferida ficam.
   */
  function confirmRestorePrevious(): void {
    confirm({
      title: 'Restaurar a versão anterior?',
      message: (
        <>
          O envio atual de {studentName} troca de lugar com a versão anterior. Para desfazer, é só
          restaurar de novo. A correção automática deste envio volta a zero; a aprovação e o visto
          da equipe ficam como estão.
        </>
      ),
      confirmText: 'Restaurar',
      onConfirm: async () => {
        setRestoring(true)
        try {
          if (nativeBase) {
            if (!detail?.revision)
              throw new Error('Abra novamente a entrega para conferir a versão.')
            await apiSend<ConversationSubmissionView>(`${nativeBase}/restore`, 'POST', {
              expectedRevision: detail.revision,
            })
          } else
            await apiSend(
              `/api/members/studio-submissions/${blockId}/${userId}/restore-previous`,
              'POST',
            )
          toast.success('Versão anterior restaurada.')
          // O swap pode fechar a pendência na fila (submitted_at volta no tempo).
          refreshProfessorCounts()
          load()
        } catch (err) {
          toast.error(
            (err as ApiError).message ??
              'Não conseguimos confirmar a restauração. Atualizamos a entrega.',
          )
          if (nativeBase) load()
        } finally {
          setRestoring(false)
        }
      },
    })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Projeto de ${studentName}`}
      // Maximizado: quase tela cheia (mais espaço p/ o Estúdio); normal: modal largo.
      className={maximized ? 'h-[96dvh] max-h-[96dvh] w-[98vw] max-w-none' : 'max-w-7xl'}
    >
      {loadError ? (
        <Card className="space-y-3 p-4">
          <p role="alert">{loadError}</p>
          <Button onClick={() => load()}>Tentar novamente</Button>
        </Card>
      ) : loading || !detail ? (
        <Card className="py-8 text-center text-muted-foreground">
          <Spinner className="mx-auto" />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              <p>Enviado em {new Date(detail.submittedAt).toLocaleString('pt-BR')}</p>
              {responsible ? <p>Responsável: {responsible}</p> : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {/* Conferir + próxima é o laço da correção em sequência. */}
              <Button
                variant={reviewed ? 'outline' : 'default'}
                size="sm"
                onClick={toggleReviewed}
                disabled={reviewing}
              >
                {reviewing ? <Spinner className="size-4" /> : <CheckCheck className="size-4" />}
                {reviewed ? 'Tirar o visto' : 'Marcar como visto'}
              </Button>
              {onNext ? (
                <Button size="sm" onClick={onNext}>
                  {nextLabel ?? 'Próximo esperando'} <ArrowRight className="size-4" />
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={() => setMaximized((v) => !v)}>
                {maximized ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                {maximized ? 'Restaurar' : 'Tela cheia'}
              </Button>
              {isGallerySubmission(detail.project) || nativePinta ? null : isPintaAssetLike(
                  detail.project,
                ) ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadPintaJson(detail.project)}
                >
                  <Download className="size-4" /> Baixar o arquivo do desenho
                </Button>
              ) : isPensaBoardLike(detail.project) ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadPensaBoard(detail.project)}
                >
                  <Download className="size-4" /> Baixar quadro (.json)
                </Button>
              ) : isMoldaSceneLike(detail.project) ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadMoldaJson(detail.project)}
                >
                  <Download className="size-4" /> Baixar modelo (.json)
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadProjectJson(detail.project)}
                >
                  <Download className="size-4" /> Baixar o arquivo do projeto
                </Button>
              )}
            </div>
          </div>

          {/* Versão ANTERIOR (backup do último reenvio): baixar/restaurar. Só
              aparece quando o members manda o timestamp (houve reenvio). */}
          {detail.previousSubmittedAt ? (
            <Card className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="flex items-center gap-1.5 text-sm">
                <History className="size-4" aria-hidden />
                <span>
                  Versão anterior de {new Date(detail.previousSubmittedAt).toLocaleString('pt-BR')}{' '}
                  disponível
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={downloadPrevious}>
                  <Download className="size-4" /> Abrir versão anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={confirmRestorePrevious}
                  disabled={restoring}
                >
                  {restoring ? <Spinner className="size-4" /> : <History className="size-4" />}
                  Restaurar versão anterior
                </Button>
              </div>
            </Card>
          ) : null}

          {previousGallery && (
            <GallerySubmissionViewer
              key={`previous:${previousGallery.requestId}`}
              snapshot={previousGallery}
              {...(conversationId ? { conversationId } : { blockId, userId })}
              previous
            />
          )}
          {previousPinta && (
            <PintaSubmissionDocument
              snapshot={previousPinta}
              scope={
                conversationId
                  ? { kind: 'conversation_submission', conversationId, userId, version: 'previous' }
                  : { kind: 'submission', blockId, userId, version: 'previous' }
              }
            />
          )}
          {/* Recado opcional que quem enviou escreveu junto com o projeto. */}
          {detail.message ? (
            <Card className="space-y-1 p-3">
              <div className="flex items-center gap-1.5 font-medium text-sm">
                <MessageSquare className="size-4" /> Recado de {studentName}
                {detail.messageSpoken ? <SpokenChip /> : null}
              </div>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{detail.message}</p>
            </Card>
          ) : null}

          {/* Canal de RETORNO: os recados com quem enviou (erro, correção, "resolvido"). */}
          <TeacherThreadPanel
            key={`${userId}:${blockId}`}
            userId={userId}
            blockId={blockId}
            studentName={studentName}
          />

          {/* key por aluno+bloco+VERSÃO: remonta o editor (re-semeia) ao trocar de entrega —
              inclusive via "Próximo esperando" (mesmo aluno, bloco diferente) e após o
              swap atual↔anterior (mesmo aluno/bloco, `submittedAt` diferente). Sem a versão,
              o embed preserva o seed do primeiro mount e continuaria mostrando o projeto velho.
              ⚠️ O professor PODE mexer no desenho/projeto aberto aqui, e isso é inócuo de
              propósito: `persistence:'none'` e ninguém captura o handle na inspeção. */}
          {gallery ? (
            <GallerySubmissionViewer
              key={`${userId}:${blockId}:${gallery.requestId}`}
              snapshot={gallery}
              {...(conversationId ? { conversationId } : { blockId, userId })}
            />
          ) : nativePinta ? (
            <PintaSubmissionDocument
              snapshot={nativePinta}
              scope={
                conversationId
                  ? { kind: 'conversation_submission', conversationId, userId }
                  : { kind: 'submission', blockId, userId }
              }
            />
          ) : legacyPinta ? (
            <PintaEmbed
              key={`${userId}:${blockId}:${detail.revision ?? detail.submittedAt}`}
              initialAsset={legacyPinta}
              handleRef={pintaViewerRef}
              className={maximized ? 'h-[75dvh]' : 'h-[32rem]'}
            />
          ) : newerPinta ? (
            <p role="alert">
              Atualize o painel para abrir esta versão do desenho. A cópia foi mantida.
            </p>
          ) : isPensaBoardLike(detail.project) ? (
            <PensaSubmissionCard
              key={`${userId}:${blockId}:${detail.revision ?? detail.submittedAt}`}
              project={detail.project}
            />
          ) : isMoldaSceneLike(detail.project) ? (
            <MoldaSubmissionCard
              key={`${userId}:${blockId}:${detail.revision ?? detail.submittedAt}`}
              project={detail.project}
            />
          ) : studioProject ? (
            <StudioEmbed
              key={`${userId}:${blockId}:${detail.revision ?? detail.submittedAt}`}
              initialProject={studioProject}
              handleRef={viewerRef}
              className={maximized ? 'h-[75dvh]' : 'h-[32rem]'}
              features={{
                terminal: false,
                ai: false,
                professional: false,
                export: false,
                extensions: false,
              }}
            />
          ) : (
            <p role="alert">
              Não consegui conferir o projeto completo deste envio. A cópia foi mantida.
            </p>
          )}
        </div>
      )}
      {confirmDialog}
    </Dialog>
  )
}
