import {
  LESSON_SET_ADMIN_TEXTS,
  LESSON_SET_INPUT_ISSUES,
  LESSON_SET_STATUS_LABELS,
  LESSON_SET_STATUSES,
  type LessonSetLessonView,
  type LessonSetStatus,
  type LessonSetView,
  type UpdateLessonSetInput,
} from '@sistemazero/core/lesson-sets'

/**
 * As réguas puras da tela "Conteúdo › Conjuntos" do Admin (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.7, 10 e 12.1). O vocabulário,
 * os textos da tela, a régua do conjunto, o nome sugerido, o resumo e os avisos moram em
 * `@sistemazero/core/lesson-sets`; aqui ficam só o que é desta tela e as frases dos erros.
 * Roda no navegador e no servidor (o BFF lê a frase do 404 daqui).
 */

/** A frase do 404 `LESSON_SET_NOT_FOUND` (seção 2.6), também a do BFF para o id fora do uuid. */
export const LESSON_SET_NOT_FOUND_MESSAGE = 'Não encontramos este conjunto.'

/** O filtro por estado da lista: "Todos" e os três estados, na ordem do vocabulário. */
export const LESSON_SET_STATUS_FILTERS: readonly {
  status: LessonSetStatus | null
  label: string
}[] = [
  { status: null, label: 'Todos' },
  ...LESSON_SET_STATUSES.map((status) => ({ status, label: LESSON_SET_STATUS_LABELS[status] })),
]

/** O tom do selo do estado: o rascunho espera alguém, o em uso está valendo, o arquivado saiu. */
export const LESSON_SET_STATUS_TONE: Readonly<
  Record<LessonSetStatus, 'success' | 'warning' | 'muted'>
> = {
  rascunho: 'warning',
  publicado: 'success',
  arquivado: 'muted',
}

/** As ações de estado do formulário (2.3). */
export type LessonSetAction = 'publish' | 'archive' | 'restore' | 'deleteDraft'

export const LESSON_SET_ACTION_LABELS: Readonly<Record<LessonSetAction, string>> = {
  publish: LESSON_SET_ADMIN_TEXTS.actions.publish,
  archive: LESSON_SET_ADMIN_TEXTS.actions.archive,
  restore: LESSON_SET_ADMIN_TEXTS.actions.restore,
  deleteDraft: LESSON_SET_ADMIN_TEXTS.actions.deleteDraft,
}

/** O estado que cada ação pede ao members (`PATCH { status }`); apagar é `DELETE`. */
export const LESSON_SET_ACTION_TARGET: Readonly<
  Record<Exclude<LessonSetAction, 'deleteDraft'>, LessonSetStatus>
> = {
  publish: 'publicado',
  archive: 'arquivado',
  restore: 'publicado',
}

/**
 * As ações de cada estado: o rascunho se publica ou se apaga; o em uso se arquiva; o arquivado volta
 * a ser usado. O publicado nunca se apaga (regra adotada 74).
 */
export function lessonSetActions(status: LessonSetStatus): LessonSetAction[] {
  if (status === 'rascunho') return ['publish', 'deleteDraft']
  if (status === 'publicado') return ['archive']
  return ['restore']
}

/**
 * As caixas de marcar do formulário: as aulas do curso na ordem dele, com o "fora do ar" de agora,
 * e depois as aulas do conjunto que a lista do curso não traz mais (para a equipe poder tirá-las).
 */
export function lessonSetFormLessons(
  courseLessons: readonly LessonSetLessonView[],
  setLessons: readonly LessonSetLessonView[],
): LessonSetLessonView[] {
  const seen = new Set(courseLessons.map((lesson) => lesson.id.toLowerCase()))
  return [...courseLessons, ...setLessons.filter((lesson) => !seen.has(lesson.id.toLowerCase()))]
}

/**
 * Os ids marcados na ordem das caixas (a ordem do curso): é a ordem que o conjunto guarda. Id
 * marcado que não está entre as caixas fica de fora.
 */
export function lessonIdsInOrder(
  rows: readonly LessonSetLessonView[],
  selected: readonly string[],
): string[] {
  const wanted = new Set(selected.map((id) => id.toLowerCase()))
  return rows.filter((row) => wanted.has(row.id.toLowerCase())).map((row) => row.id)
}

/** Os números das aulas marcadas (a aula sem número fica fora do nome sugerido). */
export function lessonNumbersOf(
  rows: readonly LessonSetLessonView[],
  selected: readonly string[],
): number[] {
  const wanted = new Set(selected.map((id) => id.toLowerCase()))
  return rows
    .filter((row) => wanted.has(row.id.toLowerCase()))
    .flatMap((row) => (row.number === null ? [] : [row.number]))
}

/** Os campos do formulário onde cada recusa da régua do core aparece. */
export type LessonSetField = 'course' | 'lessons' | 'title' | 'description' | 'meetings'

