import { createHash } from 'node:crypto'
import {
  isLegacyMaterialLesson,
  isVideoOnlySection,
  type LessonLearningProgress,
  type LessonSection,
  lessonCompletionRequirements,
  PLATFORM_ACTION_LABELS,
  type ProjectObjectiveResult,
  type playbackLessonStructure,
  requiredProjectChecks,
  type SectionPendingItem,
  type SectionProgressRecord,
  type SectionProgressView,
  type SectionStep,
  sectionCompletionIssues,
  sectionProgressView,
  submissionFreshness,
  submissionUpToDateWorkspace,
} from '@sistemazero/core/learning'
import type { LessonWithContent } from '../course/course'
import type { QuizAttemptSummary } from '../course/quiz'
import type { CreationDraftState } from '../creations/creation'
import type { StudioSubmissionState } from '../ports/studio-submission-repository.port'
import { stableJson } from '../shared/stable-json'

/**
 * Quando uma parte com o critério "envio em dia" pode virar CONCLUÍDA de verdade (gravada).
 *
 * ⚠️ A parte concluída fica congelada, e a leitura grava em qualquer chamada (até no progresso do
 * vídeo). Se a parte marcada fosse gravada numa leitura qualquer, a última alteração da criança,
 * ainda na fila do navegador, nunca pediria o reenvio. Por isso ela só é gravada ao AVANÇAR
 * (`before`: as partes antes da que a criança abre) ou ao concluir a fase (`all`), e o player manda
 * o rascunho para a conta logo antes. Numa leitura passiva ela aparece concluída na tela (o botão
 * de seguir acende), e nada depois dela é gravado.
 */
export type SectionSettle = 'all' | { before: string }
export type SectionProgressStructure = ReturnType<typeof playbackLessonStructure>

export function accessibleSectionBlockIds(
  structure: SectionProgressStructure,
  state: SectionProgressView,
) {
  const ids = new Set<string>()
  for (const section of structure.sections) {
    if (!state.sections.some((item) => item.id === section.id && item.status !== 'locked')) continue
    for (const id of section.blockIds) ids.add(id)
    if (section.workspaceBlockId) ids.add(section.workspaceBlockId)
  }
  return ids
}

export function sectionNeedsCertificate(
  structure: SectionProgressStructure,
  lesson: LessonWithContent,
) {
  return structure.sections.some((section) =>
    section.completion?.blockIds.some((id) =>
      lesson.blocks.some((block) => block.id === id && block.kind === 'certificate'),
    ),
  )
}

function completedSectionIds(
  structure: SectionProgressStructure,
  records: readonly SectionProgressRecord[],
) {
  return new Set(
    structure.legacyLayout
      ? []
      : records.filter((record) => record.completedAt).map((record) => record.sectionId),
  )
}

export function sectionProgressRevision(
  section: LessonSection,
  lesson: {
    blocks: readonly { id: string; contentRevision?: string }[]
  },
) {
  return createHash('md5')
    .update(
      stableJson({
        completion: completionWithoutSkills(section.completion),
        blocks: lesson.blocks
          .filter((b) => section.blockIds.includes(b.id) || b.id === section.workspaceBlockId)
          .map((b) => [b.id, b.contentRevision]),
      }),
    )
    .digest('hex')
}

export function sectionDraftWorkspaces(
  structure: SectionProgressStructure,
  lesson: LessonWithContent,
  records: readonly SectionProgressRecord[],
) {
  const completed = completedSectionIds(structure, records)
  return new Map(
    structure.sections.flatMap((section) => {
      if (!section.completion?.submissionUpToDate || completed.has(section.id)) return []
      const workspace = submissionUpToDateWorkspace(structure.sections, lesson.blocks, section.id)
      return workspace ? [[section.id, workspace] as const] : []
    }),
  )
}

export interface CalculateSectionProgressInput {
  lesson: LessonWithContent
  structure: SectionProgressStructure
  lessonCompleted: boolean
  records: readonly SectionProgressRecord[]
  learning: LessonLearningProgress
  quizzes: ReadonlyMap<string, QuizAttemptSummary>
  submissions: ReadonlyMap<string, StudioSubmissionState>
  certificateIssued: boolean
  drafts: ReadonlyMap<string, CreationDraftState>
  freeOrder: boolean
  /**
   * Partes desta aula que a professora abriu num encontro ao vivo com a criança admitida na sala
   * (instrução mediada, Etapa 4): o vídeo delas não exige segundos assistidos.
   */
  mediatedSectionIds?: ReadonlySet<string>
  settle?: SectionSettle
  now: Date
}

