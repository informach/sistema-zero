import type { CourseNextStepEntry } from '@sistemazero/core/learning-identity'
import type { MyCourseView } from '@sistemazero/member-shell/lib/types'
import { adultBadgeInfo } from './adult-badges'
import { cursoHref } from './familia-routes'
import type { Read } from './home-data'

/**
 * Seu percurso (Mesa da família, lote 4, prancha Percurso): os tipos que a página lê no servidor
 * (`server/percurso.ts`) e as regras puras que a tela usa. Sem nada de servidor: o componente e a
 * prova de navegador importam daqui.
 */

/** A semana do adulto e a pausa (`GET /members/gamification/me`). */
export interface RitmoDoPercurso {
  /** Segunda a domingo: `true` onde houve estudo. `null` com o members antigo (sem o dado). */
  weekDays: readonly boolean[] | null
  onVacation: boolean
  vacationUntil: string | null
}

/** Um curso começado e ainda não concluído. */
export interface CursoEmAndamento {
  slug: string
  titulo: string
  feitas: number
  total: number
  /** A aula para continuar (a última aberta ou a próxima liberada). */
  continuar: string | null
}

export interface CursosDoPercurso {
  concluidos: number
  emAndamento: readonly CursoEmAndamento[]
  /** Os cursos para responsáveis não foram lidos: os números podem estar incompletos. */
  semCursosParaResponsaveis: boolean
}

export interface ConquistaDoPercurso {
  slug: string
  titulo: string
  /** Quando foi conquistada; `null` = ainda não. */
  em: string | null
}

/** A parte "Ranking e liga": se o plano tem ranking e a experiência do mês. */
export type RankingDoPercurso =
  | { equipe: true }
  | { equipe?: false; pendente: true; foraDoPlano?: false }
  | {
      equipe?: false
      /** O plano não inclui o ranking (resposta definitiva do members). */
      foraDoPlano: boolean
      /** A experiência do mês (`me.xp` do ranking do mês); `null` sem linha própria. */
      xpDoMes: number | null
    }

export interface PercursoDados {
  ritmo: Read<RitmoDoPercurso>
  cursos: Read<CursosDoPercurso>
  anotacoes: Read<readonly CourseNextStepEntry[]>
  conquistas: Read<readonly ConquistaDoPercurso[]>
  ranking: Read<RankingDoPercurso>
  /** Suporte somente leitura: nada grava. */
  readOnly: boolean
}

const DIAS = [
  ['Seg', 'Segunda'],
  ['Ter', 'Terça'],
  ['Qua', 'Quarta'],
  ['Qui', 'Quinta'],
  ['Sex', 'Sexta'],
  ['Sáb', 'Sábado'],
  ['Dom', 'Domingo'],
] as const

/** Os sete dias da semana com o que aconteceu em cada um (segunda a domingo). */
export function semanaDoPercurso(weekDays: readonly boolean[]) {
  return DIAS.map(([curto, nome], index) => ({ curto, nome, estudou: weekDays[index] === true }))
}

/** Quantos dias com estudo na semana. */
export const diasDeEstudo = (weekDays: readonly boolean[]) => weekDays.filter(Boolean).length

/**
 * A frase da semana, sem contador que cobra: o número de dias e o lembrete de que dois dias por
 * semana já contam.
 */
export function fraseDaSemana(dias: number): { antes: string; destaque: string; depois: string } {
  if (dias === 0)
    return {
      antes: 'Nenhum dia de estudo ',
      destaque: 'nesta semana',
      depois: ' ainda. Uma aula curta já conta.',
    }
  return {
    antes: 'Você estudou em ',
    destaque: dias === 1 ? '1 dia' : `${dias} dias`,
    depois: ' nesta semana. Estudar dois dias por semana já conta.',
  }
}

const concluido = (course: MyCourseView) =>
  course.milestones?.completed === true ||
  (course.progress.totalLessons > 0 &&
    course.progress.completedLessons >= course.progress.totalLessons)

/**
 * Os cursos da pessoa (os dela e os para responsáveis, sem repetir): quantos concluiu e os que estão
 * em andamento (alguma aula feita, curso não concluído), o mais adiantado primeiro.
 */
export function cursosDoPercurso(
  courses: readonly MyCourseView[],
  semCursosParaResponsaveis = false,
): CursosDoPercurso {
  const unicos = [...new Map(courses.map((course) => [course.courseId, course])).values()]
  const emAndamento = unicos
    .filter((course) => !concluido(course) && course.progress.completedLessons > 0)
    .map((course) => ({
      slug: course.courseSlug,
      titulo: course.title,
      feitas: course.progress.completedLessons,
      total: course.progress.totalLessons,
      continuar: course.continueLessonId,
    }))
    .sort((a, b) => b.feitas / Math.max(b.total, 1) - a.feitas / Math.max(a.total, 1))
  return {
    concluidos: unicos.filter(concluido).length,
    emAndamento,
    semCursosParaResponsaveis,
  }
}

