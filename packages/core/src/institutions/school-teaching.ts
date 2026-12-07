/**
 * Sistema Zero Escola, lote A3 (05/12/2026): o que quem dá aula lê do Members no app Escola (telas
 * P1, P3, P4, P7 e P9). Só a sessão do app Escola com vínculo de equipe com uma escola chega a
 * estas leituras (`/members/school/*`). É conteúdo de autoria da equipe do Sistema Zero (o mesmo
 * para todas as escolas), mais o progresso da PRÓPRIA conta de quem lê (a Jornada do professor).
 * Nenhuma delas lê dado de aluno.
 *
 * Sem zod e sem nada de servidor: roda no navegador.
 */

import type { CreatorPostLevel } from '../journey/creator-curriculum'
import { isGalleryBlock } from '../learning/gallery-config'

/** Até quantas aulas cabem num pedido do cartão da aula (`POST /members/school/lessons`). */
export const SCHOOL_TEACHING_LESSONS_MAX = 20

/** Uma referência da BNCC da aula, como o Admin cadastrou (E6). */
export interface SchoolTeachingRefView {
  code: string
  text: string
}

/** Uma aula do curso da Jornada no mapa do professor (P4). */
export interface SchoolJourneyLessonView {
  lessonId: string
  title: string
  /** A posição da aula no curso (1, 2, 3...), a mesma do "aula 3" da atividade. */
  number: number
  minutes: number | null
  /** Quando a conta de quem lê concluiu a aula (a Jornada do professor), ou `null`. */
  completedAt: string | null
}

/** Os cursos de cada posto que o mapa mostra: os da trilha (2D e 3D) e a missão. */
export const SCHOOL_JOURNEY_COURSE_ROLES = ['base2d', 'base3d', 'mission'] as const
export type SchoolJourneyCourseRole = (typeof SCHOOL_JOURNEY_COURSE_ROLES)[number]

export interface SchoolJourneyCourseView {
  role: SchoolJourneyCourseRole
  courseId: string
  slug: string
  title: string
  lessons: SchoolJourneyLessonView[]
}

/** O posto aberto no mapa (P4). */
export interface SchoolJourneyStageView {
  level: CreatorPostLevel
  title: string
  genre: string | null
  goal: string | null
  courses: SchoolJourneyCourseView[]
}

/**
 * `GET /members/school/journey?level=`: os postos do currículo publicado (as abas) e o posto pedido
 * (sem `level`, o primeiro). Os ids são os canônicos da Jornada compartilhada: são os que a escola
 * atribui (a atividade `jornada_aula`).
 */
export interface SchoolJourneyView {
  stages: { level: CreatorPostLevel; title: string }[]
  stage: SchoolJourneyStageView | null
}

/**
 * `POST /members/school/lessons` `{lessonIds}`: o cartão de cada aula da Jornada (P4 "Ver aula", P1
 * "Antes da aula de hoje" e P7). C2: o tablet usa o player comum e a regra real da aula decide.
 * `tabletCompletion: false` só quando a aula pede o que a sessão do crachá não alcança (o envio do
 * desenho do Pinta, a entrega pela galeria, o certificado, um material para baixar ou uma ação na
 * plataforma): no tablet a criança faz as outras partes, e a conclusão fica para casa.
 */
export interface SchoolLessonCardView {
  lessonId: string
  courseId: string
  courseSlug: string
  courseTitle: string
  title: string
  number: number
  minutes: number | null
  refs: SchoolTeachingRefView[]
  completedAt: string | null
  tabletCompletion: boolean
  /**
   * C3: a mesma régua para o aluno que entrou no tablet com o perfil da família (o resgate
   * `link_existing`). O Estúdio, o Pinta e o Molda da aula não guardam no tablet para esse perfil
   * (a fonte das criações dele segue na conta), então a entrega obrigatória de um deles também fecha.
   */
  familyProfileTabletCompletion: boolean
}

