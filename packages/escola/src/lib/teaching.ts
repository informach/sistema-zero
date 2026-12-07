import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import {
  formatSchoolCsv,
  SCHOOL_ACTIVITY_CONTENT_KIND_LABELS,
  SCHOOL_CLASS_SHIFT_LABELS,
  type SchoolActivityContentView,
  type SchoolActivityProgress,
  type SchoolActivityResultRowView,
  type SchoolActivityResultsView,
  type SchoolActivityRowProgress,
  type SchoolActivityView,
  type SchoolClassView,
  type SchoolJourneyStageView,
  type SchoolLibraryActivityView,
  type SchoolMessageView,
  type SchoolTeacherAttentionView,
  type SchoolZappyRule,
} from '@sistemazero/core/institutions'
import type { ChipTone } from '@/components/escola-ui'
import { formatDay, joinNames, plural } from './escola-format'

/**
 * As regras puras das telas do professor (A3, P1 a P9): os nomes das atividades, as contas do
 * andamento, as frases da turma, da Jornada e da Biblioteca Escolar e a planilha do resultado.
 * Testadas sem Next (`tests/professor-rules.test.ts`).
 */

// ── A atividade ─────────────────────────────────────────────────────────────────────────────

/** "Jornada · A Chave do Farol · aula 3" ou "Biblioteca Escolar · Grupos que multiplicam". */
export function teacherActivityLabel(content: SchoolActivityContentView): string {
  if (content.kind === 'jornada_aula')
    return `Jornada · ${content.parentTitle}${content.number ? ` · aula ${content.number}` : ` · ${content.title}`}`
  return `${SCHOOL_ACTIVITY_CONTENT_KIND_LABELS.biblioteca_atividade} · ${content.title}`
}

/** O título do detalhe: "Jornada · A Chave do Farol · aula 3: A luz do farol" ou o da atividade. */
export function teacherActivityTitle(content: SchoolActivityContentView): string {
  if (content.kind === 'jornada_aula')
    return content.number
      ? `${teacherActivityLabel(content)}: ${content.title}`
      : teacherActivityLabel(content)
  return content.title
}

/** "prazo 12/03", ou nada sem prazo. */
export function dueText(activity: Pick<SchoolActivityView, 'dueOn'>): string {
  return activity.dueOn ? `prazo ${formatDay(activity.dueOn).slice(0, 5)}` : 'sem prazo'
}

/** A atividade aberta mais nova de cada turma (a lista já vem das mais novas para as mais velhas). */
export function openActivityByClass(
  activities: readonly SchoolActivityView[],
): Map<string, SchoolActivityView> {
  const out = new Map<string, SchoolActivityView>()
  for (const activity of activities)
    if (activity.status === 'ativa' && !out.has(activity.classId))
      out.set(activity.classId, activity)
  return out
}

// ── O andamento (P1, P2, P6 e P7) ───────────────────────────────────────────────────────────

const DONE: readonly SchoolActivityProgress[] = [
  'concluiu',
  'concluiu_sem_apoio',
  'concluiu_com_apoio',
  'feita_antes',
]
const STARTED: readonly SchoolActivityProgress[] = [...DONE, 'em_andamento', 'parou', 'para_olhar']

export interface ProgressSummary {
  total: number
  started: number
  done: number
  /** Quem está fazendo agora (em andamento ou parou no meio; o "para olhar" fica de fora). */
  doing: number
  toLook: number
  /** Quantos ficaram sem a situação lida (o Members não respondeu). */
  unknown: number
}

/** As contas do andamento de uma atividade (as linhas `sem_leitura` ficam fora). */
export function progressSummary(
  results: Pick<SchoolActivityResultsView, 'counts' | 'total' | 'rows'>,
): ProgressSummary {
  const sum = (list: readonly SchoolActivityProgress[]) =>
    list.reduce((acc, key) => acc + (results.counts[key] ?? 0), 0)
  return {
    total: results.total,
    started: sum(STARTED),
    done: sum(DONE),
    doing: sum(['em_andamento', 'parou']),
    toLook: results.counts.para_olhar ?? 0,
    unknown: results.rows.filter((row) => row.progress === 'sem_leitura').length,
  }
}

/** "20 de 22 começaram · 9 concluíram". */
export function progressLine(summary: ProgressSummary): string {
  return `${summary.started} de ${summary.total} começaram · ${plural(summary.done, 'concluiu', 'concluíram')}`
}

