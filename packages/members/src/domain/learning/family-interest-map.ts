import type { FamilyInterestMap, LearningAnswers } from '@sistemazero/core/learning'
import type { LessonWithContent } from '../course/course'
import type { LearningOwner } from '../ports/learning-repository.port'

export const familyMapCourse = 'transformando-o-vilao-em-aliado'
export const familyMapLesson = `${familyMapCourse}-aula-1`

// Só atividades deste curso que declaram consumir o mapa recebem os índices.
export function acceptsFamilyInterests(content: unknown) {
  const activity = (content as { activity?: { type?: string; html?: unknown } } | null)?.activity
  return (
    activity?.type === 'html' &&
    typeof activity.html === 'string' &&
    activity.html.includes('<main data-mapa-interesses="7">')
  )
}

export function acceptsFamilyPlan(content: unknown) {
  const block = content as { title?: unknown; activity?: { type?: string; html?: unknown } } | null
  const activity = block?.activity
  return (
    block?.title === 'Plano Telas Aliadas' &&
    activity?.type === 'html' &&
    typeof activity.html === 'string' &&
    activity.html.includes('<main data-plano-telas="1"')
  )
}

export function needsFamilyInterests(
  owner: LearningOwner,
  lesson: Pick<LessonWithContent, 'slug' | 'blocks'>,
) {
  return (
    owner.subjectKind === 'adult_account' &&
    owner.accountId === owner.userId &&
    Array.from({ length: 10 }, (_, i) => `${familyMapCourse}-aula-${i + 1}`).includes(
      lesson.slug,
    ) &&
    lesson.blocks.some(
      (b) =>
        b.kind === 'interactive' &&
        (acceptsFamilyPlan(b.content) ||
          (lesson.slug !== familyMapLesson && acceptsFamilyInterests(b.content))),
    )
  )
}

export { confirmedFamilyInterests } from '@sistemazero/core/learning'

// Grandezas limitadas também na leitura. Nunca repassar as demais respostas, texto, dados do perfil
// infantil ou resultados de testes. A unidade é o caderno do adulto que escolheu guardar as fichas.
const maxima: Record<string, number> = {
  idade: 4,
  a: 85,
  b: 85,
  c: 85,
  usos: 256,
  foco: 255,
  apoio: 3,
  tempo: 4,
  ver: 7,
  jogar: 7,
  falar: 7,
  buscar: 7,
  criar: 7,
  jogo: 3,
  exp: 3,
  hora: 4,
  cuidar: 3,
  inicio: 5,
  rodada: 999,
  favorito: 9999,
}
export function confirmedFamilyPlan(source: LearningAnswers): LearningAnswers | undefined {
  const { seq, ativo } = source
  if (
    source.telas !== 1 ||
    typeof seq !== 'number' ||
    !Number.isSafeInteger(seq) ||
    seq < 1 ||
    typeof ativo !== 'number' ||
    !Number.isInteger(ativo) ||
    ativo < 0 ||
    ativo >= 8
  )
    return
  const result: LearningAnswers = { telas: 1, seq, ativo }
  for (let i = 0; i < 8; i++) {
    const ficha = source[`f${i}`]
    if (!ficha || Array.isArray(ficha) || typeof ficha !== 'object') continue
    const values: Record<string, number> = {}
    for (const [key, limit] of Object.entries(maxima)) {
      const value = ficha[key]
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= limit)
        values[key] = value
    }
    result[`f${i}`] = values
    const log = source[`h${i}`]
    if (Array.isArray(log)) {
      result[`h${i}`] = log
        .filter(
          (x) =>
            typeof x === 'string' &&
            /^\d{1,5}:[0-4]:[0-5]:[0-7]:[0-3]:(?:[0-9]|[1-7][0-9]|8[0-5])$/.test(x),
        )
        .slice(0, 10)
    }
  }
  if (!result[`f${ativo}`]) return
  return result
}

export function scopedFamilyContext(content: unknown, data: FamilyInterestMap) {
  if (acceptsFamilyPlan(content)) return data
  if (acceptsFamilyInterests(content) && data.topics.length)
    return { topics: data.topics, uses: data.uses }
}
