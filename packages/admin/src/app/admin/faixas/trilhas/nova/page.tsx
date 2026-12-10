import { getSession } from '@/server/session'
import { TrackEditor } from '../track-editor'

export const dynamic = 'force-dynamic'

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/** Nova trilha: a célula "criar" da matriz chega com `?area=&faixa=` já escolhidas. */
export default async function NovaTrilhaPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string | string[]; faixa?: string | string[] }>
}) {
  const [query, session] = await Promise.all([searchParams, getSession()])
  return (
    <TrackEditor
      trackId={null}
      currentRole={session?.role ?? ''}
      initial={{ area: first(query.area) ?? null, faixa: first(query.faixa) ?? null }}
    />
  )
}
