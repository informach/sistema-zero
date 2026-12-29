import { SalaDoJogoPublicado } from '@sistemazero/member-shell/components/multiplayer/sala-do-jogo-publicado'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { multiplayerControlsOffered } from '@/server/multiplayer-controls'
import { adultMayOpenPublicationRoom } from '@/server/multiplayer-publication'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Jogar junto',
  robots: { index: false, follow: false },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * MP-45: a sala do jogo publicado no Mural, aberta pelo adulto a partir da página do jogo
 * (`/jogar/<id>`, botão "Jogar junto"): o autor ou, desde 28/12/2026, quem joga o jogo de outro
 * autor (o autor continua com o crédito). A tela é a da aba "Jogar junto" do Estúdio; o convite leva
 * à página do convite do Kids deste ambiente (quem é chamado entra por lá; o adulto segue de lá
 * para o convite do Família). Sem o Multiplayer aberto para as famílias, a página não existe; sem
 * sessão adulta própria, volta para o jogo.
 */
export default async function SalaDoJogoPage({ params }: { params: Promise<{ id: string }> }) {
  if (!multiplayerControlsOffered()) notFound()
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const playId = id.toLowerCase()
  const session = await getSession().catch(() => null)
  if (!session) redirect('/login')
  const sala = await adultMayOpenPublicationRoom(session, playId)
  if (!sala) redirect(`/jogar/${playId}`)
  return (
    <div data-sz-public-player className="contents">
      <SalaDoJogoPublicado
        playId={playId}
        conviteOrigem={sala.conviteOrigem}
        deOutraPessoa={!sala.autor}
      />
    </div>
  )
}
