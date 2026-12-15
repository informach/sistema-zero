'use client'

import {
  type ParentDashboard,
  ParentDashboardSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { skillPracticeText } from '@sistemazero/core/skills'
import { parentReportFailure } from '@sistemazero/member-shell/lib/parent-report-source'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'
import { z } from 'zod'

export type ChildrenStats =
  | { state: 'loading' }
  | { state: 'failed'; pending?: boolean }
  | { state: 'ready'; children: ParentDashboard[]; pendingProfileIds?: string[] }

/**
 * O progresso das crianças (XP, sequência, medalhas, a semana, a jornada). Uma consulta por
 * página; falha não derruba a área: cada tela mostra o que tem sem os números.
 */
export function useChildrenStats(enabled = true): ChildrenStats {
  const [stats, setStats] = useState<ChildrenStats>({ state: 'loading' })
  useEffect(() => {
    if (!enabled) return
    let alive = true
    fetch('/api/familia/children-stats')
      .then(async (res) => {
        if (res.ok) return res.json()
        const body: unknown = await res.json().catch(() => null)
        throw parentReportFailure({ status: res.status, body })
      })
      .then((data: unknown) => {
        const body = z
          .object({
            children: z.array(ParentDashboardSchema),
            pendingProfileIds: z.array(IdentityUuidSchema).optional(),
          })
          .strict()
          .parse(data)
        const ids = [
          ...body.children.map((child) => child.profileId),
          ...(body.pendingProfileIds ?? []),
        ]
        if (new Set(ids).size !== ids.length) throw new Error('Acompanhamento duplicado.')
        if (alive) setStats({ state: 'ready', ...body })
      })
      .catch((reason: unknown) => {
        if (alive) setStats({ state: 'failed', pending: reason === 'pending' })
      })
    return () => {
      alive = false
    }
  }, [enabled])
  return enabled ? stats : { state: 'failed' }
}

export function statsFor(stats: ChildrenStats, profileId: string): ParentDashboard | null {
  return stats.state === 'ready'
    ? (stats.children.find((child) => child.profileId === profileId) ?? null)
    : null
}

/** "3 aulas concluídas e 1 jogo publicado." (a semana numa frase, na língua dos pais). */
type WeekPresentation = {
  week?: {
    lessonsCompleted: number
    submissionsSubmitted?: number
    projectsSubmitted?: number
    badgesUnlocked: number
  }
  games?: readonly unknown[] | null
  skills?: { week: Parameters<typeof skillPracticeText>[0] } | null
}
export function weekSentence(child: WeekPresentation | null): string | null {
  const week = child?.week
  if (!week) return null
  const parts: string[] = []
  if (week.lessonsCompleted > 0)
    parts.push(
      week.lessonsCompleted === 1
        ? '1 aula concluída'
        : `${week.lessonsCompleted} aulas concluídas`,
    )
  const games = child.games?.length ?? 0
  if (games > 0) parts.push(games === 1 ? '1 jogo publicado' : `${games} jogos publicados`)
  const submissions = week.submissionsSubmitted ?? week.projectsSubmitted ?? 0
  if (submissions > 0)
    parts.push(submissions === 1 ? '1 entrega enviada' : `${submissions} entregas enviadas`)
  if (week.badgesUnlocked > 0)
    parts.push(
      week.badgesUnlocked === 1 ? '1 medalha nova' : `${week.badgesUnlocked} medalhas novas`,
    )
  if (!parts.length) return null
  if (parts.length === 1) return `${parts[0]}.`
  return `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}.`
}

/**
 * As habilidades mais praticadas na semana (Mapa de habilidades, lote 6), no meio da frase:
 * "praticou testar e corrigir e pensar em passos." Sem nada marcado praticado, `null`.
 */
export function weekPracticeSentence(child: WeekPresentation | null): string | null {
  const text = child?.skills ? skillPracticeText(child.skills.week) : null
  return text ? `praticou ${text}.` : null
}

/** A frase da semana inteira: o que a criança fez e o que praticou. */
export function weekWithPractice(child: WeekPresentation | null): string | null {
  const week = weekSentence(child)
  const practice = weekPracticeSentence(child)
  if (!practice) return week
  if (!week) return practice
  return `${week} ${practice.charAt(0).toUpperCase()}${practice.slice(1)}`
}