/** A cor do selo de cada situação (o texto vem sempre junto). */
export function progressTone(progress: SchoolActivityRowProgress): ChipTone {
  switch (progress) {
    case 'concluiu':
    case 'concluiu_sem_apoio':
    case 'concluiu_com_apoio':
    case 'feita_antes':
      return 'ok'
    case 'em_andamento':
      return 'run'
    case 'para_olhar':
      return 'brand'
    case 'parou':
    case 'fora_do_ar':
      return 'wait'
    default:
      return 'mute'
  }
}

/** O que a linha do resultado diz ao lado da situação (os objetivos da aula, ou nada). */
export function rowDetail(row: SchoolActivityResultRowView): string {
  if (row.progress === 'sem_acesso') return 'O aluno ainda não entrou no Sistema Zero'
  if (row.progress === 'sem_leitura') return 'Tente de novo em instantes'
  if (row.objectives && row.objectives.total > 0)
    return `${row.objectives.passed} de ${row.objectives.total} objetivos da aula`
  return ''
}

/** Os quatro números do resultado (P7), como no canvas. */
export function resultKpis(
  results: Pick<SchoolActivityResultsView, 'counts' | 'content'>,
): { value: number; label: string }[] {
  const c = results.counts
  if (results.content.kind === 'biblioteca_atividade')
    return [
      { value: c.concluiu_sem_apoio, label: 'concluíram sozinhos' },
      { value: c.concluiu_com_apoio, label: 'concluíram com apoio' },
      { value: c.em_andamento + c.para_olhar + c.parou, label: 'em andamento' },
      { value: c.nao_comecou, label: 'não começaram' },
    ]
  return [
    { value: c.concluiu, label: 'concluíram' },
    { value: c.feita_antes, label: 'fizeram antes, em casa' },
    { value: c.em_andamento + c.para_olhar + c.parou, label: 'em andamento' },
    { value: c.nao_comecou, label: 'não começaram' },
  ]
}

/**
 * A planilha do resultado (CSV com `;`, a mesma régua do relatório, `formatSchoolCsv`): o que cada
 * aluno fez, não é nota. O nome digitado que começa com `=`, `+`, `-` ou `@` não vira fórmula.
 */
export function resultsCsv(title: string, rows: readonly SchoolActivityResultRowView[]): string {
  return formatSchoolCsv(
    ['Atividade', title],
    [
      ['Aluno', 'Onde está', 'Objetivos da aula', 'Concluiu em', 'Recados sem ler'],
      ...rows.map((row) => [
        row.name,
        row.label,
        row.objectives ? `${row.objectives.passed} de ${row.objectives.total}` : '',
        row.completedAt ? formatDay(row.completedAt) : '',
        row.unreadMessages,
      ]),
    ],
  )
}

// ── A turma (P1, P2 e P6) ───────────────────────────────────────────────────────────────────

const ZAPPY_PHRASES: Readonly<Record<SchoolZappyRule, string>> = {
  desligado: 'conversa com o Zappy desligada',
  em_aula: 'conversa com o Zappy só quando você liga, na aula',
  livre: 'conversa com o Zappy liberada',
}

/** "Escola Ipê Amarelo · tarde · Biblioteca Escolar contratada · conversa com o Zappy desligada". */
export function classSubtitle(klass: SchoolClassView, schoolName: string | null): string {
  return [
    schoolName,
    SCHOOL_CLASS_SHIFT_LABELS[klass.shift].toLocaleLowerCase('pt-BR'),
    `faixa ${AGE_BAND_DEFINITIONS[klass.ageBand].defaultName}`,
    klass.libraryCovered ? 'Biblioteca Escolar contratada' : 'sem a Biblioteca Escolar',
    ZAPPY_PHRASES[klass.zappy],
  ]
    .filter(Boolean)
    .join(' · ')
}

/** "Manhã · 22 alunos". */
export function classChip(klass: Pick<SchoolClassView, 'shift' | 'students'>): string {
  return `${SCHOOL_CLASS_SHIFT_LABELS[klass.shift]} · ${plural(klass.students, 'aluno', 'alunos')}`
}

/** A frase do Zappy na aula em sala (P6), pela regra da turma. */
export function sessionZappyText(rule: SchoolZappyRule, closesAt: string | null): string {
  if (rule === 'desligado')
    return 'Nesta turma a conversa com o Zappy fica desligada, também durante a aula.'
  if (rule === 'livre')
    return 'Nesta turma a conversa com o Zappy é liberada pela escola. Não depende da aula.'
  return closesAt
    ? `Nesta turma a conversa só funciona quando você liga, e desliga sozinha no fim da aula (${closesAt}). As conversas ficam no registro da atividade, para você ler.`
    : 'Nesta turma a conversa só funciona quando você liga, e desliga sozinha no fim da aula.'
}

// ── A Jornada (P4) ──────────────────────────────────────────────────────────────────────────

