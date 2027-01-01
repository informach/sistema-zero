import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { z } from 'zod'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { shell } from '@/server/shell-context'

const headers = { 'cache-control': 'private, no-store' }
export async function GET() {
  const session = await shell.session.getSession()
  if (!canViewParentArea(session) || session?.act)
    return Response.json(null, { status: 403, headers })
  const dir = await readParentLearnerDirectory()
  if (dir.kind !== 'ok') return Response.json(null, { status: 503, headers })
  const available = await Promise.all(
    dir.value.map(async (entry) => {
      if (
        entry.kind === 'guarded_profile' &&
        !entry.profile.guardian.permissions.includes('read_progress')
      )
        return null
      const profileId = parentDirectoryProfileId(entry)
      const res = await shell.gateway.gatewayFetchReadonly<{ lessonId: string | null }>(
        '/members/parents/children/' + profileId + '/game-destination',
      )
      if (res.status === 403 || res.status === 404) return null
      const result = z.object({ lessonId: z.string().uuid().nullable() }).safeParse(res.body)
      if (res.status !== 200 || !result.success) throw Error('Não foi possível consultar a aula.')
      return result.data.lessonId ? { profileId, lessonId: result.data.lessonId } : null
    }),
  )
  return Response.json(available.filter(Boolean), { headers })
}
