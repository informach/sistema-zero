import {
  formatSchoolCsv,
  type SchoolActivityResultRowView,
  type SchoolActivityView,
} from '@sistemazero/core/institutions'
import type { LessonCurriculumRefView } from '@sistemazero/core/learning/curriculum-refs'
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
  where: string[]
  /** Alunos distintos com registro nas atividades com esta referência. */
  withRecord: number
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
  /** As referências de cada aula (`null`: o Members não respondeu). */
  refs: ReadonlyMap<string, LessonCurriculumRefView[]> | null
  /** O período tinha mais atividades do que as que vieram (só as mais recentes entraram). */
  truncated?: boolean
}): SchoolReport {
  const any = new Set<string>()
  const byRef = new Map<string, { text: string; where: string[]; ids: Set<string> }>()
  const activities = input.activities.map(({ activity, rows }) => {
    const ids = new Set((rows ?? []).filter(hasRecord).map((row) => row.enrollmentId))
    for (const id of ids) any.add(id)
    const label = activityLabel(activity)
    if (activity.content.kind === 'jornada_aula')
      for (const ref of input.refs?.get(activity.content.id) ?? []) {
        const entry = byRef.get(ref.code) ?? { text: ref.text, where: [], ids: new Set<string>() }
        if (!entry.where.includes(label)) entry.where.push(label)
        for (const id of ids) entry.ids.add(id)
        byRef.set(ref.code, entry)
      }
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
        where: entry.where,
        withRecord: entry.ids.size,
      }))
      .sort((a, b) => a.code.localeCompare(b.code)),
    withRecord: any.size,
    refsUnavailable: input.refs === null,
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
  const rows: (string | number | null)[][] = [
    ['Escola', report.schoolName, '', ''],
    ['Turma', report.className, '', ''],
    ['Período', period, '', ''],
    ...(notice ? [['Atenção', notice, '', '']] : []),
    ['Alunos na turma', report.students, '', ''],
    ['Com registro nas atividades', report.withRecord, '', ''],
    ['', '', '', ''],
    ['Referência da BNCC', 'O que a BNCC pede', 'Onde foi trabalhada', 'Alunos com registro'],
    ...report.refs.map((ref) => [ref.code, ref.text, ref.where.join(' · '), ref.withRecord]),
    ['', '', '', ''],
    ['Atividade', 'Atribuída em', 'Receberam', 'Com registro'],
    ...report.activities.map((a) => [
      a.label,
      a.openedAt ? formatDay(a.openedAt) : '',
      a.received,
      a.unread ? 'Sem leitura agora' : a.withRecord,
    ]),
  ]
  return formatSchoolCsv(['Relatório da turma', 'Sistema Zero Escola', '', ''], rows)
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
