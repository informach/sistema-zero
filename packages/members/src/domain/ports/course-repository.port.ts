import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { ArtSlotFiller } from '../course/art-slot-course'
import type {
  Course,
  CourseAudience,
  CourseLevel,
  CourseTrack,
  Lesson,
  LessonWithContent,
  ModuleWithLessons,
} from '../course/course'
import type { CertificateBlock } from '../course/lesson-block'
import type { AdultJourneyReading } from '../learning/course-enrollment'

/** Leitura da árvore de conteúdo (Fatia 1 = só leitura; autoria é fatia seguinte). */
export interface CourseRepository {
  /** Published lessons containing a showcase, in course order; never returns block payloads. */
  /** Published material lessons; references only, never private PDF locations. */
  listMaterialLessonIds(courseId: string): Promise<string[]>
  listShowcaseLessonIds(courseId: string): Promise<string[]>
  /**
   * A config do bloco de certificado do curso (o da primeira aula publicada que tem um), ou
   * `null`. É a mesma config que o PDF usa: a validação pública lê dela quem ministrou.
   */
  findPublishedCertificateBlock(courseId: string): Promise<CertificateBlock | null>
  findCourseBySlug(slug: string): Promise<Course | null>
  findCourseById(id: string): Promise<Course | null>
  /** Aula sem o conteúdo dos blocos (para checagem de acesso / mark-complete). */
  findLesson(lessonId: string): Promise<Lesson | null>
  /** A aula de um bloco ATIVO (o rascunho da fase chega só com o id do bloco). */
  findBlockLessonId(blockId: string): Promise<string | null>
  /**
   * Cursos GRAVADOS ACESSÍVEIS (published ou archived) por slugs — para montar "meus cursos".
   * Curso AO VIVO nunca volta: ele não se libera por matrícula, só pela vaga na turma.
   */
  /** `learner` padrão `child`: o curso para pais só sai quando pedido explicitamente. */
  findAccessibleCoursesBySlugs(slugs: string[], learner?: CourseLearner): Promise<Course[]>
  /** Cursos por slugs, QUALQUER status (admin: progresso/detalhe inclui draft/archived). */
  findCoursesBySlugs(slugs: string[]): Promise<Course[]>
  /** Cursos por IDS, qualquer status (ficha admin: resolve os cursos com atividade). */
  findCoursesByIds(ids: string[]): Promise<Course[]>
  /**
   * TODOS os cursos GRAVADOS `published` da AUDIÊNCIA (catálogo/descoberta e chave-mestra),
   * ordenados por título. O param é obrigatório: cada vitrine (community/community-kids)
   * decide. Curso AO VIVO fica de fora: ele só aparece em Oficinas.
   */
  /** `learner` padrão `child`: o curso para pais só sai quando pedido explicitamente. */
  listPublishedCourses(audience: CourseAudience, learner?: CourseLearner): Promise<Course[]>
  /**
   * Jornada única (J7): depois da conversão do histórico (uma execução aplicada), a cópia antiga
   * `-adulto` dá lugar ao curso canônico nas leituras do adulto. `aliases`: slug da cópia → slug
   * do canônico (vazio antes da conversão). A vitrine adulta (`listPublishedCourses('adult')`)
   * segue a mesma troca no banco.
   */
  adultJourneyReading(): Promise<AdultJourneyReading>
  /**
   * Existe um curso-base (`careerSlot=1`) PUBLICADO nesta etapa (audiência+nível+
   * eixo)? A trava `foundation-first` só vale quando há base alcançável — senão a
   * etapa inteira (e a jornada) ficaria presa. Usado pelo gate em profundidade.
   */
  hasPublishedFoundationCourse(
    audience: CourseAudience,
    level: CourseLevel,
    track: CourseTrack,
  ): Promise<boolean>
  /**
   * Módulos do curso, cada um com suas aulas resumidas (sem o conteúdo dos blocos).
   * `publishedOnly` filtra aulas rascunho (visão do ALUNO); o admin vê tudo.
   */
  findOutline(courseId: string, opts?: { publishedOnly?: boolean }): Promise<ModuleWithLessons[]>
  /**
   * Outlines de VÁRIOS cursos em lote (módulos + aulas em 2 queries, sem N+1).
   * Mesmo `publishedOnly` do `findOutline`. courseId → módulos com aulas ordenados.
   */
  findOutlinesByCourseIds(
    courseIds: string[],
    opts?: { publishedOnly?: boolean },
  ): Promise<Map<string, ModuleWithLessons[]>>
  /**
   * Aula com blocos ordenados e anexos. Por padrão, o Estúdio já é projetado na
   * origem sem exemplos privados da autoria. Só autoria, publicação e restauração
   * pedem `includePrivateStudioAuthoring: true` explicitamente.
   * `includeAttachments`
   * (default `true`) pode ser `false` p/ leituras que só usam os blocos (ex.: os
   * GETs lazy do Studio) — evita 1 query de anexos descartada; `attachments` volta `[]`.
   */
  findLessonWithContent(
    lessonId: string,
    opts?: { includeAttachments?: boolean; includePrivateStudioAuthoring?: boolean },
  ): Promise<LessonWithContent | null>
  /** Total de aulas do curso, qualquer status (visão de AUTORIA no admin). */
  countLessons(courseId: string): Promise<number>
  /** Total de aulas PUBLICADAS (denominador do progresso do aluno). */
  countPublishedLessons(courseId: string): Promise<number>
  /** Ids das aulas PUBLICADAS do módulo (detecção do baú de fim de unidade). */
  listPublishedLessonIds(moduleId: string): Promise<string[]>
  /**
   * Bloco do `kind` pedido na aula PUBLICADA imediatamente anterior (ordem do curso:
   * `module.sortOrder`, depois `lesson.sortOrder`) que esteja na MESMA cadeia
   * `chain`. Pula aulas avulsas/de outra cadeia/teoria. `null` se é a 1ª da cadeia.
   * Usado pelo carryover do Estúdio e do Pinta (continuar de onde parou).
   *
   * O `kind` faz parte da busca: cadeias de Estúdio e de Pinta são INDEPENDENTES mesmo com o
   * mesmo nome — um bloco de desenho jamais semeia um bloco de código, e vice-versa.
   */
  findPrecedingChainBlock(
    courseId: string,
    lessonId: string,
    chain: string,
    kind: 'studio' | 'pinta',
    /** Studio continuity uses this learner's already-bound chain before current authoring. */
    owner?: { userId: string; accountId: string | null },
  ): Promise<{ blockId: string; lessonId: string } | null>
  /**
   * O desenho (ou modelo 3D) de cada vaga de arte: o bloco de Pinta ou de Molda, em aula
   * PUBLICADA do curso, que preenche cada nome pedido (o primeiro em ordem de curso), com a imagem
   * do jogo que ele substitui e o tipo do arquivo. Nome sem bloco publicado fica fora do mapa.
   */
  findArtSlotFillers(
    courseId: string,
    names: readonly string[],
  ): Promise<Map<string, ArtSlotFiller>>
  /** Total de aulas por curso, em lote (admin). courseId → total. */
  countLessonsByCourseIds(courseIds: string[]): Promise<Map<string, number>>
  /** Total de aulas PUBLICADAS por curso, em lote (evita N+1 em "meus cursos"). */
  countPublishedLessonsByCourseIds(courseIds: string[]): Promise<Map<string, number>>
}
