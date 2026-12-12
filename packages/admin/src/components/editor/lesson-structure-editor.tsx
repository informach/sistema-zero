'use client'

import { isLegacyLessonLayout } from '@sistemazero/core/learning'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import { LessonBlocks } from '@sistemazero/member-shell/components/lesson-blocks'
import { LessonCopyProvider } from '@sistemazero/member-shell/components/lesson-copy-context'
import { useLessonPreview } from '@sistemazero/member-shell/components/lesson-preview-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import { ADULT_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy'
import { KIDS_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy-kids'
import type {
  LessonBlockView,
  LessonDetailView,
  MaterialItem,
} from '@sistemazero/member-shell/lib/types'
import { sanitizePintaAsset } from '@sistemazero/pinta/assets'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import type { StudioHandle } from '@sistemazero/studio'
import { Button } from '@sistemazero/ui/button'
import { useRef, useState } from 'react'
import { PintaEmbed } from '@/components/pinta/pinta-embed'
import { StudioEmbed } from '@/components/studio/studio-embed'
import type { StudioAuthoringRuntimeScope } from '@/components/studio/use-studio-authoring-runtime'
import type { AttachmentView, BlockView, CourseAudience } from '@/lib/types'
import { LessonRehearsal } from './lesson-rehearsal'
import { LessonSectionAuthoring, type SectionAuthoringProps } from './lesson-section-authoring'
import { MoldaActivityCard } from './molda-activity-card'
import { PensaActivityCard } from './pensa-initial-board-editor'

function ToolPreview({
  block,
  lessonId,
  runtimeScope,
}: {
  block: BlockView
  lessonId: string
  runtimeScope?: StudioAuthoringRuntimeScope
}) {
  const studio = useRef<StudioHandle | null>(null)
  const pinta = useRef<PintaHandle | null>(null)
  const rehearsal = useLessonPreview()
  const [checkResult, setCheckResult] = useState('')
  const [session, setSession] = useState(() => ({
    project:
      block.content.kind === 'studio'
        ? (rehearsal?.workspaces[block.id] ?? block.content.initialProject)
        : undefined,
    revision: rehearsal?.workspaceRevisions?.[block.id] ?? runtimeScope?.context.draftRevision,
    generation: 0,
  }))
  const outdated = session.revision !== runtimeScope?.context.draftRevision
  if (block.content.kind === 'studio')
    return (
      <div className="space-y-3">
        {outdated && (
          <div role="alert" className="space-y-2 rounded-lg border border-border p-3 text-sm">
            <p>
              O rascunho da aula mudou. Seu projeto anterior continua abaixo, com a execução
              pausada. Baixe uma cópia antes de abrir a versão atual, se quiser guardá-lo.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={async () => {
                  const project = studio.current?.getProject() ?? session.project
                  if (!project) return
                  const { downloadProjectAsJSON } = await import('@sistemazero/studio')
                  downloadProjectAsJSON(project)
                }}
              >
                Guardar projeto anterior
              </Button>
              <Button
                onClick={() => {
                  if (block.content.kind !== 'studio') return
                  const project = block.content.initialProject
                  setSession({
                    project,
                    revision: runtimeScope?.context.draftRevision,
                    generation: session.generation + 1,
                  })
                  setCheckResult('')
                  if (project)
                    rehearsal?.onWorkspaceChange(
                      block.id,
                      project,
                      runtimeScope?.context.draftRevision,
                    )
                }}
              >
                Abrir rascunho atual
              </Button>
            </div>
          </div>
        )}
        <StudioEmbed
          key={session.generation}
          runtimeScope={outdated ? undefined : runtimeScope}
          editingAccess={outdated ? 'observer' : 'author'}
          handleRef={studio}
          initialProject={session.project}
          onChange={
            rehearsal
              ? (project) => rehearsal.onWorkspaceChange(block.id, project, session.revision)
              : undefined
          }
          features={{ ai: false, export: false }}
          lessonConfig={{
            level: block.content.level,
            allowedModes: block.content.allowedModes,
            allowBlocks: block.content.allowBlocks,
            allowCategories: block.content.allowCategories,
            allowLevelReveal: block.content.allowLevelReveal,
            pythonLevel: block.content.pythonLevel,
          }}
        />
        {rehearsal && (
          <>
            <Button
              variant="outline"
              disabled={outdated}
              onClick={async () => {
                try {
                  setCheckResult(
                    await rehearsal.onProjectCheck(block.id, studio.current?.getProject()),
                  )
                } catch (error) {
                  setCheckResult(
                    error instanceof Error ? error.message : 'Não foi possível conferir o projeto.',
                  )
                }
              }}
            >
              Conferir estrutura no ensaio
            </Button>
            <p role="status" className="whitespace-pre-line text-sm">
              {checkResult}
            </p>
          </>
        )}
      </div>
    )
  if (block.content.kind === 'pinta') {
    const model = PintaLessonModelSchema.safeParse(block.content.initialAsset)
    if (model.success)
      return (
        <PintaEmbed
          initialModel={model.data}
          modelURL={
            '/api/members/lessons/' +
            encodeURIComponent(lessonId) +
            '/draft/pinta-model?blockId=' +
            encodeURIComponent(block.id)
          }
          handleRef={pinta}
          allowTools={block.content.allowTools}
          features={{ resize: false, export: false }}
        />
      )
    const asset = sanitizePintaAsset(block.content.initialAsset)
    return asset ? (
      <PintaEmbed
        initialAsset={asset}
        handleRef={pinta}
        allowTools={block.content.allowTools}
        features={{ resize: false, export: false }}
      />
    ) : (
      <p>Configure o desenho inicial para abrir a prévia.</p>
    )
  }
  return null
}
/**
 * ⚠️ O item de ARQUIVO guarda só o id do anexo — quem preenche rótulo, tipo e tamanho é o
 * `toLessonDetailView` do members, e a prévia não passa por lá. Sem esta resolução a autora veria
 * uma linha SEM NOME justo na tela em que ela confere se subiu o arquivo certo. É um espelho da
 * projeção do servidor, e só dela: o `url` do anexo continua fora do que o componente recebe.
 */
function materiaisResolvidos(anexos: Map<string, AttachmentView>) {
  return (block: LessonBlockView): LessonBlockView => {
    const content = block.content as { kind?: string; items?: MaterialItem[] } | null
    if (content?.kind !== 'materials' || !Array.isArray(content.items)) return block
    return {
      ...block,
      content: {
        ...content,
        items: content.items.flatMap((item): MaterialItem[] => {
          if (item.kind !== 'file') return [item]
          const anexo = anexos.get(item.attachmentId)
          if (!anexo) return []
          return [
            {
              ...item,
              label: item.label?.trim() || anexo.label,
              fileType: anexo.fileType,
              sizeBytes: anexo.sizeBytes,
            },
          ]
        }),
      },
    }
  }
}

export function LessonStructureEditor(
  props: SectionAuthoringProps & {
    preview: boolean
    draftRevision?: string
    onPreviewChange: (value: boolean) => void
    /**
     * Plataforma do curso. A prévia e o ensaio precisam montar a aula como o ALUNO
     * daquele app vai ver: desde 13/09/2026 o kids não tem a barra "O que falta para
     * concluir / Índice da aula" e leva o índice para o cabeçalho da seção, então
     * conferir sempre no layout adulto mostraria uma tela que a criança não tem. O mesmo vale
     * para as PALAVRAS: no kids a prévia e o ensaio falam fase, parte e guia (`KIDS_LESSON_COPY`).
     */
    audience?: CourseAudience
  },
) {
  const { lesson, document, preview, onPreviewChange, audience } = props
  const kids = audience === 'kids'
  const [rehearsalMode, setRehearsalMode] = useState(false)
  const [exampleEditing, setExampleEditing] = useState(false)
  const blocks = new Map(lesson.blocks.map((b) => [b.id, b]))
  const previewLesson: LessonDetailView = {
    id: lesson.id,
    slug: document.slug,
    title: document.title,
    courseSlug: '',
    moduleId: '',
    completed: false,
    estimatedMinutes: document.estimatedMinutes,
    positionSeconds: null,
    sections: document.sections,
    legacyLayout: isLegacyLessonLayout(lesson.id, document.sections),
    blocks: lesson.blocks.map(
      materiaisResolvidos(new Map(lesson.attachments.map((a) => [a.id, a]))),
    ),
    attachments: [],
  }
  const renderPreviewBlocks = (items: LessonBlockView[]) =>
    items.map((item) => {
      const block = blocks.get(item.id)
      if (!block) return null
      if (block.kind === 'studio' || block.kind === 'pinta')
        return (
          <ToolPreview
            key={block.id}
            block={block}
            lessonId={lesson.id}
            runtimeScope={
              props.draftRevision
                ? {
                    userId: props.authorId,
                    context: {
                      kind: 'authoring',
                      lessonId: lesson.id,
                      draftRevision: props.draftRevision,
                      blockId: block.id,
                      purpose: 'rehearsal',
                    },
                  }
                : undefined
            }
          />
        )
      if (block.content.kind === 'pensa')
        return <PensaActivityCard key={block.id} block={block.content} />
      if (block.content.kind === 'molda')
        return <MoldaActivityCard key={block.id} block={block.content} />
      if (block.content.kind === 'video' && !block.content.src)
        return (
          <p key={block.id} className="rounded-xl border border-dashed border-border p-5">
            Vídeo planejado:{' '}
            {document.plannedVideos.find((v) => v.blockId === block.id)?.instructions}
          </p>
        )
      return <LessonBlocks key={item.id} blocks={[item]} />
    })
  return (
    <section className="space-y-5">
      {props.area === 'sections' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Percurso da aula</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Monte cada parte no seu ritmo. Explorações e trechos de criação podem se alternar
              livremente.
            </p>
          </div>
          <Button
            variant="outline"
            disabled={exampleEditing}
            onClick={() => onPreviewChange(!preview)}
          >
            {preview ? 'Voltar à edição' : 'Prévia do rascunho'}
          </Button>
        </div>
      )}
      {preview && !exampleEditing && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Modo da prévia">
            <Button
              variant={!rehearsalMode ? 'default' : 'outline'}
              aria-pressed={!rehearsalMode}
              onClick={() => setRehearsalMode(false)}
            >
              Conferir livremente
            </Button>
            <Button
              variant={rehearsalMode ? 'default' : 'outline'}
              aria-pressed={rehearsalMode}
              onClick={() => setRehearsalMode(true)}
            >
              Ensaiar como aluno
            </Button>
          </div>
          {rehearsalMode ? (
            <LessonRehearsal
              authorId={props.authorId}
              draftRevision={props.draftRevision}
              lesson={previewLesson}
              document={document}
              renderBlocks={renderPreviewBlocks}
              kids={kids}
            />
          ) : (
            <LessonCopyProvider value={kids ? KIDS_LESSON_COPY : ADULT_LESSON_COPY}>
              <LessonSections
                lesson={previewLesson}
                renderBlocks={renderPreviewBlocks}
                kids={kids}
              />
            </LessonCopyProvider>
          )}
        </div>
      )}
      <div hidden={preview}>
        <LessonSectionAuthoring {...props} onExampleEditingChange={setExampleEditing} />
      </div>
    </section>
  )
}
