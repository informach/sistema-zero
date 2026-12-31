import { notFound, redirect } from 'next/navigation'
import { origemDaAtividade } from '@/components/kids/explorador/volta-ao-mapa'
import { studioRecordedSpeechAllowed } from '@/lib/recorded-speech'
import { getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { AttemptPlayer } from './attempt-player'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Player de uma tentativa (P1-11): construir, conferir, jogar e fechar. */
export default async function TentativaPage({
  params,
  searchParams,
}: {
  params: Promise<{ attemptId: string }>
  searchParams: Promise<{ de?: string; rodada?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { attemptId } = await params
  if (!UUID.test(attemptId)) notFound()
  const { de, rodada } = await searchParams
  const origin = origemDaAtividade(de)
  // O "Falar" do item c do simulado do Inventor e do Arquiteto: a chave "Falas gravadas" dos pais, a mesma régua do
  // Estúdio. A leitura é a do layout (a mesma requisição, em cache).
  const gamification = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  const gravarFala = studioRecordedSpeechAllowed(
    session,
    gamification?.status === 200 ? gamification.body : null,
  )
  // A banda e o voltar ficam no player: o jogo da Faísca abre em tela de jogo, na cor da ilha.
  // No jogo o Ouvir fica nas sete faixas (`pecas.css`): a pergunta é sempre falada.
  return (
    <div className="contents" data-ouvir="sempre">
      <AttemptPlayer
        level={rodada && /^[123]$/.test(rodada) ? Number(rodada) - 1 : undefined}
        key={`${session.id}:${attemptId}`}
        attemptId={attemptId}
        from={origin}
        viewerId={session.id}
        gravarFala={gravarFala}
      />
    </div>
  )
}
