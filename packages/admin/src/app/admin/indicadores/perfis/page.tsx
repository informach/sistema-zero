import { initialPedagogicalIndicatorFilters } from '@sistemazero/core/pedagogical-indicators'
import { buttonVariants } from '@sistemazero/ui/button'
import { PedagogicalIndicatorsPanel } from '@sistemazero/ui/pedagogical-indicators'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AdminHeader } from '@/components/admin/admin-header'
import { canAccessSection } from '@/components/admin/nav'
import { isAdminRole } from '@/lib/types'
import { getSession } from '@/server/session'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Indicadores por perfil pedagógico' }
export default async function PedagogicalIndicatorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await getSession()
  if (
    !session ||
    !isAdminRole(session.role) ||
    !canAccessSection(session.role, '/admin/indicadores')
  )
    redirect('/login')
  const initial = initialPedagogicalIndicatorFilters(await searchParams, new Date())
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Perfis pedagógicos"
        description="Uso e continuidade, aprendizagem observada e condições da experiência. Cada medida conserva sua unidade e seu contexto."
        community={false}
        action={
          <Link
            className={buttonVariants({ variant: 'outline' })}
            href="/admin/indicadores?aba=aprendizagem"
          >
            Voltar aos indicadores
          </Link>
        }
      />
      <PedagogicalIndicatorsPanel
        endpoint="/api/admin/indicators/pedagogical"
        contentsEndpoint="/api/admin/indicators/pedagogical/contents"
        initialFilters={initial.filters}
        initialError={initial.error}
      />
    </div>
  )
}
