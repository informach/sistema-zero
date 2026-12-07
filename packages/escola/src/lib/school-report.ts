import { bnccComponentLabel, findBnccSkill } from '@sistemazero/core/bncc'
import {
  formatSchoolCsv,
  type SchoolActivityResultRowView,
  type SchoolActivityView,
} from '@sistemazero/core/institutions'
import type { LessonCurriculumRefView } from '@sistemazero/core/learning/curriculum-refs'
import {
  SOCIOEMOTIONAL_SKILL_DEFINITIONS,
  type SocioemotionalSkill,
} from '@sistemazero/core/socioemotional'
import { formatDay, saoPauloDay } from './escola-format'
import { activityLabel } from './unit-overview'

/**
 * G12 Relatórios: o que a turma praticou nas atividades da escola, num período. Puro: o servidor
 * lê as atividades, o resultado de cada uma e as referências da BNCC das aulas (Members), e as
 * contas e a planilha saem daqui. Mostra prática, não nota nem prova de domínio. A situação "Feita
 * antes" só chega quando a família deixou (E6).
 */

/** O que conta como "com registro": o aluno abriu e fez algo na atividade da escola. */
const WITH_RECORD = new Set<string>([
  'em_andamento',
  'parou',
  'para_olhar',
  'concluiu',
  'concluiu_sem_apoio',
  'concluiu_com_apoio',
  'feita_antes',
])

export function hasRecord(row: Pick<SchoolActivityResultRowView, 'progress'>): boolean {
  return WITH_RECORD.has(row.progress)
}

/**
 * Trilhas por faixa (U3, prancha Esc-Relatorio): concluiu sozinho (inclui a aula concluída e o
 * "Feita antes") ou com apoio, pelo registro de cada atividade e aula. Nunca é nota.
 */
const DONE_ALONE = new Set<string>(['concluiu', 'concluiu_sem_apoio', 'feita_antes'])
const DONE_WITH_SUPPORT = new Set<string>(['concluiu_com_apoio'])

/** As marcações de uma aula: a BNCC (a da aula e a do curso) e as competências do curso. */
export interface LessonMarks {
  refs: LessonCurriculumRefView[]
  socioSkills: SocioemotionalSkill[]
}

/** O período padrão: do começo do ano letivo (ou 30 dias atrás) até hoje. */
export function defaultPeriod(
  now: Date,
  yearStartsOn: string | null,
): { from: string; to: string } {
  const to = saoPauloDay(now)
  const back = saoPauloDay(new Date(now.getTime() - 30 * 86_400_000))
  const from = yearStartsOn && yearStartsOn <= to ? yearStartsOn : back
  return { from, to }
}

/**
 * Trilhas por faixa (U3, prancha Esc-Relatorio): os períodos prontos do ano letivo. O 1º trimestre
 * (três meses a partir do começo do ano, até hoje) e o ano todo (do começo até hoje). Sem ano
 * começado, nenhum.
 */
export function reportPeriods(
  now: Date,
  yearStartsOn: string,
): { label: string; from: string; to: string }[] {
  const today = saoPauloDay(now)
  if (yearStartsOn > today) return []
  const [year, month, day] = yearStartsOn.split('-').map(Number)
  const end = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1 + 3, day ?? 1) - 86_400_000)
  const quarterEnd = end.toISOString().slice(0, 10)
  return [
    { label: '1º trimestre', from: yearStartsOn, to: quarterEnd < today ? quarterEnd : today },
    { label: 'Ano todo', from: yearStartsOn, to: today },
  ]
}

/** A atividade entra no período pelo dia (de São Paulo) em que foi atribuída. */
export function inPeriod(activity: Pick<SchoolActivityView, 'openedAt'>, from: string, to: string) {
  if (!activity.openedAt) return false
  const day = saoPauloDay(new Date(activity.openedAt))
  return day >= from && day <= to
}

export interface ReportActivityInput {
  activity: SchoolActivityView
  /** As linhas do resultado (`null`: não deu para ler agora). */
  rows: SchoolActivityResultRowView[] | null
}

export interface ReportActivity {
  id: string
  label: string
  kind: SchoolActivityView['content']['kind']
  openedAt: string | null
  received: number
  withRecord: number
  /** O resultado não pôde ser lido agora (fora das contas). */
  unread: boolean
}

