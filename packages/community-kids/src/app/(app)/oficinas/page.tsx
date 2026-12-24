import { LiveCatalog } from '@sistemazero/member-shell/components/live/live-catalog'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { CalendarDays, Users } from 'lucide-react'
import { OficinasDoExplorador } from '@/components/kids/explorador/espaco/oficinas'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
import { ComoParticipar } from '@/components/kids/inventor/como-participar'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { bandVisual } from '@/lib/band-visual'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export default async function WorkshopsPage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  // O Explorador tem a agenda em uma tela própria (proposta de 24/12/2026).
  if (bandVisual(band) === 'explorador')
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <OficinasDoExplorador />
      </KidsBand>
    )
  const young = band === 'faisca'
  const subtitle = young
    ? 'Veja o encontro de hoje. A equipe mostra o que fazer e você pode pedir ajuda.'
    : band === 'realizador'
      ? 'Encontros para desenvolver projetos com orientação. Os fundamentos e o apoio continuam disponíveis.'
      : 'Crie junto com uma turma pequena, teste escolhas e converse sobre o projeto.'
  const catalogo = (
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
  )
  if (bandVisual(band) === 'inventor') {
    // As Oficinas do Inventor (proposta visual de 11/12/2026, prancha P12): o topo do jeito de
    // projeto e "Como você quer participar" antes das oficinas.
    const session = await getSession().catch(() => null)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <ConstrutorTopo
          titulo="Oficinas"
          frase="Aulas ao vivo com a equipe. Você escolhe como participar."
        />
        <ComoParticipar viewerId={session?.id ?? null} />
        {catalogo}
      </KidsBand>
    )
  }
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
