import { listActivityMaterials, privateResponse } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  return privateResponse(await listActivityMaterials(request))
}
