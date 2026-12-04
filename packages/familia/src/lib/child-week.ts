import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import { SKILLS, type SkillId, skillTimesLabel } from '@sistemazero/core/skills'
import { type ChildUsageView, formatUsageDuration } from '@sistemazero/core/usage-time'

/**
 * "A semana do filho" no Início (proposta Família 1.8, tela "Início com filho"), pura. Só fatos que
 * o Members já registra: as aulas da semana, o tempo de uso dos 7 dias, as habilidades marcadas
 * nas aulas e os cursos em andamento. Nada de "sessões" ou "último acesso", que não há registro.
 */

/** A linha embaixo do nome: "2 aulas concluídas · 1 h 20 min em 3 dias". `null` sem nada. */
export function childWeekLine(
  dashboard: ParentDashboard | null,
  usage: ChildUsageView | null,
): string | null {
  const parts: string[] = []
  const lessons = dashboard?.week.lessonsCompleted ?? 0
  if (lessons > 0) parts.push(lessons === 1 ? '1 aula concluída' : `${lessons} aulas concluídas`)
  if (usage && usage.weekSeconds >= 60)
    parts.push(
      `${formatUsageDuration(usage.weekSeconds)} em ${usage.activeDays} ${usage.activeDays === 1 ? 'dia' : 'dias'}`,
    )
  return parts.length ? parts.join(' · ') : null
}

/** Cada habilidade praticada na semana, com o que conta como registro dela. */
export interface PracticedSkill {
  skill: SkillId
  title: string
  times: string
  records: string
}

export function practicedThisWeek(dashboard: ParentDashboard | null): PracticedSkill[] {
  return (dashboard?.skills.week ?? []).map((item) => ({
    skill: item.skill,
    title: SKILLS[item.skill].title,
    times: skillTimesLabel(item.count),
    records: SKILLS[item.skill].records,
  }))
}

/** "Tempo hoje": o usado e, com limite dos pais, a fração dele (0 a 1). */
export function todayUsage(
  usage: ChildUsageView | null,
  dailyLimitMinutes: number | null,
): { used: string; limit: string | null; fraction: number | null } | null {
  if (!usage) return null
  const used = formatUsageDuration(usage.todaySeconds)
  if (!dailyLimitMinutes) return { used, limit: null, fraction: null }
  return {
    used,
    limit: `${dailyLimitMinutes} min`,
    fraction: Math.min(1, usage.todaySeconds / (dailyLimitMinutes * 60)),
  }
}