/** One calculation shared by execution paths; no reads, writes, ownership or license inference. */
export function calculateSectionProgress(input: CalculateSectionProgressInput): {
  view: SectionProgressView
  newlyComplete: SectionProgressRecord[]
} {
  const {
    lesson,
    structure,
    lessonCompleted,
    records,
    learning,
    quizzes,
    submissions,
    certificateIssued,
    drafts,
    freeOrder,
    settle,
    now,
  } = input
  const completed = completedSectionIds(structure, records)
  // A memória da lista: o último resultado de cada objetivo, só o da revisão atual da parte
  // (mudou a regra ou um bloco da parte, o resultado guardado era de outra pergunta).
  const objectiveResults = new Map<string, ProjectObjectiveResult[]>()
  for (const section of structure.sections) {
    const saved = records.find(
      (r) => r.sectionId === section.id && r.revision === sectionProgressRevision(section, lesson),
    )
    if (saved?.objectiveResults?.length) objectiveResults.set(section.id, saved.objectiveResults)
  }
  if (lessonCompleted) {
    return {
      view: sectionProgressView(
        structure.revision,
        structure.sections,
        new Set(structure.sections.map((section) => section.id)),
        new Map(),
        { objectiveResults },
      ),
      newlyComplete: [],
    }
  }
  const issues = structure.legacyLayout
    ? []
    : sectionCompletionIssues(structure.sections, lesson.blocks)
  const upToDateWorkspaces = sectionDraftWorkspaces(structure, lesson, records)
  const settleBefore =
    settle === 'all'
      ? structure.sections.length
      : settle
        ? structure.sections.findIndex((s) => s.id === settle.before)
        : -1
  const pending = new Map<string, SectionPendingItem[]>()
  const steps = new Map<string, SectionStep[]>()
  const newlyComplete: SectionProgressRecord[] = []
  let reachable = true
  // Depois de uma parte "envio em dia" que fechou só na tela, nada mais é gravado nesta leitura.
  let persist = true
  for (const [index, section] of structure.sections.entries()) {
    if (completed.has(section.id)) continue
    const revision = sectionProgressRevision(section, lesson)
    const criteria = section.completion
    const blocks = lesson.blocks
      .filter((b) => section.blockIds.includes(b.id) && criteria?.blockIds.includes(b.id))
      .map((b) => ({
        ...b,
        blockRevision: b.contentRevision,
        content:
          !structure.legacyLayout &&
          b.content.kind === 'interactive' &&
          criteria?.blockIds.includes(b.id)
            ? { ...b.content, required: true }
            : b.content,
        quizState: { passed: quizzes.get(b.id)?.everPassed ?? false },
        studioState: { submitted: submissions.has(b.id) },
        pintaState: { submitted: submissions.has(b.id) },
        moldaState: { submitted: submissions.has(b.id) },
        pensaState: { submitted: submissions.has(b.id) },
        certificateState: { issued: certificateIssued },
      }))
    const requirements = lessonCompletionRequirements({
      completed: false,
      blocks,
      learningProgress: learning,
      videoBlockIds: structure.legacyLayout
        ? isVideoOnlySection(section, lesson.blocks)
          ? criteria?.blockIds
          : []
        : criteria?.blockIds.filter((id) =>
            lesson.blocks.some((block) => block.id === id && block.kind === 'video'),
          ),
      mediatedBlockIds: input.mediatedSectionIds?.has(section.id) ? section.blockIds : [],
      materialItems: criteria?.materialItems,
      materialBlockIds:
        (structure.legacyLayout && isLegacyMaterialLesson(lesson.blocks)) ||
        (!structure.legacyLayout && section.intent === 'material')
          ? criteria?.blockIds
          : [],
    })
    const missing: SectionPendingItem[] = requirements
      .filter((r) => !r.complete)
      .map((r) => ({ kind: r.reason, text: r.action }))
    // Os mesmos pedidos, feitos ou não, na ordem de fazer: o envio é sempre o último passo.
    const doing: SectionStep[] = []
    const sending: SectionStep[] = []
    for (const r of requirements)
      (r.reason.endsWith('_NOT_SUBMITTED') ? sending : doing).push({
        kind: r.reason,
        text: r.action,
        done: r.complete,
        blockId: r.blockId,
      })
    // ⚠️ Mensagem de AUTORIA (`authoring`): é para o professor; a faixa do rodapé a troca por
    // "Esta parte ainda está sendo preparada" fora do ensaio do admin.
    if (
      !structure.legacyLayout &&
      (!criteria ||
        (!criteria.blockIds.length &&
          !requiredProjectChecks(criteria.projectChecks ?? []).length &&
          !criteria.platformAction &&
          !criteria.submissionUpToDate))
    )
      missing.push({
        kind: 'authoring',
        text: 'A verificação desta seção precisa ser configurada pelo professor.',
      })
    if (criteria?.platformAction) {
      const action: SectionPendingItem = {
        kind: 'platform-action',
        // Os rótulos das ações são infinitivos ("Personalizar o avatar"): a frase os leva sem
        // conjugar, e o botão citado é o do `SectionPlatformAction` do member-shell.
        text: `Depois de ${minuscula(PLATFORM_ACTION_LABELS[criteria.platformAction])}, toque em "Verificar minha ação"`,
      }
      missing.push(action)
      doing.push({ ...action, done: false })
    }
    // Só os OBRIGATÓRIOS trancam: uma parte só com desafios extras (mais outro critério, como
    // um quiz) fecharia nunca, porque sem obrigatório a verificação nunca "passa".
    if (requiredProjectChecks(criteria?.projectChecks ?? []).length) {
      const check: SectionPendingItem = {
        kind: 'project-check',
        text: 'Cumpra os objetivos e verifique o seu projeto',
      }
      const done = records.some(
        (r) => r.sectionId === section.id && r.revision === revision && r.projectPassed,
      )
      if (!done) missing.push(check)
      doing.push({ ...check, done })
    }
    const workspace = upToDateWorkspaces.get(section.id)
    if (workspace) {
      const sent = submissions.get(workspace.blockId)
      const freshness = submissionFreshness({
        submission: sent
          ? { fingerprint: sent.contentFingerprint ?? null, submittedAt: sent.submittedAt }
          : null,
        draft: drafts.get(workspace.blockId) ?? null,
      })
      const trabalho =
        workspace.kind === 'studio'
          ? 'projeto'
          : workspace.kind === 'molda'
            ? 'modelo 3D'
            : workspace.kind === 'pensa'
              ? 'quadro'
              : 'desenho'
      const send: SectionPendingItem =
        freshness === 'outdated'
          ? {
              kind: 'submission-outdated',
              text: `Você mudou o ${trabalho} depois de enviar. Envie de novo`,
            }
          : {
              kind:
                workspace.kind === 'studio'
                  ? 'STUDIO_GATE_NOT_SUBMITTED'
                  : workspace.kind === 'molda'
                    ? 'MOLDA_GATE_NOT_SUBMITTED'
                    : workspace.kind === 'pensa'
                      ? 'PENSA_GATE_NOT_SUBMITTED'
                      : 'PINTA_GATE_NOT_SUBMITTED',
              text: `Envie seu ${trabalho} para o professor`,
            }
      const done = freshness === 'fresh'
      if (!done) missing.push(send)
      // O mesmo editor pode já ter pedido o envio como bloco da parte: o passo é um só.
      const same = sending.findIndex((step) => step.blockId === workspace.blockId)
      sending.splice(same < 0 ? sending.length : same, same < 0 ? 0 : 1, {
        ...send,
        done,
        blockId: workspace.blockId,
      })
    }
    missing.push(
      ...issues
        .filter((i) => i.sectionId === section.id)
        .map((i) => ({ kind: 'authoring' as const, text: i.message })),
    )
    pending.set(section.id, missing)
    steps.set(section.id, [...doing, ...sending])
    if (reachable && !missing.length) {
      completed.add(section.id)
      const settles = !workspace || index < settleBefore
      if (persist && settles)
        newlyComplete.push({
          sectionId: section.id,
          revision,
          completedAt: now.toISOString(),
          projectPassed: requiredProjectChecks(criteria?.projectChecks ?? []).length > 0,
        })
      if (!settles) persist = false
    } else if (!freeOrder) reachable = false
  }
  return {
    view: sectionProgressView(structure.revision, structure.sections, completed, pending, {
      freeOrder,
      objectiveResults,
      steps,
    }),
    newlyComplete,
  }
}

/** "Personalizar o avatar" → "personalizar o avatar", para entrar no meio da frase. */
function minuscula(texto: string) {
  return texto.charAt(0).toLowerCase() + texto.slice(1)
}

/**
 * A revisão da parte não depende das habilidades dos objetivos (Mapa de habilidades, lote 5 de
 * Famílias e Escolas): marcar o que um objetivo pratica não pode zerar o resultado guardado de quem já
 * verificou. Sem a marcação, o objeto é o mesmo de antes (a revisão não muda).
 */
function completionWithoutSkills(completion: LessonSection['completion']) {
  if (!completion?.projectChecks?.some((check) => 'skills' in check)) return completion
  return {
    ...completion,
    projectChecks: completion.projectChecks.map((check) => {
      if (!('skills' in check)) return check
      const { skills: _skills, ...rest } = check
      return rest
    }),
  }
}