/** Em que campo mora a frase da régua (`parseLessonSetInput`); a frase genérica não tem campo. */
export function lessonSetIssueField(issue: string): LessonSetField | null {
  switch (issue) {
    case LESSON_SET_INPUT_ISSUES.course:
      return 'course'
    case LESSON_SET_INPUT_ISSUES.title:
      return 'title'
    case LESSON_SET_INPUT_ISSUES.description:
      return 'description'
    case LESSON_SET_INPUT_ISSUES.meetings:
      return 'meetings'
    case LESSON_SET_INPUT_ISSUES.lessons:
    case LESSON_SET_INPUT_ISSUES.repeatedLessons:
    case LESSON_SET_INPUT_ISSUES.lessonsOfCourse:
      return 'lessons'
    default:
      return null
  }
}

/** O formulário já normalizado pela régua do core. */
export interface LessonSetFormValue {
  title: string
  description: string | null
  meetings: number | null
  lessonIds: string[]
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id.toLowerCase() === b[i]?.toLowerCase())
}

/** Só os campos que mudaram em relação ao conjunto guardado (o corpo do `PATCH`). */
export function lessonSetChanges(
  current: Pick<LessonSetView, 'title' | 'description' | 'meetings' | 'lessons'>,
  next: LessonSetFormValue,
): UpdateLessonSetInput {
  const changes: UpdateLessonSetInput = {}
  if (next.title !== current.title) changes.title = next.title
  if (next.description !== current.description) changes.description = next.description
  if (next.meetings !== current.meetings) changes.meetings = next.meetings
  const currentIds = current.lessons.map((lesson) => lesson.id)
  if (!sameIds(next.lessonIds, currentIds)) changes.lessonIds = next.lessonIds
  return changes
}

/** As aulas marcadas são as mesmas do conjunto guardado (as habilidades dele ainda valem)? */
export function sameLessonsAsSaved(
  current: Pick<LessonSetView, 'lessons'>,
  lessonIds: readonly string[],
): boolean {
  const saved = current.lessons.map((lesson) => lesson.id.toLowerCase())
  const wanted = new Set(lessonIds.map((id) => id.toLowerCase()))
  return saved.length === wanted.size && saved.every((id) => wanted.has(id))
}

interface ErrorLike {
  status?: number
  code?: string
  message?: string
}

/** Os erros cuja frase vem do members (a régua escrita lá), mostrados como vieram (seção 2.6). */
const SERVER_PHRASE_CODES = new Set([
  'LESSON_SET_INVALID',
  'LESSON_SET_STATE',
  'LESSON_SET_NOT_FOUND',
])

const SERVER_PHRASE_FALLBACK: Readonly<Record<string, string>> = {
  LESSON_SET_INVALID: LESSON_SET_INPUT_ISSUES.invalid,
  LESSON_SET_STATE: 'Este conjunto mudou de estado. Veja a lista de novo.',
  LESSON_SET_NOT_FOUND: LESSON_SET_NOT_FOUND_MESSAGE,
}

const NOT_CONNECTED = 'Os conjuntos ainda não estão ligados neste ambiente.'

const FIXED_MESSAGES: Readonly<Record<string, string>> = {
  VALIDATION_ERROR: 'Confira os campos e tente de novo.',
  FORBIDDEN: 'Só Admin pode fazer isto.',
  // A borda sem a rota (deploy fora de ordem) responde 404 genérico.
  NOT_FOUND: NOT_CONNECTED,
}

/**
 * O recado em português para um erro das rotas dos conjuntos. `LESSON_SET_INVALID`,
 * `LESSON_SET_STATE` ("Só o rascunho pode ser apagado.", "Para publicar, todas as aulas precisam
 * estar no ar e o curso, publicado.") e `LESSON_SET_NOT_FOUND` trazem a frase do members.
 */
export function lessonSetErrorMessage(
  error: unknown,
  fallback = 'Não deu certo agora. Tente de novo.',
): string {
  const e = (error ?? {}) as ErrorLike
  if (e.code && SERVER_PHRASE_CODES.has(e.code)) {
    const phrase = e.message?.trim()
    if (phrase) return phrase
    const reserve = SERVER_PHRASE_FALLBACK[e.code]
    if (reserve) return reserve
  }
  const fixed = e.code ? FIXED_MESSAGES[e.code] : undefined
  if (fixed) return fixed
  // O members sem os repositórios montados responde 424 (como o Mapa de habilidades).
  if (e.status === 424) return NOT_CONNECTED
  if (e.status === 429) return 'Muitas ações seguidas. Espere um minuto e tente de novo.'
  if (e.status === 502 || e.status === 503 || e.status === 504)
    return 'O serviço não respondeu agora. Tente de novo em instantes.'
  return fallback
}
