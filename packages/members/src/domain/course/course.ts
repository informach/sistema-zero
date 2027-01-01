import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseModality } from '@sistemazero/core/course/modality'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type { CourseDestination, CourseOrigin } from './course-distribution'
import type { LessonBlockContent, LessonBlockKind } from './lesson-block'

/**
 * Tipos do conteúdo do curso (árvore Course → Module → Lesson → Block/Attachment).
 * Na Fatia 1 o conteúdo é só LEITURA (entra por seed); a autoria (CRUD admin) é
 * fatia seguinte. Por isso são tipos de leitura, não agregados com invariantes.
 */
export const COURSE_STATUSES = ['draft', 'published', 'archived'] as const
export type CourseStatus = (typeof COURSE_STATUSES)[number]

/**
 * Audiência do curso: a qual PLATAFORMA o curso pertence (`adult` = community,
 * `kids` = community-kids). Governa a vitrine (listagens filtram por audiência)
 * E a chave-mestra: `all_courses` cobre só cursos `adult` — curso kids exige
 * matrícula específica. Equipe interna (chave-mestra VIRTUAL) vê as duas.
 */
export const COURSE_AUDIENCES = ['adult', 'kids'] as const
export type CourseAudience = (typeof COURSE_AUDIENCES)[number]

/**
 * Nível pedagógico (dificuldade) do curso. Default `iniciante`. Definido pelo
 * professor no admin. O NÍVEL DO ALUNO que ele alimentava (o posto da Jornada) saiu nos
 * lotes FK e FC2; a dificuldade segue no catálogo e no retrato dos marcos do ledger.
 *
 * `lenda` é uma categoria À PARTE, FORA da jornada: cursos bônus "de formatura"
 * que aparecem só na trilha da Lenda (kids). NÃO vira degrau (level×track), NÃO
 * conta para o nível, NÃO recebe trava de curso-base. Lote FC1 (07/12/2026): a posição na Jornada
 * (`career_slot`/`journey_role`) saiu do domínio; as colunas ficam no banco como histórico.
 */
export const COURSE_LEVELS = [
  // Degrau de ENTRADA da jornada (14/08): 1 posicao so, o curso que a Faisca faz.
  // Sempre com track `2d` (o unico degrau valido e `primeiros-passos-2d`).
  'primeiros-passos',
  'iniciante',
  'intermediario',
  'avancado',
  'lenda',
] as const
export type CourseLevel = (typeof COURSE_LEVELS)[number]

/**
 * Eixo 2D/3D do curso (ortogonal à dificuldade). O par (level, track) é o DEGRAU
 * pedagógico ("Iniciante 2D" … "Avançado 3D") que alimenta a jornada de 8 níveis.
 * Default `2d` (cursos existentes; o professor re-tagueia os 3D no admin).
 */
export const COURSE_TRACKS = ['2d', '3d'] as const
export type CourseTrack = (typeof COURSE_TRACKS)[number]

/**
 * Status que concedem acesso a quem já tem matrícula: `published` (à venda) ou
 * `archived` (retirado da venda, mas quem comprou mantém o acesso — padrão LMS).
 * `draft` nunca concede acesso. Descoberta/venda usa só `published`; consumo usa isto.
 */
export const ACCESSIBLE_COURSE_STATUSES = ['published', 'archived'] as const

export function isCourseAccessible(status: CourseStatus): boolean {
  return (ACCESSIBLE_COURSE_STATUSES as readonly CourseStatus[]).includes(status)
}

/** Arquivo da Jornada de 2026. A compra dá acesso ao material, nunca à descoberta.
 * Arquivos de outras coleções seguem as regras da própria oferta. */
export function archivedCreatorJourney(
  course: Pick<Course, 'status'> & Partial<Pick<Course, 'metadata'>>,
): boolean {
  return course.status === 'archived' && typeof course.metadata?.archivedJourneyTrackId === 'string'
}

export function previousCourseApp(course: Course) {
  if (
    !archivedCreatorJourney(course) ||
    course.modality !== 'recorded' ||
    course.learner !== 'child'
  )
    return null
  if (course.audience === 'adult' && course.destination === 'familia') return 'familia'
  if (
    course.audience === 'kids' &&
    (course.origin === 'shared_journey' || course.destination === 'kids')
  )
    return 'kids'
  return null
}

