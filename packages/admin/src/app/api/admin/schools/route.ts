import { forwardUpstream } from '@/server/forward'
import { createSchool, listSchools } from '@/server/schools'

/** As escolas, 20 por página, com o resumo de vagas e cobranças (equipe lê). */
export async function GET(req: Request) {
  const raw = Number(new URL(req.url).searchParams.get('page') ?? '1')
  const page = Number.isSafeInteger(raw) && raw >= 1 ? raw : 1
  return forwardUpstream(await listSchools(page))
}

/** Cria a escola com o nome da unidade (Admin). */
export async function POST(req: Request) {
  const json = await req.json().catch(() => null)
  return forwardUpstream(await createSchool(json))
}
