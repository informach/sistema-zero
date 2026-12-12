import { pedagogicalIndicatorsRequest } from '@/server/pedagogical-indicators'
export const dynamic = 'force-dynamic'
export async function GET(request: Request, context: { params: Promise<{ classId: string }> }) {
  return pedagogicalIndicatorsRequest(request, (await context.params).classId, false)
}
