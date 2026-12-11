import { guardianReviews } from '@/server/guardian-review'

export const dynamic = 'force-dynamic'
export const GET = guardianReviews.list
export const POST = guardianReviews.prepare
