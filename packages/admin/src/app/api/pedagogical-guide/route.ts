import { isAgeBand } from '@sistemazero/core/age-bands'
import { indicatorGuideSection } from '@sistemazero/core/pedagogical-guide/indicator-references'
import { guideReferenceCatalog } from '@sistemazero/core/pedagogical-guide/planning'
import { PedagogicalAreaSchema } from '@sistemazero/core/pedagogical-indicators'
import { isAdminRole } from '@/lib/types'
import { getSession } from '@/server/session'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session || !isAdminRole(session.role))
    return Response.json(
      { error: { message: 'Entre com sua conta da equipe.' } },
      { status: session ? 403 : 401 },
    )
  const query = new URL(request.url).searchParams
  const band = query.get('band')
  if (!isAgeBand(band))
    return Response.json({ error: { message: 'Escolha uma faixa válida.' } }, { status: 400 })
  try {
    const result = guideReferenceCatalog(band, {
      query: query.get('q') ?? '',
      section: query.get('area')
        ? indicatorGuideSection(band, PedagogicalAreaSchema.parse(query.get('area')))
        : (query.get('section') ?? ''),
      selected: (query.get('selected') ?? '').split(',').filter(Boolean).slice(0, 4),
    })
    return Response.json(result, { headers: { 'cache-control': 'private, no-store' } })
  } catch {
    return Response.json(
      { error: { message: 'Confira a seção e a faixa do guia.' } },
      { status: 400 },
    )
  }
}
