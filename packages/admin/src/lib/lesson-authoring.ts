import {
  CONHECA_ROTEIROS,
  defaultLessonSection,
  isFinalProjectSection,
  isGalleryBlock,
  type LessonDraftChange,
  type LessonDraftDocument,
  type LessonSection,
  PLATFORM_ACTION_LABELS,
  requiredProjectChecks,
  type SectionCompletion,
  sectionCompletionIssues,
  TEACHER_NOTES_MAX,
} from '@sistemazero/core/learning'
import type { LessonBlockContent } from './types'

/**
 * As "Anotações da professora" de uma parte (curso ao vivo). O texto fica como digitado (aparar a
 * cada tecla comeria o espaço antes da palavra seguinte); vazio ou só espaços TIRA o campo da
 * parte, para não gravar uma anotação em branco que a sala mostraria como vazia.
 */
export function teacherNotesValue(value: string): string | undefined {
  return value.trim() ? value.slice(0, TEACHER_NOTES_MAX) : undefined
}

type Document = LessonDraftDocument<LessonBlockContent>
type Block = Document['blocks'][number]
export type ProjectCopyMode = 'shared' | 'independent'
export interface SectionStarterOptions {
  /** Molda só começa um projeto NOVO: não tem galeria nem ferramenta completa fora da aula. */
  tool: 'studio' | 'pinta' | 'molda' | 'pensa'
  project: 'new' | 'existing' | 'external'
  workspaceBlockId: string
}

