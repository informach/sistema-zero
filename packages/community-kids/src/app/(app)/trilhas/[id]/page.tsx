import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { notFound, redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { Trilha } from '@/components/kids/trilha/tela'
import { bandName, nomeCurtoDaTrilha } from '@/lib/band-tracks'
import { desafioDaTrilha, rotuloDaTrilha } from '@/lib/trilha'
import { XP_SOURCE_VALUES } from '@/lib/xp-sources'
import { ageBandsReadonly, bandTrackReadonly, bandTracksReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Uma trilha: lê as etapas, os desafios da mesma área e a visualização guardada, e entrega à tela. */
export default async function TrilhaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const [track, trilhas, catalogo, plataforma, preferencias] = await Promise.all([
    bandTrackReadonly(id),
    bandTracksReadonly(),
    ageBandsReadonly(),
    getKidsPlatformContext(),
    getPlatformPreferences(),
  ])
  // A trilha que não aparece para a criança não existe para ela.
  if (track === 'not-found') notFound()
  if (!track) throw new Error('Não foi possível abrir a trilha agora. Tente de novo.')
  // Sem faixa conhecida, a tela é a do meio.
  const faixa = plataforma.presentationBand ?? 'construtor'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      {/* O nome da trilha mora no bloco verde, que é o título da página. */}
      <AltoDaPagina titulo={null} fala={null} voltar={voltarPara('/trilhas')} />
      <Trilha
        key={`${session.id}:${track.id}`}
        track={track}
        nome={nomeCurtoDaTrilha(track.name)}
        rotulo={rotuloDaTrilha(faixa, track.ageBand && bandName(track.ageBand, catalogo))}
        faixa={faixa}
        nivelPara={trilhas?.band.band ?? null}
        viewerId={session.id}
        vista={preferencias?.trackView}
        readOnly={isReadonlyImpersonation(session)}
        desafio={desafioDaTrilha(track, trilhas, catalogo)}
        xpDaTrilha={XP_SOURCE_VALUES.trilha}
      />
    </KidsBand>
  )
}
