import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { composeMemberToolUsage } from '@/lib/member-tool-usage-bff'
import { forwardUpstream } from '@/server/forward'
import { getMemberToolUsage } from '@/server/members'
export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params,
    id = IdentityUuidSchema.safeParse(userId),
    query = new URL(request.url).searchParams
  const kind = query.get('subjectKind')
  if (
    !id.success ||
    query.size !== 1 ||
    query.getAll('subjectKind').length !== 1 ||
    (kind !== 'adult_account' && kind !== 'learner_profile')
  )
    return Response.json(
      {
        error: { code: 'VALIDATION_ERROR', message: 'Selecione o aprendiz e seu tipo de perfil.' },
      },
      { status: 400, headers: { 'cache-control': 'private, no-store' } },
    )
  const subject: LearningSubject =
    kind === 'adult_account' ? { kind, accountId: id.data } : { kind, profileId: id.data }
  const response = forwardUpstream(await composeMemberToolUsage(subject, getMemberToolUsage))
  response.headers.set('cache-control', 'private, no-store')
  return response
}
