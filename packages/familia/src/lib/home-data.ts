import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentGames } from '@sistemazero/core/family-identity/parent-games'
import type { ParentLessonNotes } from '@sistemazero/core/learning/lesson-learner-notes'
import type { LiveCatalogView } from '@sistemazero/core/live'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import type { ChildUsageView } from '@sistemazero/core/usage-time'
import type { studyCourseOf, studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import type { guardianAttention } from '@/app/(app)/minha-familia/parent-directory-presentation'
import type { SchoolFamilyChild } from '@/components/familia/school/school-family-home'
import type { nextLessonOf } from '@/lib/course-outline'
import type { LearnCourse } from '@/lib/learn-shelves'
import type { PendingDecision, PendingDecisions } from '@/lib/pending-decisions'
import type {
  CatalogCourseView,
  CourseCollectionPreviewEntry,
  ParentReportPrefsView,
  TeacherThreadSummaryView,
} from '@/lib/types'

/**
 * Os dados do Início (Mesa da família, lote 2), lidos no servidor por `server/home.ts` e
 * consumidos pelas telas. Só tipos: o Client Component pode importar daqui sem levar `server/*`.
 *
 * Cada leitura é em melhor esforço e diz se deu certo: `falhou` nunca vira zero nem lista vazia.
 * `null` no lugar de um `Read` quer dizer que a leitura não se aplica (não foi feita).
 */
export type Read<T> = { state: 'ok'; value: T } | { state: 'falhou' }

export const lido = <T>(value: T): Read<T> => ({ state: 'ok', value })
export const FALHOU: Read<never> = Object.freeze({ state: 'falhou' })

/** O valor da leitura que deu certo, ou `fallback` (só para quem já mostrava assim antes). */
export function valorOu<T, F>(read: Read<T>, fallback: F): T | F {
  return read.state === 'ok' ? read.value : fallback
}

export type StudyCourseItem = NonNullable<ReturnType<typeof studyCoursesOf>>[number]
export type StudyCourseDetail = NonNullable<ReturnType<typeof studyCourseOf>>
export type NextLesson = NonNullable<ReturnType<typeof nextLessonOf>>
export type AparelhoDecision = Extract<PendingDecision, { kind: 'aparelho' }>

/** Uma criança no Início, com as leituras dela (cada uma falha sozinha). */
export interface HomeChild {
  id: string
  name: string
  photoUrl: string | null
  /** A faixa (a cor da criança); `null` sem faixa conhecida ou sem a leitura. */
  band: AgeBand | null
  attention?: ReturnType<typeof guardianAttention>
  /** O resumo da criança (`children-stats`): a semana, as habilidades, `courses` em andamento. */
  stats: Read<ParentDashboard>
  /** O que ela escreveu ou falou nas aulas (`lesson-notes`), os mais recentes primeiro. */
  notes: Read<ParentLessonNotes['notes']>
  /** O tempo de uso: hoje, os 7 dias (`days`), o total e os dias com uso. */
  usage: Read<ChildUsageView>
  /** As chaves do responsável (o limite diário em `dailyLimitMinutes`, `null` = sem limite). */
  controls: Read<ParentControls>
  /** Os jogos publicados. Só com UMA criança na família; `null` com mais de uma. */
  games: Read<ParentGames> | null
}

/** O canal do fórum adulto com mais conversas novas nos últimos 7 dias. */
export interface HomeCommunityChannel {
  id: string
  slug: string
  name: string
  /** Conversas começadas desde `since` (visíveis, sem as que esperam aprovação). */
  newThreads: number
  /** Há mais conversas novas do que a página lida (o número é "pelo menos"). */
  more: boolean
  /** O início da janela (ISO): agora menos 7 dias. */
  since: string
}

/** O ritmo do adulto: os dias com atividade na semana (segunda a domingo). */
export interface HomeRhythm {
  /** 7 booleanos, segunda a domingo; `null` com o members antigo (sem o dado). */
  weekDays: readonly boolean[] | null
  /** Quantos dias `true`; `null` sem `weekDays`. */
  daysThisWeek: number | null
}

export interface HomeData {
  kind: 'inicio'
  /** Os cursos do adulto (Meus cursos, modo estudo). A leitura é obrigatória: sem ela, erro. */
  myCourses: readonly StudyCourseItem[]
  /** O próximo curso pela ordem das trilhas (`nextTrackCourse`); `null` sem curso. */
  nextCourse: StudyCourseItem | null
  /** O detalhe do próximo curso; `null` quando não veio (o "continuar" sai da lista). */
  course: StudyCourseDetail | null
  /** A próxima aula a fazer do curso; `null` com todas feitas ou sem detalhe. */
  next: NextLesson | null
  /** O próximo passo anotado ao parar ou no fim da aula; `null` sem anotação ou sem leitura. */
  nextStep: string | null
  /** Onde e quando o próximo passo foi anotado ("Sua anotação na aula 4, sexta-feira"). */
  nextStepNote: { lessonId: string | null; updatedAt: string } | null
  /** As trilhas do adulto (Realizador e livres), na ordem da autoria. */
  tracks: Read<LearnerTracksView>
  /** O catálogo do adulto ("Para você"). */
  catalog: Read<CatalogCourseView[]>
  /** "Minha lista" cruzada com o catálogo; falha se a lista ou (com itens) o catálogo falhou. */
  savedCourses: Read<LearnCourse[]>
  /** Os recados da equipe (os mais recentes primeiro) e quantos não lidos. */
  recados: { threads: Read<TeacherThreadSummaryView[]>; unread: Read<number> }
  /** As crianças da família (só quem pode ver a área da família). */
  children: readonly HomeChild[]
  temCrianca: boolean
  /** As decisões que esperam pela pessoa; sem criança, `{ count: 0, items: [] }`. */
  decisions: Read<PendingDecisions>
  /** Os aparelhos pendentes (o "Precisa de você" de antes); `[]` sem a leitura das decisões. */
  aparelhos: AparelhoDecision[]
  /** O resumo por e-mail (`disabled`, `nextSendAt`). Só com criança; `null` sem criança. */
  reportPrefs: Read<ParentReportPrefsView> | null
  /** As oficinas da família (`live/enrollments`: turmas, encontros, vagas). Só com criança. */
  workshops: Read<LiveCatalogView> | null
  /** "Seu ritmo": a gamificação do adulto. */
  rhythm: Read<HomeRhythm>
  /** "Na comunidade": o canal com mais conversas novas; `null` (lido) = nada novo em 7 dias. */
  community: Read<HomeCommunityChannel | null>
  /** Sem criança e com vaga no plano: o cartão de cadastrar uma criança (a falha esconde). */
  vagaParaCrianca: boolean
  /** A família só com o acesso da escola (sem curso e sem plano): o Início da escola. */
  escola: readonly SchoolFamilyChild[] | null
}

/** O que `readHome` devolve: o Início, a prévia de conteúdo ou a falha obrigatória dos cursos. */
export type HomeRead =
  | HomeData
  | { kind: 'previa'; courses: CourseCollectionPreviewEntry[] }
  | { kind: 'cursos-falharam' }