/** Quantas aulas do posto a conta já fez (a Jornada do professor). */
export function stageProgress(stage: Pick<SchoolJourneyStageView, 'courses'>): {
  done: number
  total: number
} {
  const lessons = stage.courses.flatMap((course) => course.lessons)
  return { done: lessons.filter((l) => l.completedAt !== null).length, total: lessons.length }
}

const COURSE_ROLE_TAGS = { base2d: '2D', base3d: '3D', mission: 'Missão' } as const

/** "A Chave do Farol · 2D" ou "Missão · O Jardim Secreto". */
export function journeyCourseTitle(course: {
  role: keyof typeof COURSE_ROLE_TAGS
  title: string
}): string {
  return course.role === 'mission'
    ? `Missão · ${course.title}`
    : `${course.title} · ${COURSE_ROLE_TAGS[course.role]}`
}

/**
 * O que a escola já fez com cada aula, nas turmas de quem lê: "atribuída ao 5º A e ao 5º B" e "em
 * andamento no 5º B". Lê as atividades abertas e encerradas (a lista do serviço).
 */
export function lessonUse(
  activities: readonly SchoolActivityView[],
): Map<string, { assigned: string[]; running: string[] }> {
  const out = new Map<string, { assigned: string[]; running: string[] }>()
  for (const activity of activities) {
    if (activity.content.kind !== 'jornada_aula' || activity.status === 'rascunho') continue
    const entry = out.get(activity.content.id) ?? { assigned: [], running: [] }
    if (!entry.assigned.includes(activity.className)) entry.assigned.push(activity.className)
    if (activity.status === 'ativa' && !entry.running.includes(activity.className))
      entry.running.push(activity.className)
    out.set(activity.content.id, entry)
  }
  return out
}

/** "ao 5º A e ao 5º B". */
export function toClasses(names: readonly string[]): string {
  return joinNames(names.map((name) => `ao ${name}`))
}

/** A frase da aula na linha do mapa: o que a conta fez e o que as turmas fazem. */
export function lessonLine(
  lesson: { completedAt: string | null },
  use: { assigned: string[]; running: string[] } | undefined,
): string {
  const mine = lesson.completedAt ? 'Você fez' : 'Você ainda não fez'
  if (use?.running.length) return `${mine} · em andamento no ${joinNames(use.running)}`
  if (use?.assigned.length) return `${mine} · atribuída ${toClasses(use.assigned)}`
  return mine
}

// ── A Biblioteca Escolar (P3) ───────────────────────────────────────────────────────────────

const DEVICE_LABELS: Readonly<Record<string, string>> = {
  tablet: 'tablet',
  desktop: 'computador',
  phone: 'celular',
}

/** "40 min · tablet ou computador". */
export function libraryMeta(activity: Pick<SchoolLibraryActivityView, 'minutes' | 'devices'>) {
  const devices = activity.devices.map((device) => DEVICE_LABELS[device] ?? device)
  const where =
    devices.length <= 1
      ? (devices[0] ?? '')
      : `${devices.slice(0, -1).join(', ')} ou ${devices.at(-1)}`
  return [`${activity.minutes} min`, where].filter(Boolean).join(' · ')
}

/** Os filtros de tempo do catálogo (o canvas: "Até 50 minutos"). */
export const LIBRARY_TIME_FILTERS = [
  { value: '', label: 'Qualquer tempo' },
  { value: '30', label: 'Até 30 minutos' },
  { value: '50', label: 'Até 50 minutos' },
] as const

export function libraryByTime(
  activities: readonly SchoolLibraryActivityView[],
  time: string | null | undefined,
): SchoolLibraryActivityView[] {
  const max = time === '30' || time === '50' ? Number(time) : null
  return max === null ? [...activities] : activities.filter((a) => a.minutes <= max)
}

/** As turmas que a Biblioteca Escolar cobre, entre as de quem lê ("5º A e 5º B"). */
export function coveredClasses(classes: readonly SchoolClassView[]): string[] {
  return classes.filter((klass) => klass.libraryCovered).map((klass) => klass.name)
}

/** O selo da atividade no catálogo: "Atribuída ao 5º A" ou "Feita pelo 5º B". */
export function libraryUse(
  activityId: string,
  activities: readonly SchoolActivityView[],
): { tone: ChipTone; text: string } | null {
  const mine = activities.filter(
    (a) => a.content.kind === 'biblioteca_atividade' && a.content.id === activityId,
  )
  const running = [...new Set(mine.filter((a) => a.status === 'ativa').map((a) => a.className))]
  if (running.length) return { tone: 'ok', text: `Atribuída ${toClasses(running)}` }
  const ended = [...new Set(mine.filter((a) => a.status === 'encerrada').map((a) => a.className))]
  if (ended.length) return { tone: 'mute', text: `Feita pelo ${joinNames(ended)}` }
  return null
}

