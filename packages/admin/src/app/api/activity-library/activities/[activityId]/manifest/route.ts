import { exportActivityManifest } from '@/server/activity-manifests'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ activityId: string }> }) {
  const { activityId } = await context.params
  return exportActivityManifest(request, activityId)
}