export interface ReportRef {
  code: string
  text: string
  /** O componente da BNCC pelo código ("Computação", "Matemática"...). */
  component: string
  where: string[]
  /** Quantas atividades do período trabalharam a habilidade. */
  items: number
  /** Alunos distintos com registro nas atividades com esta referência. */
  withRecord: number
  /** Alunos distintos que concluíram sozinhos ao menos um item com a habilidade. */
  alone: number
  /** Alunos distintos que concluíram só com apoio (sem nenhum item concluído sozinho). */
  withSupport: number
}

/** Uma competência socioemocional praticada (registrada como prática, sem nota). */
export interface ReportSocio {
  skill: SocioemotionalSkill
  label: string
  /** Quantas atividades do período a trabalharam. */
  items: number
}

export interface SchoolReport {
  schoolName: string
  className: string
  students: number
  from: string
  to: string
  activities: ReportActivity[]
  refs: ReportRef[]
  /** Alunos distintos com registro em alguma atividade do período. */
  withRecord: number
  /** Alunos distintos com pelo menos um item concluído (sozinho ou com apoio). */
  concluded: number
  /** As competências socioemocionais dos cursos das aulas atribuídas. */
  socio: ReportSocio[]
  /** Alunos distintos que concluíram um item de desafio da faixa; `null`: não deu para ler. */
  challengeStudents: number | null
  /** As referências da BNCC não puderam ser lidas agora. */
  refsUnavailable: boolean
  /**
   * Revisão da A2: o período tem mais atividades do que cabem no relatório; entram só as mais
   * recentes (`reportNotice` diz isso na tela, na planilha e no PDF).
   */
  truncated: boolean
}

export function aggregateReport(input: {
  schoolName: string
  className: string
  students: number
  from: string
  to: string
  activities: readonly ReportActivityInput[]
  /** As marcações de cada aula (`null`: o Members não respondeu). */
  refs: ReadonlyMap<string, LessonMarks> | null
  /** As habilidades da BNCC de cada atividade da biblioteca (`null`: não deu para ler). */
  libraryCodes?: ReadonlyMap<string, readonly string[]> | null
  /** As aulas e as atividades que são desafio na faixa da turma (`null`: não deu para ler). */
  challengeContent?: ReadonlySet<string> | null
  /** O período tinha mais atividades do que as que vieram (só as mais recentes entraram). */
  truncated?: boolean
}): SchoolReport {
  const any = new Set<string>()
  const concluded = new Set<string>()
  const challenged = new Set<string>()
  const byRef = new Map<
    string,
    {
      text: string
      where: string[]
      items: number
      ids: Set<string>
      alone: Set<string>
      support: Set<string>
    }
  >()
  const bySocio = new Map<SocioemotionalSkill, number>()
  const activities = input.activities.map(({ activity, rows }) => {
    const ids = new Set((rows ?? []).filter(hasRecord).map((row) => row.enrollmentId))
    const alone = new Set(
      (rows ?? []).filter((row) => DONE_ALONE.has(row.progress)).map((row) => row.enrollmentId),
    )
    const support = new Set(
      (rows ?? [])
        .filter((row) => DONE_WITH_SUPPORT.has(row.progress))
        .map((row) => row.enrollmentId),
    )
    for (const id of ids) any.add(id)
    for (const id of [...alone, ...support]) concluded.add(id)
    if (input.challengeContent?.has(activity.content.id))
      for (const id of [...alone, ...support]) challenged.add(id)
    const label = activityLabel(activity)
    const lesson =
      activity.content.kind === 'jornada_aula' ? input.refs?.get(activity.content.id) : undefined
    const refs: { code: string; text: string }[] =
      activity.content.kind === 'jornada_aula'
        ? (lesson?.refs ?? [])
        : (input.libraryCodes?.get(activity.content.id) ?? []).map((code) => ({
            code,
            text: findBnccSkill(code)?.text ?? '',
          }))
    for (const ref of refs) {
      const entry = byRef.get(ref.code) ?? {
        text: ref.text,
        where: [],
        items: 0,
        ids: new Set<string>(),
        alone: new Set<string>(),
        support: new Set<string>(),
      }
      if (!entry.text && ref.text) entry.text = ref.text
      if (!entry.where.includes(label)) entry.where.push(label)
      entry.items += 1
      for (const id of ids) entry.ids.add(id)
      for (const id of alone) entry.alone.add(id)
      for (const id of support) entry.support.add(id)
      byRef.set(ref.code, entry)
    }
    for (const skill of lesson?.socioSkills ?? []) bySocio.set(skill, (bySocio.get(skill) ?? 0) + 1)
    return {
      id: activity.id,
      label,
      kind: activity.content.kind,
      openedAt: activity.openedAt,
      received: rows ? rows.length : activity.students,
      withRecord: ids.size,
      unread: rows === null,
    }
  })
  const hasLibrary = input.activities.some(
    ({ activity }) => activity.content.kind === 'biblioteca_atividade',
  )
  return {
    schoolName: input.schoolName,
    className: input.className,
    students: input.students,
    from: input.from,
    to: input.to,
    activities,
    refs: [...byRef.entries()]
      .map(([code, entry]) => ({
        code,
        text: entry.text,
        component: bnccComponentLabel(code),
        where: entry.where,
        items: entry.items,
        withRecord: entry.ids.size,
        alone: entry.alone.size,
        withSupport: [...entry.support].filter((id) => !entry.alone.has(id)).length,
      }))
      .sort((a, b) => b.items - a.items || a.code.localeCompare(b.code)),
    withRecord: any.size,
    concluded: concluded.size,
    socio: [...bySocio.entries()].map(([skill, items]) => ({
      skill,
      label: SOCIOEMOTIONAL_SKILL_DEFINITIONS[skill].label,
      items,
    })),
    // Sem a leitura dos desafios (ou sem pedir), o número fica sem leitura, nunca zero.
    challengeStudents: input.challengeContent == null ? null : challenged.size,
    refsUnavailable: input.refs === null || (hasLibrary && input.libraryCodes === null),
    truncated: input.truncated === true,
  }
}

