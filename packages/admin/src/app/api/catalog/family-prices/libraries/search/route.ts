import { searchFamilyCatalogLibraries } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'
export async function POST(request: Request) {
  const result = forwardUpstream(
    await searchFamilyCatalogLibraries(await request.json().catch(() => null)),
  )
  result.headers.set('cache-control', 'private, no-store')
  return result
}
