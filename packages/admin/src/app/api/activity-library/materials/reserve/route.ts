import { privateResponse, reserveActivityMaterial } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  return privateResponse(await reserveActivityMaterial(body))
}
