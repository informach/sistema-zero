import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'
import { getTeacherThread } from '@/server/teacher-threads'
export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const response = await gatewayFetch(
    `/members/admin/teacher-threads/${encodeURIComponent(id)}/status`,
    {
      method: 'POST',
      body: await req.json().catch(() => null),
    },
  )
  if (response.status !== 200) return forwardUpstream(response)
  return forwardUpstream(await getTeacherThread(id))
}
