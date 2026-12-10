import { ActivityLearningPanel } from '@sistemazero/member-shell/components/activity-library/activity-learning-panel'
import { Library } from 'lucide-react'
import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { LearningOrientation } from '@/components/kids/learning-orientation'
import { backToSection } from '@/components/kids/nav'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { LibrariesHome } from './libraries-home'

export const dynamic = 'force-dynamic'

/**
 * Atividades (P1-11; proposta Família, Etapa 3): Minhas bibliotecas, Para fazer e Continuar,
 * dentro de Cursos. Sem XP, posto, ranking, preço ou compra.
 */
export default async function BibliotecasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const platform = await getKidsPlatformContext()
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={backToSection('/bibliotecas')}
          eyebrow="Cursos"
          eyebrowIcon={Library}
          title="Atividades"
          subtitle="Escolha uma atividade, construa do seu jeito, teste e jogue."
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <LearningOrientation band={platform.presentationBand} />
        <LibrariesHome key={session.id} subjectKey={session.id} />
        <details className="mt-8">
          <summary className="min-h-11 cursor-pointer font-semibold">O que foi praticado</summary>
          <ActivityLearningPanel
            endpoint="/api/bibliotecas/acompanhamento"
            subjectKey={session.id}
          />
        </details>
      </KidsBand>
    </>
  )
}
