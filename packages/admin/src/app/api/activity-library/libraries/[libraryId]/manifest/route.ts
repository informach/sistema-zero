import { exportActivityLibraryManifest } from '@/server/activity-manifests'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ libraryId: string }> }) {
  const { libraryId } = await context.params
  return exportActivityLibraryManifest(request, libraryId)
}