export function lessonContentLabel(block: Block): string {
  const c = block.content
  switch (c.kind) {
    case 'interactive':
      return c.title || 'Escolher uma cena'
    case 'dialogue':
      return c.text.split('\n')[0]?.slice(0, 90) || 'Escrever a fala do Zappy'
    case 'rich_text':
      return (
        (c.markdown ?? c.html ?? '')
          .replace(/<[^>]+>/g, '')
          .replace(/^#+\s*/, '')
          .split('\n')[0]
          ?.slice(0, 90) || 'Escrever o texto'
      )
    case 'video':
      return c.src ? 'Vídeo da parte' : 'Vídeo aguardando envio'
    case 'ebook':
      return c.title || 'Passo a passo do projeto'
    case 'studio':
      return isGalleryBlock(c)
        ? 'Projeto enviado pela galeria do Estúdio'
        : c.initialProject?.name || 'Projeto no Estúdio'
    case 'pinta':
      return isGalleryBlock(c) ? 'Desenho enviado pela galeria do Pinta' : 'Desenho no Pinta'
    case 'pensa':
      return c.initialBoard?.title || 'Quadro de ideias no Pensa'
    case 'molda':
      return c.modelName ? `Modelo 3D no Molda (${c.modelName})` : 'Modelo 3D no Molda'
    case 'quiz':
      return `${c.questions.length} pergunta${c.questions.length === 1 ? '' : 's'}`
    case 'image':
      return c.caption || c.alt || 'Imagem da parte'
    case 'audio':
      return 'Áudio da parte'
    case 'embed':
      return 'Conteúdo em HTML'
    case 'certificate':
      return 'Certificado do curso'
    case 'gift':
      return c.title || 'Presente / bolsa'
    case 'purchase':
      return c.title || 'Compra / assinatura'
    case 'coming_soon':
      return c.message || 'Aula em produção'
    case 'materials':
      // ⚠️ O plural de "material" é "materiais", não "materialis": o sufixo cai no `-l`.
      return c.title || `${c.items.length} ${c.items.length === 1 ? 'material' : 'materiais'}`
    case 'conheca':
      return CONHECA_ROTEIROS[c.tema]?.titulo ?? 'Conheça a aula'
  }
}

export function completionBlockLabel(content: LessonBlockContent): string {
  switch (content.kind) {
    case 'video':
      return 'Assistir a 95% do vídeo'
    case 'ebook':
      return 'Abrir o livro'
    case 'materials':
      return 'Baixar arquivos selecionados'
    case 'studio':
    case 'pinta':
    case 'molda':
    case 'pensa':
      return isGalleryBlock(content)
        ? 'Enviar a criação da galeria à equipe'
        : 'Enviar a criação à equipe'
    case 'quiz':
      return `Passar no quiz (${content.passingScore ?? 0}%)`
    case 'interactive':
      if (content.activity.type === 'experimentation') return 'Concluir as descobertas da cena'
      if (content.activity.type === 'faisca-game') return 'Concluir as rodadas do jogo'
      return 'Responder à atividade'
    case 'certificate':
      return 'Emitir o certificado'
    default:
      return 'Concluir a atividade'
  }
}

export function sectionCompletionSummary(
  section: LessonSection,
  blocks: Block[],
  attachments: { id: string; label: string }[] = [],
): string {
  const c = section.completion
  if (!c) return 'Conclusão conforme as regras atuais da aula'
  if (c.platformAction) return PLATFORM_ACTION_LABELS[c.platformAction]
  const labels = c.blockIds.map((id) => {
    const block = blocks.find((b) => b.id === id)
    const content = block?.content
    if (content?.kind === 'materials') {
      const selected = c.materialItems?.find((entry) => entry.blockId === id)?.itemIds ?? []
      const names = selected.flatMap((itemId) => {
        const item = content.items.find((entry) => entry.id === itemId)
        return item?.kind === 'file'
          ? [
              item.label?.trim() ||
                attachments.find((attachment) => attachment.id === item.attachmentId)?.label ||
                'arquivo selecionado',
            ]
          : []
      })
      return names.length ? `Baixar ${names.join(' e ')}` : 'Baixar arquivos selecionados'
    }
    return block ? completionBlockLabel(block.content) : 'Revisar atividade removida'
  })
  let practice = ''
  if (c.projectChecks?.length) {
    const project = blocks.find((b) => b.id === section.workspaceBlockId)
    const where = project ? `em ${lessonContentLabel(project)}` : 'no Estúdio'
    const required = requiredProjectChecks(c.projectChecks).length
    const extra = c.projectChecks.length - required
    const count = (n: number) => `${n} objetivo${n === 1 ? '' : 's'}`
    if (required) labels.push(`Conferir ${count(required)} ${where}`)
    if (extra) practice = ` · Prática opcional ${where} (${count(extra)})`
  }
  if (c.submissionUpToDate) labels.push('Envio em dia')
  return (labels.join(' + ') || 'Falta definir o avanço') + practice
}

export function sectionCompletionCandidates(document: Document, section: LessonSection) {
  return section.blockIds.flatMap((id) => {
    const block = document.blocks.find((b) => b.id === id)
    if (
      !block ||
      ![
        'interactive',
        'quiz',
        'studio',
        'pinta',
        'molda',
        'pensa',
        'ebook',
        'video',
        'materials',
        'certificate',
      ].includes(block.content.kind)
    )
      return []
    const files =
      block.content.kind === 'materials'
        ? block.content.items.flatMap((item) =>
            item.kind === 'file' && item.attachmentId
              ? [
                  {
                    id: item.id,
                    label:
                      document.attachments.find((attachment) => attachment.id === item.attachmentId)
                        ?.label ??
                      item.label ??
                      'Arquivo',
                  },
                ]
              : [],
          )
        : undefined
    const issue = sectionCompletionIssues(
      [
        {
          ...section,
          completion: {
            version: 1,
            blockIds: [id],
            materialItems: files?.length ? [{ blockId: id, itemIds: [files[0]!.id] }] : undefined,
          },
        },
      ],
      document.blocks,
    ).find((i) => i.sectionId === section.id)?.message
    const delivery =
      block.content.kind === 'studio' ||
      block.content.kind === 'pinta' ||
      block.content.kind === 'molda' ||
      block.content.kind === 'pensa'
    return [
      {
        id,
        label: lessonContentLabel(block),
        model: completionBlockLabel(block.content),
        ...(files ? { files } : {}),
        issue:
          delivery && !isFinalProjectSection(document.sections, section.id)
            ? 'Coloque o envio do projeto antes do quiz final, sem partes de criação depois dele.'
            : files && files.length === 0
              ? 'Adicione ao menos um arquivo enviado ao bloco.'
              : issue,
      },
    ]
  })
}

export function suggestedCompletion(
  document: Document,
  section: LessonSection,
): SectionCompletion | null {
  const candidates = sectionCompletionCandidates(document, section).filter((c) => !c.issue)
  // Multiple possibilities need an explicit teacher choice, as do structural project goals.
  return candidates.length === 1 &&
    !candidates[0]?.files &&
    !section.workspaceBlockId &&
    !section.externalTool
    ? { version: 1, blockIds: [candidates[0]!.id] }
    : null
}

export function newAuthoringSection(id = crypto.randomUUID()): LessonSection {
  return { ...defaultLessonSection(id, 'Nova parte', []), completion: { version: 1, blockIds: [] } }
}

/**
 * Only authoring identities are regenerated; media and project-internal connections survive.
 * The copy of a Pinta or Molda block leaves its art slot behind: a slot takes one creation per
 * course, so keeping it would make the course check flag the copy as a repeated slot.
 */
export function copyLessonContent(
  content: LessonBlockContent,
  id = () => crypto.randomUUID(),
): LessonBlockContent {
  const copy = structuredClone(content)
  if (copy.kind === 'studio') {
    if (copy.initialProject) copy.initialProject.id = id()
    delete copy.chain
  } else if (copy.kind === 'pinta') {
    delete copy.chain
    delete copy.artSlot
  } else if (copy.kind === 'molda') {
    delete copy.artSlot
  } else if (copy.kind === 'interactive' || copy.kind === 'quiz') {
    const ids = new Map<string, string>()
    const collect = (value: unknown) => {
      if (!value || typeof value !== 'object') return
      if ('id' in value && typeof value.id === 'string') ids.set(value.id, id())
      for (const child of Object.values(value)) collect(child)
    }
    const remap = (value: unknown): unknown => {
      if (typeof value === 'string') return ids.get(value) ?? value
      if (Array.isArray(value)) return value.map(remap)
      if (value && typeof value === 'object')
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, remap(child)]))
      return value
    }
    collect(copy)
    return remap(copy) as LessonBlockContent
  }
  return copy
}