/** Uma atividade da Biblioteca Escolar no catálogo do professor (P3), da revisão publicada. */
export interface SchoolLibraryActivityView {
  activityId: string
  revisionId: string
  title: string
  description: string
  /** O tempo da versão mais curta, em minutos. */
  minutes: number
  /** Os aparelhos em que alguma versão funciona (`tablet`, `computer`...). */
  devices: string[]
  /** O que o aluno faz (as instruções de começo). */
  startingInstructions: string
  /** Como saber se praticou (o procedimento do teste do jogo). */
  playtest: string[]
  /** Os apoios das versões, sem repetir. */
  supports: string[]
  /** Os códigos das referências curriculares (BNCC). */
  curricularCodes: string[]
}

/** `GET /members/school/library`: a Biblioteca Escolar publicada (ou `null`) e as atividades. */
export interface SchoolLibraryView {
  library: { id: string; title: string; description: string | null } | null
  activities: SchoolLibraryActivityView[]
}

/** Uma trilha da formação: curso específico do Escola, com as aulas e o progresso de quem lê. */
export interface SchoolFormationCourseView {
  courseId: string
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  lessons: { lessonId: string; title: string; completedAt: string | null }[]
}

/** `GET /members/school/formation`: as trilhas da formação publicadas (destino `escola`). */
export interface SchoolFormationView {
  courses: SchoolFormationCourseView[]
}

/**
 * C2 (Sistema Zero Escola): o tablet da escola usa o player comum, com os mesmos gravadores e
 * critérios da família (quiz, partes, objetivos, vídeo assistido, Estúdio, Pinta e Molda pela
 * entrega da aula). A trava genérica do E6 ("tem editor, não conclui") saiu: a regra real de cada
 * aula decide, e o que ela pede e não foi feito continua recusado no Members.
 *
 * `false` só quando a aula depende de um caminho que a sessão do crachá não alcança:
 * - o certificado (emitir pede o nome da conta; a borda não abre ao crachá);
 * - o "em breve" (ninguém conclui);
 * - a entrega pela galeria obrigatória que não tem o que escolher (D3, abaixo);
 * - a parte com ação na plataforma (avatar, tema, quarto) ou com material para baixar (o download
 *   do material não abre ao crachá).
 *
 * C2b: o projeto Python do Estúdio e o desenho do Pinta entregue na aula (do objeto canônico do C1)
 * não fecham mais a conclusão. O Pinta de experimento ou de arte para o Estúdio nunca fecha: só uma
 * entrega obrigatória (`purpose` diferente de `experiment` e listada no critério de uma parte)
 * pode fechar.
 *
 * D3: a galeria da aula no tablet escolhe entre os trabalhos DESTA aula (os rascunhos canônicos dos
 * editores da mesma ferramenta, `schoolLessonGalleryWorks`), nunca as criações livres. A galeria
 * obrigatória só fecha quando não há como escolher: a aula tem menos editores dessa ferramenta do
 * que o mínimo da galeria, ou os rascunhos da aula não guardam no tablet (`lessonDrafts: 'closed'`).
 *
 * É o `tabletCompletion` do cartão do professor (A3), da leitura da aula do crachá e do aviso da
 * atividade no tablet (K3).
 */
const SCHOOL_TABLET_CLOSED_BLOCKS: ReadonlySet<string> = new Set(['certificate', 'coming_soon'])

type TabletBlock = { id?: string; kind?: string; content?: unknown }
type TabletSection = {
  intent?: string
  blockIds?: readonly string[]
  completion?: {
    blockIds?: readonly string[]
    materialItems?: readonly unknown[]
    platformAction?: unknown
  } | null
}

/**
 * A entrega obrigatória: não é experimento e está no critério de alguma parte. Sem como saber (o
 * bloco sem id ou nenhuma parte com critério), conta como obrigatória: o tablet não promete
 * concluir o que não sabe.
 */
function requiredDelivery(
  block: TabletBlock,
  content: { purpose?: unknown },
  sections: readonly TabletSection[],
): boolean {
  if (content.purpose === 'experiment') return false
  if (!block.id || !sections.some((section) => section.completion)) return true
  return sections.some((section) => section.completion?.blockIds?.includes(block.id as string))
}

/** Os editores da aula que guardam pelo rascunho canônico do C1 (Estúdio, Pinta e Molda). */
const SCHOOL_TABLET_LESSON_EDITORS: ReadonlySet<string> = new Set(['studio', 'pinta', 'molda'])

