import { LiveCatalog } from '@sistemazero/member-shell/components/live/live-catalog'
import { CalendarDays } from 'lucide-react'
import { OficinasDoExplorador } from '@/components/kids/explorador/espaco/oficinas'
import { ComoParticipar } from '@/components/kids/inventor/como-participar'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { altoDoCaminho } from '@/components/kids/moldura/lugares'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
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
    : band === 'inventor'
      ? 'Aulas ao vivo com a equipe. Você escolhe como participar.'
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
  const { titulo, voltar } = altoDoCaminho('/oficinas', band)
  const session = band === 'inventor' ? await getSession().catch(() => null) : null
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo={titulo}
        frase={subtitle}
        fala={['Oficinas ao vivo', subtitle]}
        voltar={voltar}
        numeros={band === 'inventor' ? <NumerosDaPagina /> : null}
      />
      {/* As Oficinas do Inventor (11/12/2026, prancha P12): "Como você quer participar" primeiro. */}
      {band === 'inventor' ? <ComoParticipar viewerId={session?.id ?? null} /> : null}
      {catalogo}
    </KidsBand>
  )
}
