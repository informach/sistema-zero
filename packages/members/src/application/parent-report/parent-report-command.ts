import { WeeklyParentReportGamesResultSchema } from '@sistemazero/core/hub-subject-report/weekly-parent'
import type { ParentReportAuthorization } from '@sistemazero/core/parent-report-delivery'
import {
  type ParentReportAcceptanceCommand,
  ParentReportAcceptanceCommandSchema,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { SKILLS, skillHighlightSentence, skillPracticeText } from '@sistemazero/core/skills'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { ParentReportDeliveryUnavailableError } from '../../domain/parent-controls/parent-report-delivery.errors'
import type { GuardianDashboardFacts } from '../../domain/ports/guardian-dashboard-reader.port'
import type { ParentReportGamesSnapshot } from '../../domain/ports/parent-report-games.port'

type Authorized = Extract<ParentReportAuthorization['result'], { state: 'authorized' }>
export type ParentReportAuthorizedRecipient = Authorized['recipient']
export type ParentReportAuthorizedChild = Authorized['children'][number]
export interface BuildParentReportCommand {
  weekKey: string
  observedAt: string
  recipient: ParentReportAuthorizedRecipient
  children: readonly ParentReportAuthorizedChild[]
  facts: readonly GuardianDashboardFacts[]
  games?: ParentReportGamesSnapshot
  kidsUrl: string
  /** O app Família (`COMMUNITY_URL`): o link do resumo abre a família lá. */
  familiaUrl?: string
}
const MAX_SUMMARY = 40000
const PARTIAL = 'Resumo parcial: alguns detalhes não couberam neste e-mail.'
const ddmm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`
function details(facts: GuardianDashboardFacts, name: string): string[] {
  const result: string[] = [],
    week = facts.week
  for (const value of Object.values(week))
    if (!Number.isSafeInteger(value) || value < 0) throw new ParentReportDeliveryUnavailableError()
  if (week.xpEarned > 0) result.push(`   • ${week.xpEarned} XP registrados nesta semana`)
  for (const [count, singular, plural] of [
    [week.lessonsCompleted, 'aula concluída', 'aulas concluídas'],
    [week.quizzesPassed, 'quiz aprovado', 'quizzes aprovados'],
    [week.submissionsSubmitted, 'entrega enviada', 'entregas enviadas'],
    [week.badgesUnlocked, 'conquista nova', 'conquistas novas'],
  ] as const)
    if (count > 0) result.push(`   • ${count} ${count === 1 ? singular : plural}`)
  for (const topic of facts.learningTopics)
    result.push(`   • Explorou em "${topic.lessonTitle}": ${topic.topics.join('; ')}`)
  const practice = skillPracticeText(facts.skills.week)
  if (practice) result.push(`   • Nos registros disponíveis, praticou ${practice}.`)
  if (facts.skills.highlight) {
    const highlight = facts.skills.highlight,
      skill = SKILLS[highlight.skill]
    result.push(`   • ${skill.title}: ${skillHighlightSentence(name, highlight)}`)
    result.push(`   Como apoiar: ${skill.support}`)
  }
  if (!result.length && facts.gamification !== null && !facts.limits.skills && !facts.limits.topics)
    result.push('   • Não há registro de aulas, entregas ou XP no período consultado.')
  return result
}

/** Um único projetor puro para cron e autorização final; sem clock, Auth, URL do comando ou licença. */
export function buildParentReportCommand(
  input: BuildParentReportCommand,
): ParentReportAcceptanceCommand {
  const children = [...input.children].sort((a, b) =>
      a.identity.profileId.localeCompare(b.identity.profileId),
    ),
    facts = new Map(input.facts.map((row) => [row.profileId, row])),
    bounds = parentReportWeekBounds(input.weekKey),
    // A família no Família (corte da área dos pais, fase 2); sem a URL dele, o endereço antigo do
    // Kids, que redireciona. `new URL`: só a origem da base conta.
    link = input.familiaUrl
      ? new URL('/minha-familia/criancas', input.familiaUrl).href
      : new URL('/pais/familia', input.kidsUrl).href
  if (
    !children.length ||
    children.length > 100 ||
    new Set(children.map((child) => child.identity.profileId)).size !== children.length ||
    facts.size !== input.facts.length ||
    facts.size !== children.length ||
    children.some((child) => !facts.has(child.identity.profileId))
  )
    throw new ParentReportDeliveryUnavailableError()
  const games =
    input.games?.state === 'available'
      ? WeeklyParentReportGamesResultSchema.parse(input.games.rows)
      : null
  if (
    games &&
    (games.length !== children.length ||
      games.some((row, index) => {
        const child = children[index]
        return (
          !child ||
          row.subject.subjectKind !== 'learner_profile' ||
          row.subject.subjectId !== child.identity.profileId ||
          row.subject.creatorAccountSnapshotId !== child.identity.creatorAccountSnapshotId ||
          row.subject.subjectCreatedAt !== child.generationCreatedAt
        )
      }))
  )
    throw new ParentReportDeliveryUnavailableError()
  const groups = children.map((child, index) => {
    const row = facts.get(child.identity.profileId)
    if (!row) throw new ParentReportDeliveryUnavailableError()
    const notes: string[] = []
    if (row.gamification === null) notes.push('Registro agregado de XP ainda não disponível.')
    if (row.limits.skills || row.limits.topics)
      notes.push('Tópicos ou habilidades têm recorte de registros.')
    const publications = games?.[index]
    if (publications?.legacyState === 'classification_pending')
      notes.push(
        'Jogos antigos ainda aguardam classificação; os jogos abaixo são os registros identificados.',
      )
    if (publications?.hasMore)
      notes.push('Há mais jogos publicados no período; veja a Área dos pais.')
    const lines = details(row, child.name.trim())
    for (const item of publications?.items ?? [])
      lines.push(`   • Publicou o jogo "${item.title.replace(/[\r\n\t]/g, ' ')}".`)
    if (publications?.legacyState === 'known' && !publications.items.length)
      lines.push('   • Não há jogo publicado no período consultado.')
    return {
      rows: [`⭐ ${child.name.trim()}`, ...(notes.length ? [`   ${notes.join(' ')}`] : [])],
      details: lines,
    }
  })
  const footer = `${games ? '' : 'Os jogos desta semana não estão disponíveis neste resumo.\n'}Veja os registros na Área dos pais: ${link}`
  let used =
      groups.reduce((sum, group) => sum + group.rows.join('\n').length, 0) +
      Math.max(0, groups.length - 1) * 2 +
      2 +
      footer.length +
      2 +
      PARTIAL.length,
    omitted = false
  if (used > MAX_SUMMARY) throw new ParentReportDeliveryUnavailableError()
  const longest = Math.max(...groups.map((group) => group.details.length))
  for (let row = 0; row < longest; row++)
    for (const group of groups) {
      const line = group.details[row]
      if (line === undefined) continue
      if (used + 1 + line.length <= MAX_SUMMARY) {
        group.rows.push(line)
        used += 1 + line.length
      } else omitted = true
    }
  const summary = [
    ...groups.map((group) => group.rows.join('\n')),
    ...(omitted ? [PARTIAL] : []),
    footer,
  ].join('\n\n')
  return ParentReportAcceptanceCommandSchema.parse({
    purpose: 'weekly_parent_report_v2',
    guardian: {
      accountId: input.recipient.accountId,
      generationCreatedAt: input.recipient.generationCreatedAt,
    },
    weekKey: input.weekKey,
    report: { from: bounds.from, observedAt: input.observedAt },
    recipient: { name: input.recipient.name, email: input.recipient.email },
    children,
    variables: {
      nome: input.recipient.name.trim(),
      criancas: children.map((child) => child.name.trim()).join(', '),
      semana: `${ddmm(input.weekKey.slice(2))} a ${ddmm(localDateSaoPaulo(new Date(input.observedAt)))}`,
      resumo: summary,
      link,
    },
  })
}