// ── O início do professor (P1) e a formação (P9) ─────────────────────────────────────────────

/**
 * O que pede a atenção (P1), pela conta do serviço das escolas (revisão da A3): os trabalhos para
 * olhar e os recados dos alunos sem ler, por atividade das turmas da pessoa (as abertas e as
 * encerradas com recado sem ler). Lote K: os chamados do tablet ("Chamar a professora") saem à
 * parte; os outros recados sem ler ficam na linha dos recados (o serviço conta os dois juntos).
 */
export function teacherAttention(view: Pick<SchoolTeacherAttentionView, 'items'>): {
  toLook: { count: number; activityId: string; label: string }[]
  unread: { count: number; activityId: string; label: string }[]
  help: { count: number; activityId: string; label: string }[]
} {
  const toLook: { count: number; activityId: string; label: string }[] = []
  const unread: { count: number; activityId: string; label: string }[] = []
  const help: { count: number; activityId: string; label: string }[] = []
  for (const { activity, toLook: look, unreadMessages, helpCalls } of view.items) {
    const ended = activity.status === 'encerrada' ? ', encerrada' : ''
    const label = `${activity.content.title}, ${activity.className}${ended}.`
    // O serviço anterior ao lote K não manda o campo: nenhum chamado.
    const calls = Math.max(0, Math.min(unreadMessages, Number(helpCalls) || 0))
    if (look !== null && look > 0) toLook.push({ count: look, activityId: activity.id, label })
    if (calls > 0) help.push({ count: calls, activityId: activity.id, label })
    if (unreadMessages - calls > 0)
      unread.push({ count: unreadMessages - calls, activityId: activity.id, label })
  }
  return { toLook, unread, help }
}

/**
 * Os certificados das trilhas da formação (P9), pelo curso (`courseId`): o slug guardado na emissão
 * pode não ser mais o da trilha. O Members anterior ao campo manda só o slug, e aí vale o slug.
 */
export function formationCertificates<T extends { courseId?: string; courseRef: string }>(
  certificates: readonly T[],
  courses: readonly { courseId: string; slug: string }[],
): T[] {
  const ids = new Set(courses.map((course) => course.courseId))
  const slugs = new Set(courses.map((course) => course.slug))
  return certificates.filter((certificate) =>
    certificate.courseId ? ids.has(certificate.courseId) : slugs.has(certificate.courseRef),
  )
}

/**
 * A trilha que a pessoa está fazendo (a começada e não concluída; senão, a primeira com aulas). A4:
 * leva o slug e a próxima aula (`nextLessonId`), para o "Continuar" abrir a aula no Escola.
 */
export interface FormationFocus {
  title: string
  slug: string
  done: number
  total: number
  /** O título da próxima aula não feita; `null` com a trilha concluída. */
  next: string | null
  nextLessonId: string | null
}

export function formationFocus(
  courses: readonly {
    title: string
    slug: string
    lessons: readonly { lessonId: string; title: string; completedAt: string | null }[]
  }[],
): FormationFocus | null {
  const withLessons = courses.filter((course) => course.lessons.length > 0)
  const view = (course: (typeof withLessons)[number]): FormationFocus => {
    const done = course.lessons.filter((lesson) => lesson.completedAt !== null).length
    const next = course.lessons.find((lesson) => lesson.completedAt === null)
    return {
      title: course.title,
      slug: course.slug,
      done,
      total: course.lessons.length,
      next: next?.title ?? null,
      nextLessonId: next?.lessonId ?? null,
    }
  }
  const started = withLessons.map(view).find((c) => c.done > 0 && c.done < c.total)
  if (started) return started
  const first = withLessons[0]
  return first ? view(first) : null
}

// ── Os recados (P8) ─────────────────────────────────────────────────────────────────────────

/**
 * Lote K: o "Chamar a professora" do tablet é um recado do aluno marcado (`kind: 'ajuda'`) na mesma
 * conversa da atividade. A tela mostra o recado marcado de outro jeito (`data-kind="ajuda"`). O
 * serviço anterior ao lote K não manda o campo: nenhum recado é marcado.
 */
export function isHelpCall(message: SchoolMessageView): boolean {
  return message.kind === 'ajuda' && message.author === 'aluno'
}

/** Os recados na ordem da conversa (o serviço manda os mais novos primeiro). */
export function conversationOrder(messages: readonly SchoolMessageView[]): SchoolMessageView[] {
  return [...messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}
