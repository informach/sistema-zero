import { permanentRedirect } from 'next/navigation'

/**
 * A trilha editorial antiga virou a trilha por faixa (T6: a mesma trilha, o mesmo id), aberta em
 * `/trilhas/<id>`. O endereço antigo leva para lá.
 */
export default async function KidsTrackPage({
  params,
}: {
  params: Promise<{ track: string }>
}): Promise<never> {
  const { track } = await params
  permanentRedirect(`/trilhas/${encodeURIComponent(track)}`)
}
