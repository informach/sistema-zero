import type { LessonLearningProgress, LessonSection, SectionProgressView } from './index'
import { VIDEO_WATCH_THRESHOLD, videoWatchedFraction } from './video-watch'

export type LessonRequirementReason =
  | 'SECTION_GATE_INCOMPLETE'
  | 'LEARNING_GATE_INCOMPLETE'
  | 'QUIZ_GATE_NOT_PASSED'
  | 'STUDIO_GATE_NOT_SUBMITTED'
  | 'PINTA_GATE_NOT_SUBMITTED'
  | 'MOLDA_GATE_NOT_SUBMITTED'
  | 'PENSA_GATE_NOT_SUBMITTED'
  | 'CERTIFICATE_GATE_NOT_ISSUED'
  | 'LESSON_COMING_SOON'
  | 'VIDEO_GATE_NOT_WATCHED'
  | 'MATERIAL_GATE_NOT_ACCESSED'
export interface LessonRequirement {
  blockId: string
  sectionId: string | null
  title: string
  complete: boolean
  action: string
  reason: LessonRequirementReason
}
interface RequirementBlock {
  id: string
  kind: string
  content: unknown
  blockRevision?: string
  quizState?: { passed: boolean } | null
  studioState?: { submitted: boolean } | null
  pintaState?: { submitted: boolean } | null
  moldaState?: { submitted: boolean } | null
  pensaState?: { submitted: boolean } | null
  certificateState?: { issued: boolean } | null
}
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Shared by the server's completion command and the lesson UI. No answer keys are needed.
 *
 * ⚠️ As `action` são a voz da CRIANÇA (decisão dela, 30/09/2026): frases curtas no imperativo, sem
 * ponto final (viram uma pílula na faixa do rodapé), sem "90%"/"nota mínima" na frente. Valem
 * também na comunidade adulta.
 */