/** Percentual inteiro de uma barra (0 a 100). */
export const percentual = (feitas: number, total: number) =>
  total > 0 ? Math.min(100, Math.round((feitas / total) * 100)) : 0

/** As que faltam, na ordem em que aparecem: as ligadas ao estudo, sóbrias. */
const PROXIMAS = [
  'course-complete',
  'first-showcase',
  'track-complete',
  'first-lesson',
  'live-first-encounter',
]

/**
 * As conquistas do percurso, sóbrias (sem confete): as conquistadas, da mais nova à mais antiga,
 * até seis; e, para completar três, as próximas ligadas ao estudo. Slug sem texto adulto fica de fora.
 */
export function conquistasDoPercurso(
  badges: readonly { slug: string; unlockedAt: string | null }[],
): ConquistaDoPercurso[] {
  const conhecidas = badges.flatMap((badge) => {
    const info = adultBadgeInfo(badge.slug)
    return info ? [{ slug: badge.slug, titulo: info.title, em: badge.unlockedAt }] : []
  })
  const feitas = conhecidas
    .filter((badge) => badge.em)
    .sort((a, b) => Date.parse(b.em ?? '') - Date.parse(a.em ?? ''))
    .slice(0, 6)
  const faltam = PROXIMAS.flatMap((slug) =>
    conhecidas.filter((badge) => badge.slug === slug && !badge.em),
  )
  return [...feitas, ...faltam.slice(0, Math.max(0, 3 - feitas.length))]
}

/** Uma linha de "Onde parei". */
export type LinhaOndeParei =
  | {
      tipo: 'onde_parei' | 'ideia'
      chave: string
      texto: string
      curso: string
      cursoSlug: string
      aula: number | null
      quando: string
      /** A ideia marcada como feita; `null` = por fazer (sempre `null` no onde parei). */
      feitaEm: string | null
      href: string
    }
  | {
      tipo: 'sem_anotacao'
      chave: string
      curso: string
      cursoSlug: string
      feitas: number
      total: number
      href: string
    }

/**
 * "Onde parei" junta as anotações de todos os cursos (as mais novas primeiro) e, depois, os cursos
 * em andamento sem nenhuma anotação ("Sem anotação").
 */
export function linhasOndeParei(
  anotacoes: readonly CourseNextStepEntry[],
  emAndamento: readonly CursoEmAndamento[],
): LinhaOndeParei[] {
  const anotadas = [...anotacoes]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .map(
      (entry): LinhaOndeParei => ({
        tipo: entry.kind,
        chave: `${entry.kind}:${entry.courseId}`,
        texto: entry.text,
        curso: entry.courseTitle,
        cursoSlug: entry.courseSlug,
        aula: entry.lessonNumber,
        quando: entry.updatedAt,
        feitaEm: entry.doneAt,
        href: cursoHref(entry.courseSlug, entry.lessonId),
      }),
    )
  const comAnotacao = new Set(anotacoes.map((entry) => entry.courseSlug))
  const semAnotacao = emAndamento
    .filter((curso) => !comAnotacao.has(curso.slug))
    .map(
      (curso): LinhaOndeParei => ({
        tipo: 'sem_anotacao',
        chave: `sem:${curso.slug}`,
        curso: curso.titulo,
        cursoSlug: curso.slug,
        feitas: curso.feitas,
        total: curso.total,
        href: cursoHref(curso.slug, curso.continuar),
      }),
    )
  return [...anotadas, ...semAnotacao]
}

/** Marca (ou desmarca) a ideia de um curso na lista já lida, sem ler tudo de novo. */
export function comIdeiaFeita(
  anotacoes: readonly CourseNextStepEntry[],
  cursoSlug: string,
  feitaEm: string | null,
): CourseNextStepEntry[] {
  return anotacoes.map((entry) =>
    entry.kind === 'ideia' && entry.courseSlug === cursoSlug
      ? { ...entry, doneAt: feitaEm }
      : entry,
  )
}

/** Tira a ideia de um curso da lista (ela foi apagada noutro lugar: 404 do members). */
export const semIdeia = (anotacoes: readonly CourseNextStepEntry[], cursoSlug: string) =>
  anotacoes.filter((entry) => !(entry.kind === 'ideia' && entry.courseSlug === cursoSlug))

const numero = new Intl.NumberFormat('pt-BR')

/** "Sua experiência: 80 XP neste mês". */
export function fraseDoXp(xp: number | null): string {
  return xp === null || xp === 0
    ? 'Sua experiência: nenhum XP neste mês ainda.'
    : `Sua experiência: ${numero.format(xp)} XP neste mês.`
}