export function canShareSectionProject(section: LessonSection): boolean {
  return Boolean(section.workspaceBlockId && !section.blockIds.includes(section.workspaceBlockId))
}

/** Keep every existing block assigned after each saved operation, including a moved delivery. */
export function appendLessonSection(
  document: Document,
  section: LessonSection,
  blocks: Block[],
  sourceSections = document.sections,
): LessonDraftChange<LessonBlockContent>[] {
  const existingIds = new Set(document.blocks.map((b) => b.id))
  if (
    document.sections.length >= 60 ||
    document.blocks.length + blocks.filter((b) => !existingIds.has(b.id)).length > 200
  )
    throw new Error(
      'A aula permite até 60 partes e 200 conteúdos. Organize a aula antes de acrescentar esta parte.',
    )
  const moved = new Set(blocks.filter((b) => existingIds.has(b.id)).map((b) => b.id))
  const sections = sourceSections.map((s) => ({
    ...s,
    blockIds: s.blockIds.filter((id) => !moved.has(id)),
  }))
  return [
    {
      type: 'structure',
      sections: [...sections, { ...section, blockIds: [...moved] }],
    },
    ...blocks.map((block) => ({ type: 'block' as const, block, sectionId: section.id })),
    {
      type: 'structure',
      sections: [...sections, { ...section, blockIds: blocks.map((b) => b.id) }],
    },
  ]
}

export function duplicateLessonSection(
  document: Document,
  sectionId: string,
  mode: ProjectCopyMode,
  id = () => crypto.randomUUID(),
): LessonDraftChange<LessonBlockContent>[] {
  const section = document.sections.find((s) => s.id === sectionId)
  if (!section || document.sections.length >= 60) return []
  if (mode === 'shared' && section.workspaceBlockId && !canShareSectionProject(section))
    throw new Error(
      'Esta parte contém o bloco do projeto. Faça uma cópia independente para não perder o envio do projeto.',
    )
  const sectionCopyId = id()
  const sources = [...section.blockIds]
  if (
    mode === 'independent' &&
    section.workspaceBlockId &&
    !sources.includes(section.workspaceBlockId)
  )
    sources.push(section.workspaceBlockId)
  const copies = sources.flatMap((sourceId) => {
    const block = document.blocks.find((b) => b.id === sourceId)
    return block
      ? [{ sourceId, block: { id: id(), content: copyLessonContent(block.content, id) } }]
      : []
  })
  if (document.blocks.length + copies.length > 200)
    throw new Error('A cópia ultrapassaria o limite de 200 conteúdos desta aula.')
  const remap = (value: string) => copies.find((c) => c.sourceId === value)?.block.id ?? value
  const copy: LessonSection = {
    ...structuredClone(section),
    id: sectionCopyId,
    title: `${section.title} (cópia)`.slice(0, 200),
    blockIds: copies.map((c) => c.block.id),
    workspaceBlockId: section.workspaceBlockId
      ? mode === 'shared'
        ? section.workspaceBlockId
        : remap(section.workspaceBlockId)
      : null,
    ...(section.completion
      ? {
          completion: {
            ...structuredClone(section.completion),
            blockIds: section.completion.blockIds.map(remap),
            projectChecks: section.completion.projectChecks?.map((check) => ({
              ...structuredClone(check),
              id: id(),
            })),
          },
        }
      : {}),
  }
  const sections = document.sections.flatMap((s) => (s.id === sectionId ? [s, copy] : [s]))
  // Create the section first, so incremental draft operations always have a valid destination.
  return [
    {
      type: 'structure',
      sections: sections.map((s) => (s.id === copy.id ? { ...copy, blockIds: [] } : s)),
    },
    ...copies.map(({ block }) => ({ type: 'block' as const, block, sectionId: copy.id })),
    { type: 'structure', sections },
    {
      type: 'planned-videos',
      plannedVideos: [
        ...document.plannedVideos,
        ...document.plannedVideos
          .filter((v) => copies.some((c) => c.sourceId === v.blockId))
          .map((v) => ({ ...v, blockId: remap(v.blockId) })),
      ],
    },
  ]
}
