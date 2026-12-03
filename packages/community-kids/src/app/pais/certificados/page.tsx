import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { ParentShell } from '../_components/parent-shell'
import { PRIMARY_ACTION } from '../_components/parent-ui'

export const dynamic = 'force-dynamic'
export default async function ParentCertificatesPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  return (
    <ParentShell active="cursos" parentName={session.firstName}>
      <section className="flex flex-col gap-6">
        <h1 className="sz-display text-3xl">Meus certificados</h1>
        <p>Certificados dos cursos que você fez na área dos pais.</p>
        <OwnCertificates skin="parents" buttonClassName={PRIMARY_ACTION} />
      </section>
    </ParentShell>
  )
}
