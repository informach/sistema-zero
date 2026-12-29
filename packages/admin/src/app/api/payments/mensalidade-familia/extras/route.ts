import { listFamilyRiderReviews } from '@/server/family-monthly-review-endpoints'

export async function GET(request: Request) {
  return listFamilyRiderReviews(request)
}