/** O aviso do relatório que não mostra todas as atividades do período (`null`: mostra todas). */
export function reportNotice(
  report: Pick<SchoolReport, 'truncated' | 'activities'>,
): string | null {
  if (!report.truncated) return null
  const shown = report.activities.length
  return shown === 1
    ? 'Mostrando só a atividade mais recente do período.'
    : `Mostrando as ${shown} atividades mais recentes do período.`
}

/** A planilha do relatório (CSV com `;`, BOM e a fórmula neutralizada pela régua do core). */
export function reportCsv(report: SchoolReport): string {
  const period = `${formatDay(report.from)} a ${formatDay(report.to)}`
  const notice = reportNotice(report)
  const blank = ['', '', '', '', '', '']
  const pad = (row: (string | number | null)[]) => [...row, ...blank].slice(0, 6)
  const rows: (string | number | null)[][] = [
    pad(['Escola', report.schoolName]),
    pad(['Turma', report.className]),
    pad(['Período', period]),
    ...(notice ? [pad(['Atenção', notice])] : []),
    pad(['Alunos na turma', report.students]),
    pad(['Itens atribuídos à turma', report.activities.length]),
    pad(['Habilidades da BNCC praticadas', report.refs.length]),
    pad(['Alunos com pelo menos um item concluído', report.concluded]),
    pad([
      'Alunos que fizeram desafio',
      report.challengeStudents === null ? 'Sem leitura agora' : report.challengeStudents,
    ]),
    blank,
    ['Código', 'Habilidade', 'Componente', 'Itens', 'Concluíram sozinhos', 'Com apoio'],
    ...report.refs.map((ref) => [
      ref.code,
      ref.text,
      ref.component,
      ref.items,
      ref.alone,
      ref.withSupport,
    ]),
    ...report.socio.map((item) =>
      pad([
        'Socioemocional',
        item.label,
        'Socioemocional',
        item.items,
        'registrado como prática, sem nota',
      ]),
    ),
    blank,
    pad(['Atividade', 'Atribuída em', 'Receberam', 'Com registro']),
    ...report.activities.map((a) =>
      pad([
        a.label,
        a.openedAt ? formatDay(a.openedAt) : '',
        a.received,
        a.unread ? 'Sem leitura agora' : a.withRecord,
      ]),
    ),
  ]
  const header = ['Relatório da turma', 'Sistema Zero Escola', ...blank].slice(0, 6)
  return formatSchoolCsv(header, rows)
}

/** "relatorio-5-b-2027-02-02-a-2027-03-12". */
export function reportFileName(report: SchoolReport): string {
  const klass =
    report.className
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'turma'
  return `relatorio-${klass}-${report.from}-a-${report.to}`
}