/**
 * C3: se o bloco é um editor da aula (Estúdio, Pinta ou Molda) que guarda pelo rascunho do C1. A
 * entrega pela galeria não conta: ela tem a régua própria.
 */
export function isSchoolTabletLessonEditor(block: TabletBlock): boolean {
  const content =
    typeof block.content === 'object' && block.content !== null
      ? (block.content as { kind?: unknown; gallery?: unknown })
      : null
  const kind = typeof content?.kind === 'string' ? content.kind : block.kind
  return Boolean(kind && SCHOOL_TABLET_LESSON_EDITORS.has(kind) && !content?.gallery)
}

function tabletBlockKind(block: TabletBlock): string | undefined {
  const content =
    typeof block.content === 'object' && block.content !== null
      ? (block.content as { kind?: unknown })
      : null
  return typeof content?.kind === 'string' ? content.kind : block.kind
}

/**
 * D3 (Sistema Zero Escola): os blocos DESTA aula cujo trabalho a galeria da escola oferece (no
 * tablet e em casa do perfil que veio da escola): os editores da aula da mesma ferramenta da
 * galeria (Estúdio ou Pinta), fora da galeria. O trabalho de cada um é o rascunho canônico
 * confirmado do bloco (C1 no tablet, C3b em casa), nunca uma criação da ferramenta livre. O Molda
 * não entra: a galeria só recebe Estúdio ou Pinta. A mesma régua serve ao Members (que confere cada
 * escolha) e ao player (que monta a lista).
 */
export function schoolLessonGalleryWorks<Block extends TabletBlock>(
  blocks: readonly Block[],
  tool: 'studio' | 'pinta',
): Block[] {
  return blocks.filter(
    (block) => isSchoolTabletLessonEditor(block) && tabletBlockKind(block) === tool,
  )
}

/**
 * D3: a galeria tem trabalhos da aula para o mínimo que ela pede. Revisão do D3: só a galeria que o
 * Members aceita entregar (`isGalleryBlock`, os mesmos limites; a configuração torta não é
 * alcançável). A galeria de experimento não é obrigatória e nunca chega aqui. A régua é a da
 * estrutura da aula: o cartão da professora não sabe o que cada aluno guardou. Quem diz a cada aluno
 * o que falta é a lista do player (`LessonGalleryWorks`, que só deixa escolher o trabalho guardado
 * que o Members aceita e diz quantos ainda faltam).
 */
function lessonGalleryReachable(blocks: readonly TabletBlock[], content: unknown): boolean {
  if (!isGalleryBlock(content)) return false
  return schoolLessonGalleryWorks(blocks, content.kind).length >= content.gallery.minItems
}

/**
 * `lessonDrafts: 'closed'` (C3): o aluno entrou com o perfil da família (`link_existing`), cuja
 * fonte das criações ainda é a da conta. No tablet o Estúdio, o Pinta e o Molda da aula não guardam
 * nem entregam para esse perfil: a entrega obrigatória de um deles também fecha a conclusão, e a
 * galeria obrigatória também (não há trabalho da aula guardado para escolher).
 */
export function schoolTabletCompletion(
  blocks: readonly TabletBlock[],
  sections: readonly TabletSection[],
  options: { lessonDrafts?: 'open' | 'closed' } = {},
): boolean {
  for (const block of blocks) {
    const content =
      typeof block.content === 'object' && block.content !== null
        ? (block.content as { kind?: unknown; gallery?: unknown; purpose?: unknown })
        : null
    const kind = tabletBlockKind(block)
    if (kind && SCHOOL_TABLET_CLOSED_BLOCKS.has(kind)) return false
    // D3: a galeria obrigatória fecha só sem trabalhos da aula para escolher.
    if (
      content?.gallery &&
      requiredDelivery(block, content, sections) &&
      (options.lessonDrafts === 'closed' || !lessonGalleryReachable(blocks, content))
    )
      return false
    if (
      options.lessonDrafts === 'closed' &&
      content &&
      isSchoolTabletLessonEditor(block) &&
      requiredDelivery(block, content, sections)
    )
      return false
  }
  return !sections.some(
    (section) =>
      section.intent === 'material' ||
      (section.completion?.platformAction ?? undefined) !== undefined ||
      (section.completion?.materialItems?.length ?? 0) > 0,
  )
}
