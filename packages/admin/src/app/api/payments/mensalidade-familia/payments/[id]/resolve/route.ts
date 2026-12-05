import { resolveRecurringAmount } from '@/server/family-monthly-review-endpoints'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return resolveRecurringAmount(request, (await context.params).id)
}
