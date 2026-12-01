'use client'
import { isGallerySubmission, isPintaLessonDelivery } from '@sistemazero/core/learning'
import { sanitizePintaAsset } from '@sistemazero/pinta/assets'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import type { EditableStudioProject, StudioHandle } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PintaEmbed } from '@/components/pinta/pinta-embed'
import { PintaSubmissionDocument } from '@/components/pinta/pinta-submission-document'
import { GallerySubmissionViewer } from '@/components/professor/gallery-submission-viewer'
import { StudioEmbed } from '@/components/studio/studio-embed'
import { StudioReviewSource } from '@/components/studio/studio-review-source'

/** The server supplies a frozen snapshot; experimenting here never changes the submitted evidence. */
export function MasteryProjectEvidence({
  payload,
  reviewerId,
  ownerId,
  submissionId,
}: {
  payload: unknown
  reviewerId: string
  ownerId: string
  submissionId: string
}) {
  const raw =
    payload && typeof payload === 'object' && 'project' in payload ? payload.project : null
  const pinta = useMemo(() => sanitizePintaAsset(raw), [raw])
  const gallery = isGallerySubmission(raw) ? raw : null
  const nativePinta = isPintaLessonDelivery(raw) ? raw : null
  const newerPinta =
    raw &&
    typeof raw === 'object' &&
    'kind' in raw &&
    raw.kind === 'pinta-lesson-delivery' &&
    !nativePinta
  const studioRef = useRef<StudioHandle | null>(null)
  const pintaRef = useRef<PintaHandle | null>(null)
  const [project, setProject] = useState<EditableStudioProject | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setProject(null)
    setError(null)
    if (!pinta && !gallery && !nativePinta && !newerPinta && raw)
      void prepareEditableStudioProject(raw)
        .then((value) => {
          if (active) {
            setProject(value)
            if (!value) setError('Não foi possível abrir esta versão do projeto.')
          }
        })
        .catch(() => {
          if (active) setError('Não foi possível abrir esta versão do projeto.')
        })
    return () => {
      active = false
    }
  }, [raw, pinta, gallery, nativePinta, newerPinta])
  if (newerPinta)
    return (
      <p role="alert">Atualize o painel para abrir esta versão do desenho. A cópia foi mantida.</p>
    )
  if (nativePinta)
    return (
      <PintaSubmissionDocument
        snapshot={nativePinta}
        scope={{ kind: 'mastery', userId: ownerId, submissionId }}
      />
    )
  if (gallery)
    return (
      <GallerySubmissionViewer
        snapshot={gallery}
        masteryReviewScope={{ userId: reviewerId, submissionId }}
      />
    )
  if (pinta) return <PintaEmbed initialAsset={pinta} handleRef={pintaRef} className="h-[34rem]" />
  if (project)
    return (
      <>
        <StudioEmbed
          initialProject={project}
          handleRef={studioRef}
          className="h-[34rem]"
          features={{ ai: false, terminal: false }}
          masteryReviewScope={{ userId: reviewerId, submissionId }}
        />
        <StudioReviewSource project={project} />
      </>
    )
  return (
    <p role={error ? 'alert' : 'status'} className="p-6 text-muted-foreground">
      {error ?? 'Abrindo a versão enviada…'}
    </p>
  )
}
