import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listParentCatalog, listParentCourses } from '@/server/members'
import { loadParentSaleOffers } from '@/server/parent-course-offers'
import { getSession } from '@/server/session'
import { ParentShell } from '../_components/parent-shell'
import { ParentCoursesView } from './parent-courses-view'

export const dynamic = 'force-dynamic'

/**
 * Cursos para pais (14/11/2026): o catálogo dos cursos com "Para quem: pais" e o progresso da
 * conta. Quem assina a Comunidade tem todos liberados; quem não assina vê os fechados com o
 * caminho para liberar. Falha na leitura mostra indisponibilidade, sem afirmar que a conta não tem cursos.
 */
export default async function ParentCoursesPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  const collection = await listParentCourses().catch(() => null)
  if (collection?.status === 200 && collection.body?.viewMode === 'content_preview')
    return (
      <ParentShell active="cursos" parentName={session.firstName}>
        <CourseCollectionPreview
          skin="parents"
          baseHref="/pais/cursos"
          courses={collection.body.courses}
        />
      </ParentShell>
    )
  if (collection?.status !== 200 || collection.body?.viewMode !== 'study')
    return (
      <ParentShell active="cursos" parentName={session.firstName}>
        <p role="status" className="kids-carta p-6">
          Não foi possível consultar seus cursos agora. Tente atualizar esta página.
        </p>
      </ParentShell>
    )
  const courses = requireStudyCourses(collection.body)
  const catalogRes = await listParentCatalog().catch(() => null)
  const catalog = catalogRes?.status === 200 ? (catalogRes.body?.courses ?? []) : []
  // O preço de cada curso fechado vem da oferta de venda dele no catálogo.
  const offers = await loadParentSaleOffers(catalog)
  return (
    <ParentCoursesView
      parentName={session.firstName}
      catalog={catalog}
      offers={offers}
      mine={courses}
      failed={catalogRes?.status !== 200}
    />
  )
}
