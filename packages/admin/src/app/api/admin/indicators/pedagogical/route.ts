import { pedagogicalIndicatorsRequest } from '@/server/pedagogical-indicators'
export const dynamic = 'force-dynamic'
export function GET(request: Request) {
  return pedagogicalIndicatorsRequest(request, false)
}
