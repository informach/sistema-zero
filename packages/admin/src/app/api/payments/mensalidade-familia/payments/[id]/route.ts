import { recurringAmountReviewDetail } from '@/server/family-monthly-review-endpoints'

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return recurringAmountReviewDetail(request, (await context.params).id)
}
