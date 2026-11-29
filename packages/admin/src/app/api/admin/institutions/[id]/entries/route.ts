import { forwardUpstream } from '@/server/forward'
import { isUuid, notFoundResponse, recordInstitutionEntry } from '@/server/institutions'

/** Registra a entrada de alguém da equipe no espaço, com o motivo (a equipe inteira pode). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isUuid(id)) return forwardUpstream(notFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await recordInstitutionEntry(id, json))
}
