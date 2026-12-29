import { listRecurringAmountReviews } from '@/server/family-monthly-review-endpoints'

export async function GET(request: Request) {
  return listRecurringAmountReviews(request)
}
