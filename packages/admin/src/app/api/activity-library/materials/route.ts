import { listActivityMaterials, privateResponse } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
export async function GET() {
  return privateResponse(await listActivityMaterials())
}
