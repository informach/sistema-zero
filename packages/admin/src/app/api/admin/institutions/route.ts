import { isInstitutionKind } from '@sistemazero/core/institutions'
import { forwardUpstream } from '@/server/forward'
import { createInstitution, listInstitutions } from '@/server/institutions'

/** Escolas e parceiras (equipe lê; Admin cria). O gateway e o serviço conferem o papel. */
export async function GET(req: Request) {
  const kind = new URL(req.url).searchParams.get('kind')
  // Tipo fora do vocabulário vira "todas" (o serviço recusaria com 400).
  return forwardUpstream(await listInstitutions(isInstitutionKind(kind) ? kind : undefined))
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createInstitution(json))
}
