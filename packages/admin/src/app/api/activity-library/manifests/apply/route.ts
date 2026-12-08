import { applyActivityManifest } from '@/server/activity-manifests'

export const dynamic = 'force-dynamic'

export const POST = (request: Request) => applyActivityManifest(request)
