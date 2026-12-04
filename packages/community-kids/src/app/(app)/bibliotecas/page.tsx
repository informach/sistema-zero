import { Library } from 'lucide-react'
import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { backToSection } from '@/components/kids/nav'
import { getSession } from '@/server/session'
import { LibrariesHome } from './libraries-home'

export const dynamic = 'force-dynamic'

/** Bibliotecas de atividades (P1-11), dentro de Cursos. Sem XP, posto ou ranking. */
export default async function BibliotecasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={backToSection('/bibliotecas')}
          eyebrow="Cursos"
          eyebrowIcon={Library}
          title="Bibliotecas de atividades"
          subtitle="Escolha uma atividade, construa do seu jeito, teste e jogue."
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <LibrariesHome key={session.id} subjectKey={session.id} />
      </KidsBand>
    </>
  )
}
