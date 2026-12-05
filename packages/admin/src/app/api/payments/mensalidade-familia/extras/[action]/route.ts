import { familyRiderReviewAction } from '@/server/family-monthly-review-endpoints'

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  return familyRiderReviewAction(request, (await context.params).action)
}
