import { activityTrackImport } from '@/server/activity-track-import'
export const dynamic = 'force-dynamic'
export const POST = (request: Request) => activityTrackImport(request, 'preview')