export function lessonCompletionRequirements(input: {
  blocks: RequirementBlock[]
  sections?: Pick<LessonSection, 'id' | 'title' | 'blockIds'>[]
  learningProgress?: LessonLearningProgress
  completed: boolean
  sectionProgress?: SectionProgressView
  /** Vídeos selecionados como critério da parte. */
  videoBlockIds?: string[]
  /**
   * Vídeos cuja explicação foi MEDIADA pela professora num encontro ao vivo (a parte aberta por
   * ela com a criança na sala; proposta Família, Etapa 4, decisão preservada 4). Só substitui a
   * trava de vídeo: nunca quiz, construção ou objetivo, e nunca inventa segundos assistidos.
   */
  mediatedBlockIds?: string[]
  materialBlockIds?: string[]
  materialItems?: { blockId: string; itemIds: string[] }[]
}): LessonRequirement[] {
  if (input.sectionProgress)
    return input.sectionProgress.sections.map((s) => ({
      blockId: s.id,
      sectionId: s.id,
      title: s.title,
      complete: input.completed || s.status === 'completed',
      // ⚠️ As frases não têm mais ponto final (viram pílula no rodapé): o separador é nosso.
      action: s.pending.join(' · '),
      reason: 'SECTION_GATE_INCOMPLETE',
    }))
  const requirements: LessonRequirement[] = []
  const comingSoon = input.blocks.find((b) => b.kind === 'coming_soon')
  for (const block of comingSoon ? [comingSoon] : input.blocks) {
    if (!record(block.content)) continue
    const content = block.content
    const section = input.sections?.find((s) => s.blockIds.includes(block.id))
    const add = (
      reason: LessonRequirementReason,
      action: string,
      complete: boolean,
      fallback: string,
    ) => {
      requirements.push({
        blockId: block.id,
        sectionId: section?.id ?? null,
        title:
          typeof content.title === 'string' && content.title.trim()
            ? content.title
            : (section?.title ?? fallback),
        reason,
        action,
        complete: input.completed || complete,
      })
    }
    switch (block.kind) {
      case 'materials': {
        const selected = input.materialItems?.find((entry) => entry.blockId === block.id)?.itemIds
        if (!selected?.length) break
        const saved = input.learningProgress?.blocks.find(
          (p) => p.blockId === block.id && p.revision === block.blockRevision,
        )
        const downloaded = Array.isArray(saved?.answers.downloadedMaterialItemIds)
          ? saved.answers.downloadedMaterialItemIds
          : []
        const done = selected.filter((id) => downloaded.includes(id)).length
        add(
          'MATERIAL_GATE_NOT_ACCESSED',
          `Baixe os arquivos obrigatórios (${done} de ${selected.length})`,
          done === selected.length,
          'Materiais da aula',
        )
        break
      }
      case 'ebook': {
        if (!input.materialBlockIds?.includes(block.id)) break
        const saved = input.learningProgress?.blocks.find(
          (p) => p.blockId === block.id && p.revision === block.blockRevision,
        )
        add(
          'MATERIAL_GATE_NOT_ACCESSED',
          'Abra o livro',
          // `downloaded` vem de quem baixou pelo bloco antes de 19/10/2026 (o botão saiu).
          saved?.answers.materialAccess === 'opened' ||
            saved?.answers.materialAccess === 'downloaded',
          'Material da aula',
        )
        break
      }
      case 'video': {
        if (!input.videoBlockIds?.includes(block.id)) break
        if (input.mediatedBlockIds?.includes(block.id)) {
          add(
            'VIDEO_GATE_NOT_WATCHED',
            'Explicação feita pela professora no encontro',
            true,
            'Vídeo da aula',
          )
          break
        }
        const saved = input.learningProgress?.blocks.find(
          (p) => p.blockId === block.id && p.revision === block.blockRevision,
        )
        const fraction = videoWatchedFraction(saved?.answers ?? {})
        add(
          'VIDEO_GATE_NOT_WATCHED',
          `Veja o vídeo até o fim (você já viu ${Math.floor(fraction * 100)}%)`,
          fraction >= VIDEO_WATCH_THRESHOLD,
          'Vídeo da aula',
        )
        break
      }
      case 'coming_soon':
        add('LESSON_COMING_SOON', 'Espere a aula ficar pronta', false, 'Aula em produção')
        break
      case 'interactive':
        if (content.required === true)
          add(
            'LEARNING_GATE_INCOMPLETE',
            record(content.activity) && content.activity.type === 'project-play'
              ? content.activity.completion === 'participation'
                ? 'Jogue o jogo pronto'
                : content.activity.completion === 'targets'
                  ? 'Complete os alvos do jogo'
                  : 'Encontre todos os personagens no jogo'
              : record(content.activity) && content.activity.type === 'faisca-game'
                ? 'Faça você no jogo'
                : 'Termine o experimento',
            Boolean(
              input.learningProgress?.blocks.some(
                (p) =>
                  p.blockId === block.id && p.revision === block.blockRevision && p.result?.passed,
              ),
            ),
            'Descoberta',
          )
        break
      case 'quiz':
        if (
          typeof content.passingScore === 'number' &&
          Array.isArray(content.questions) &&
          content.questions.length > 0
        )
          add(
            'QUIZ_GATE_NOT_PASSED',
            `Passe no quiz (nota mínima ${content.passingScore}%)`,
            block.quizState?.passed === true,
            'Quiz',
          )
        break
      case 'studio':
        // O que o projeto precisa TER é objetivo da parte ("Verificar esta parte"); o bloco só
        // exige o envio. A nota do bloco (`content.activity`) saiu em 18/10/2026.
        if (content.purpose !== 'experiment')
          add(
            'STUDIO_GATE_NOT_SUBMITTED',
            'Envie seu projeto para o professor',
            block.studioState?.submitted === true,
            'Projeto no Estúdio',
          )
        break
      case 'pinta':
        if (content.purpose !== 'experiment')
          add(
            'PINTA_GATE_NOT_SUBMITTED',
            'Envie seu desenho para o professor',
            block.pintaState?.submitted === true,
            'Desenho no Pinta',
          )
        break
      case 'molda':
        if (content.purpose !== 'experiment')
          add(
            'MOLDA_GATE_NOT_SUBMITTED',
            'Envie seu modelo 3D para o professor',
            block.moldaState?.submitted === true,
            'Modelo no Molda',
          )
        break
      case 'pensa':
        if (content.purpose !== 'experiment')
          add(
            'PENSA_GATE_NOT_SUBMITTED',
            'Envie seu quadro para o professor',
            block.pensaState?.submitted === true,
            'Quadro no Pensa',
          )
        break
      case 'conheca':
        // A experiência guiada nunca trava a aula (ver `conheca.ts`).
        break
      case 'certificate':
        add(
          'CERTIFICATE_GATE_NOT_ISSUED',
          'Pegue seu certificado',
          block.certificateState?.issued === true,
          'Certificado',
        )
        break
    }
  }
  return requirements
}
