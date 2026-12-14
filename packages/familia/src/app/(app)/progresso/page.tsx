import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { readAdultScoreboard } from '@/lib/adult-scoreboard'
import { bandTrackCards } from '@/lib/learn-shelves'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { ProgressClient } from './progress-client'

export const dynamic = 'force-dynamic'

/**
 * Seu progresso (trilhas por faixa, U2: prancha GF-Adulto): os números (XP, sequência, moedas e a
 * posição no ranking do mês), as trilhas da pessoa (no lugar da Jornada adulta, que saiu), as
 * missões, as conquistas, a sequência e os atalhos. Cada leitura que falha só tira a parte dela.
 */
export default async function ProgressPage() {
  const collection = await shell.members.listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const [session, missions, ranking, tracks] = await Promise.all([
    getSession(),
    shell.members.getMissionsReadonly().catch(() => null),
    // A posição no ranking do mês (o \`/gamification/me\` não traz a colocação).
    shell.members.getRankingReadonly({ limit: 1 }).catch(() => null),
    shell.members.bandTracksReadonly().catch(() => null),
  ])
  const board = readAdultScoreboard(ranking)
  const position = board.state === 'ok' ? (board.data.me?.position ?? null) : board.state
  return (
    <ProgressClient
      readOnly={Boolean(session && isReadonlyImpersonation(session))}
      missions={
        missions?.status === 200 && missions.body?.audience === 'adult'
          ? (missions.body ?? null)
          : null
      }
      monthPosition={position}
      tracks={tracks ? bandTrackCards(tracks) : null}
    />
  )
}
