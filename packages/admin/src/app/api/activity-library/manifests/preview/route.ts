import { previewActivityManifest } from '@/server/activity-manifests'

export const dynamic = 'force-dynamic'

export const POST = (request: Request) => previewActivityManifest(request)
