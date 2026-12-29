import { getHelpQueueSummary } from '@/server/help-routing'

/** P1-14: resumo da fila de ajuda (contagens). */
export async function GET() {
  return getHelpQueueSummary()
}
