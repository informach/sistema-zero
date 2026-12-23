import { notFound } from 'next/navigation'
import { SalaDeJogo } from '@/components/kids/multiplayer/sala-de-jogo'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Multiplayer na escola (23/12/2026): a sala de um colega da turma (`/escola/sala/<id>?g=<geração>`),
 * depois do pedido aprovado. O jogo vem da sala; quem é da turma decide o serviço de salas a cada
 * lugar. Se a escola encerrar a sala ou tirar o aluno, ele vê o aviso e volta às salas da turma.
 */
export default async function SchoolGameRoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>
  searchParams: Promise<{ g?: string }>
}) {
  const [{ roomId }, { g }] = await Promise.all([params, searchParams])
  const generation = Number(g)
  if (!UUID.test(roomId) || !Number.isSafeInteger(generation) || generation < 1) notFound()
  return <SalaDeJogo escola roomId={roomId.toLowerCase()} generation={generation} />
}
