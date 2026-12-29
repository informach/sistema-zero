import { isAgeBand } from '@sistemazero/core/age-bands'
import { indicatorGuideSection } from '@sistemazero/core/pedagogical-guide/indicator-references'
import { guideReferenceCatalog } from '@sistemazero/core/pedagogical-guide/planning'
import { PedagogicalAreaSchema } from '@sistemazero/core/pedagogical-indicators'
import { readEscolaAccess } from '@/server/escola'

export async function GET(request: Request) {
  const access = await readEscolaAccess()
  if (access.state !== 'ok')
    return Response.json(
      { error: { message: 'Entre com sua conta da escola para consultar o guia.' } },
      { status: access.state === 'unavailable' ? 503 : 403 },
    )
  const query = new URL(request.url).searchParams
  const band = query.get('band')
  if (!isAgeBand(band))
    return Response.json({ error: { message: 'Escolha uma faixa válida.' } }, { status: 400 })
  try {
    return Response.json(
      guideReferenceCatalog(band, {
        query: query.get('q') ?? '',
        section: query.get('area')
          ? indicatorGuideSection(band, PedagogicalAreaSchema.parse(query.get('area')))
          : (query.get('section') ?? ''),
        selected: (query.get('selected') ?? '').split(',').filter(Boolean).slice(0, 4),
      }),
      { headers: { 'cache-control': 'private, no-store' } },
    )
  } catch {
    return Response.json(
      { error: { message: 'Confira a seção e a faixa do guia.' } },
      { status: 400 },
    )
  }
}
