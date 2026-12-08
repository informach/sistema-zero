import { notFound } from 'next/navigation'
import { getSession } from '@/server/session'
import { TrackEditor } from '../track-editor'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Editar uma trilha da faixa (prancha Adm-Trilha). `?acrescentar=<course|activity>:<id>` traz um
 * item ainda sem trilha para o fim da lista (o "Pôr numa trilha" da matriz).
 */
export default async function TrilhaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ acrescentar?: string | string[] }>
}) {
  const [{ id }, query, session] = await Promise.all([params, searchParams, getSession()])
  // O BFF só aceita uuid; sem isto, um endereço torto ficava no "carregando".
  if (!UUID.test(id)) notFound()
  const acrescentar = Array.isArray(query.acrescentar) ? query.acrescentar[0] : query.acrescentar
  return <TrackEditor trackId={id} currentRole={session?.role ?? ''} append={acrescentar ?? null} />
}
