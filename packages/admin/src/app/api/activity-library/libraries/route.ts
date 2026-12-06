import {
  createActivityLibrary,
  listActivityLibraries,
  privateResponse,
} from '@/server/activity-library'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  return privateResponse(await listActivityLibraries(request))
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  return privateResponse(await createActivityLibrary(body))
}
