import { isCourseCatalog } from '@sistemazero/core/course/distribution'
import { learnerFilterParam, modalityFilterParam } from '@/lib/course-modality'
import { parseLimit, parseOffset } from '@/lib/list-params'
import { forwardUpstream } from '@/server/forward'
import { createCourse, listCourses } from '@/server/members'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const catalog = searchParams.get('catalog')
  if (catalog !== null && !isCourseCatalog(catalog))
    return Response.json(
      { error: { code: 'INVALID_CATALOG', message: 'Escolha um catálogo válido.' } },
      { status: 400 },
    )
  const audienceParam = searchParams.get('audience')
  const { status, body } = await listCourses({
    ...(catalog ? { catalog } : {}),
    q: searchParams.get('q') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    // Seletor global de plataforma: repassa só valores válidos (lixo → sem filtro).
    audience: audienceParam === 'kids' || audienceParam === 'adult' ? audienceParam : undefined,
    // Gravado × ao vivo: mesma régua (lixo → sem filtro). Sem o repasse o filtro seria no-op.
    modality: modalityFilterParam(searchParams.get('modality')),
    learner: learnerFilterParam(searchParams.get('learner')),
    limit: parseLimit(searchParams.get('limit')),
    offset: parseOffset(searchParams.get('offset')),
  })
  return forwardUpstream({ status, body })
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null)
  const { status, body } = await createCourse(json)
  return forwardUpstream({ status, body })
}