export interface Course {
  id: string
  /** Versão de concorrência otimista da autoria; incrementa a cada PATCH do curso. */
  version: number
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  trailBadge?: string | null
  /**
   * Quem apresenta o curso (16/12/2026, migration 0336): o nome das capas ("com Helena") e a foto
   * do cabeçalho do curso na área da família. `null` = sem; opcional para quem monta cursos à mão
   * (ausente = não lido, e a vista não manda o campo).
   */
  presenterName?: string | null
  presenterPhotoUrl?: string | null
  status: CourseStatus
  audience: CourseAudience
  /** Dificuldade do curso (iniciante/intermediário/avançado). Default `iniciante`. */
  level: CourseLevel
  /** Eixo 2D/3D (par com `level` = degrau pedagógico). Default `2d`. */
  track: CourseTrack
  /**
   * Trava sequencial (estilo Duolingo): quando `true`, uma aula só fica acessível
   * depois que TODAS as aulas publicadas anteriores (ordem do curso) estão
   * concluídas. Default LIGADO; desligável por curso no admin.
   */
  sequentialLock: boolean
  /**
   * Vídeo antes da atividade: nas seções com vídeo e atividade, a atividade abre depois que
   * o aluno assiste ao vídeo uma vez. Default DESLIGADO; a autora liga por curso no admin.
   */
  courseTools?: import('@sistemazero/core/course-tools').ToolConfig | null
  videoBeforeActivity: boolean
  /**
   * Carga horária do curso, em HORAS inteiras (1 a 200; padrão 1). Sai no certificado (linha da
   * data) e na validação pública. Conta o tempo de vídeo E o de fazer as atividades. 30/11/2026.
   */
  workloadHours: number
  /**
   * GRAVADO (`recorded`, o de sempre) ou AO VIVO (`live`, 14/10/2026): o ao vivo só existe em
   * Oficinas. Não entra em listagem do aluno, Jornada, chave-mestra nem na base do Zappy;
   * a aula abre pela vaga na turma (ver `CheckAccessService`). Sua conclusão concede os
   * blocos configurados, sem conceder o produto Estúdio Completo.
   */
  modality: CourseModality
  /**
   * Para quem (14/11/2026): `child` (o de sempre) ou `parents` (curso para pais, feito pela
   * conta do responsável na área dos pais). O curso para pais é só Kids e só gravado, fica fora
   * das listagens da criança, da Jornada, da gamificação e da base do Zappy.
   */
  learner: CourseLearner
  /**
   * Jornada única (J4): distribuição explícita (`course-distribution.ts`). Opcional enquanto os
   * leitores não a usam; quem cria curso sem ela recebe o destino pelo público (gatilho da 0250).
   */
  origin?: CourseOrigin
  destination?: CourseDestination | null
  /** Extras livres (ex.: `salesPageUrl` — URL da página de vendas no funil). */
  metadata: Record<string, unknown> | null
  /**
   * Primeira ida ao ar (14/12/2026, migration 0332). Gravada pelo repositório na primeira vez
   * que o curso fica `published` e nunca mais trocada. Opcional para quem monta cursos à mão.
   */
  publishedAt?: Date | null
  /**
   * Marcações por faixa (T5), lidas para as listas de quem aprende (o Início Kids filtra os
   * "Últimos lançamentos" pela faixa). Só a rota `band-markings` grava; aqui é só leitura.
   */
  ageBand?: AgeBand | null
  allAges?: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Module {
  id: string
  courseId: string
  title: string
  summary: string | null
  animation?: ModuleAnimation | null
  sortOrder: number
}

export interface Lesson {
  id: string
  moduleId: string
  courseId: string
  slug: string
  title: string
  sortOrder: number
  estimatedMinutes: number | null
  /** Aula rascunho (`false`) é invisível ao aluno; só o admin a vê/edita. */
  isPublished: boolean
}

export interface LessonBlock {
  id: string
  lessonId: string
  kind: LessonBlockKind
  sortOrder: number
  content: LessonBlockContent
  /** Presente nas leituras persistidas; fixtures legadas de domínio podem omiti-lo. */
  contentRevision?: string
}

export interface LessonAttachment {
  id: string
  lessonId: string
  label: string
  url: string
  fileType: string | null
  sizeBytes: number | null
  sortOrder: number
  zappyStudentNotebook: boolean
}

/** Módulo com suas aulas (resumidas, sem o conteúdo dos blocos) — detalhe do curso. */
export interface ModuleWithLessons extends Module {
  lessons: Lesson[]
}

/** Aula com o conteúdo completo (blocos ordenados + anexos) — usada no detalhe da aula. */
export interface LessonWithContent extends Lesson {
  blocks: LessonBlock[]
  attachments: LessonAttachment[]
}

/** As linhas de "Situações e mudanças": aparadas, sem vazias, no máximo 6 de até 120 caracteres. */
export function normalizeSituations(lines: readonly string[] | null | undefined): string[] {
  return (lines ?? [])
    .map((line) => line.trim().slice(0, 120))
    .filter((line) => line.length > 0)
    .slice(0, 6)
}
