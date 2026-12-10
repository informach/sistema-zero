import { LiveCatalog } from '@sistemazero/member-shell/components/live/live-catalog'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { CalendarDays, Users } from 'lucide-react'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { getKidsPlatformContext } from '@/server/platform-context'

export default async function WorkshopsPage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  const young = band === 'faisca' || band === 'explorador'
  const subtitle = young
    ? 'Veja o encontro de hoje. A equipe mostra o que fazer e você pode pedir ajuda.'
    : band === 'realizador'
      ? 'Encontros para desenvolver projetos com orientação. Os fundamentos e o apoio continuam disponíveis.'
      : 'Crie junto com uma turma pequena, teste escolhas e converse sobre o projeto.'
  return (
    <KidsBand tone="creme">
      <KidsPageHeader
        eyebrow="Ao vivo"
        eyebrowIcon={Users}
        title="Oficinas ao vivo"
        subtitle={subtitle}
        actions={<ZappyOuvirButton textos={['Oficinas ao vivo', subtitle]} />}
      />
      <div className="mt-8">
        <LiveCatalog
          empty={
            <KidsEmptyState
              icon={CalendarDays}
              titleAs="h2"
              title="Sua próxima oficina vai aparecer aqui"
              description="Os encontros aparecem aqui quando houver uma vaga confirmada para este perfil. Você pode consultar Recados ou pedir orientação à equipe."
            />
          }
        />
      </div>
    </KidsBand>
  )
}
