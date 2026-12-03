import { NextResponse } from 'next/server'
import { adminHistoryQuery } from '@/lib/admin-learning-history'
import { forwardUpstream } from '@/server/forward'
import { getMemberRatings } from '@/server/members'

export async function GET(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params
  const query = adminHistoryQuery(req.url)
  if (!query.success)
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Selecione o perfil ou a conta e informe o cursor completo.',
        },
      },
      { status: 400, headers: { 'cache-control': 'private, no-store' } },
    )
  const { status, body } = await getMemberRatings(userId, query.data)
  const response = forwardUpstream({ status, body })
  response.headers.set('cache-control', 'private, no-store')
  return response
}
