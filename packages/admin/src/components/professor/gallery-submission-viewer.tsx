'use client'

import type { GallerySubmission } from '@sistemazero/core/learning'
import {
  type GalleryPintaCopy,
  type GallerySnapshotTicket,
  readGalleryPintaCopy,
  readGallerySnapshot,
} from '@sistemazero/member-shell/lib/gallery-snapshot'
import { assetToJson } from '@sistemazero/pinta/assets'
import { workshopAssetBundleToJson } from '@sistemazero/pinta/assets/lesson'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import type { EditableStudioProject, StudioHandle } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { Button } from '@sistemazero/ui/button'
import { useEffect, useRef, useState } from 'react'
import { PintaEmbed } from '@/components/pinta/pinta-embed'
import { StudioEmbed } from '@/components/studio/studio-embed'
import { StudioReviewSource } from '@/components/studio/studio-review-source'
import type { StudioMasteryReviewScope } from '@/components/studio/use-studio-mastery-review-runtime'
import { apiGet } from '@/lib/api'

/**
 * D3 (revisão): a cópia do Pinta é o desenho de sempre (o arquivo do desenho) ou, na galeria da aula
 * da escola, o documento completo da aula (formato 8), aberto pelo mesmo codec da entrega da aula.
 */
type Loaded =
  | { key: string; tool: 'pinta'; value: GalleryPintaCopy }
  | { key: string; tool: 'studio'; value: EditableStudioProject }
type GallerySubmissionViewerProps = {
  snapshot: GallerySubmission
  previous?: boolean
} & (
  | { blockId: string; userId: string; masteryReviewScope?: never; conversationId?: never }
  | { conversationId: string; blockId?: never; userId?: never; masteryReviewScope?: never }
  | {
      masteryReviewScope: StudioMasteryReviewScope
      blockId?: never
      userId?: never
      conversationId?: never
    }
)

export function GallerySubmissionViewer(props: GallerySubmissionViewerProps) {
  const owner = props.masteryReviewScope
    ? `mastery:${props.masteryReviewScope.submissionId}:${props.masteryReviewScope.userId}`
    : props.conversationId
      ? `conversation:${props.conversationId}:${Boolean(props.previous)}`
      : `lesson:${props.blockId}:${props.userId}:${Boolean(props.previous)}`
  return (
    <GallerySubmissionContent
      key={`${owner}:${props.snapshot.requestId}:${props.snapshot.copyGeneration ?? 'historical'}`}
      {...props}
    />
  )
}

function GallerySubmissionContent({
  snapshot,
  conversationId,
  blockId,
  userId,
  previous = false,
  masteryReviewScope,
}: GallerySubmissionViewerProps) {
  const [selected, setSelected] = useState(snapshot.items[0]?.itemId ?? '')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<{ key: string; message: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const studio = useRef<StudioHandle | null>(null),
    pinta = useRef<PintaHandle | null>(null)
  const ticketPath = masteryReviewScope
    ? `/api/members/journey/masteries/submissions/${encodeURIComponent(masteryReviewScope.submissionId)}/gallery/${encodeURIComponent(selected)}`
    : conversationId
      ? `/api/members/teacher-threads/${encodeURIComponent(conversationId)}/submission/gallery/${encodeURIComponent(selected)}?requestId=${encodeURIComponent(snapshot.requestId)}&version=${previous ? 'previous' : 'current'}`
      : `/api/members/blocks/${blockId}/studio-submissions/${userId}/gallery/${encodeURIComponent(selected)}?requestId=${encodeURIComponent(snapshot.requestId)}${previous ? '&version=previous' : ''}`
  const current = loaded?.key === ticketPath ? loaded : null
  const currentError = error?.key === ticketPath ? error.message : null
  useEffect(() => {
    void attempt
    const controller = new AbortController()
    setLoaded(null)
    setError(null)
    void (async () => {
      try {
        const ticket = await apiGet<GallerySnapshotTicket>(ticketPath, {
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        const raw = await readGallerySnapshot(ticket, controller.signal)
        if (snapshot.tool === 'pinta') {
          const value = await readGalleryPintaCopy(raw)
          if (!controller.signal.aborted) setLoaded({ key: ticketPath, tool: 'pinta', value })
        } else {
          const value = await prepareEditableStudioProject(raw)
          if (!value) throw new Error('Este projeto não pôde ser aberto.')
          if (!controller.signal.aborted) setLoaded({ key: ticketPath, tool: 'studio', value })
        }
      } catch (cause) {
        if (!controller.signal.aborted)
          setError({
            key: ticketPath,
            message:
              typeof cause === 'object' &&
              cause !== null &&
              'message' in cause &&
              typeof cause.message === 'string'
                ? cause.message
                : 'Não foi possível abrir esta cópia.',
          })
      }
    })()
    return () => controller.abort()
  }, [ticketPath, snapshot.tool, attempt])
  async function download() {
    if (!current) return
    let json: string, name: string
    if (current.tool === 'studio') {
      json = JSON.stringify(current.value, null, 2)
      name = current.value.name
    } else if (current.value.format === 'asset') {
      json = assetToJson(current.value.asset)
      name = current.value.asset.name
    } else {
      // O documento da aula baixa como o arquivo da galeria do Pinta (o desenho e as peças dele).
      const file = await workshopAssetBundleToJson(current.value.root, current.value.assets)
      if (!file.ok) {
        setError({ key: ticketPath, message: 'Não consegui conferir todas as peças do desenho.' })
        return
      }
      json = file.json
      name = current.value.root.name
    }
    const blob = new Blob([json], { type: 'application/json' }),
      url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${name.replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 60) || 'trabalho'}.${current.tool === 'pinta' ? 'pinta' : 'szproject'}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="space-y-3 rounded-xl border p-3">
      <p className="text-sm text-muted-foreground">
        {previous ? 'Versão anterior. ' : ''}Cópias que chegaram neste envio. A galeria pessoal de
        quem enviou continua separada.
      </p>
      <div className="flex flex-wrap gap-2">
        {snapshot.items.map((item) => (
          <Button
            key={item.itemId}
            type="button"
            variant={selected === item.itemId ? 'default' : 'outline'}
            aria-pressed={selected === item.itemId}
            onClick={() => setSelected(item.itemId)}
          >
            {item.name}
          </Button>
        ))}
        <Button type="button" variant="outline" disabled={!current} onClick={() => void download()}>
          Baixar trabalho aberto
        </Button>
      </div>
      {currentError ? (
        <div role="alert" className="space-y-2">
          <p>{currentError}</p>
          <Button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : !current ? (
        <p role="status">Abrindo a cópia recebida…</p>
      ) : current.tool === 'pinta' ? (
        current.value.format === 'lesson' ? (
          <PintaEmbed
            key={`${selected}:${snapshot.requestId}`}
            initialDocument={current.value.json}
            handleRef={pinta}
            className="h-[32rem]"
          />
        ) : (
          <PintaEmbed
            key={`${selected}:${snapshot.requestId}`}
            initialAsset={current.value.asset}
            handleRef={pinta}
            className="h-[32rem]"
          />
        )
      ) : (
        <>
          <StudioEmbed
            key={`${selected}:${snapshot.requestId}`}
            initialProject={current.value}
            masteryReviewScope={masteryReviewScope}
            handleRef={studio}
            className="h-[32rem]"
            features={{
              terminal: false,
              ai: false,
              professional: false,
              export: false,
              extensions: false,
            }}
          />
          {masteryReviewScope ? <StudioReviewSource project={current.value} /> : null}
        </>
      )}
    </div>
  )
}
