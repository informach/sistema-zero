import { creatorJourneyTab } from '@/lib/creator-journey-path'
import { CreatorJourneyWorkspace } from './creator-journey-workspace'

export const dynamic = 'force-dynamic'

/** Jornada única (J6): um editor só para a Jornada do Criador, independente da lente. */
export default async function CreatorJourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string | string[]; preparacao?: string | string[] }>
}) {
  const params = await searchParams
  const tab = Array.isArray(params.aba) ? params.aba[0] : params.aba
  return (
    <CreatorJourneyWorkspace
      initialTab={creatorJourneyTab(tab)}
      initialPreparation={params.preparacao}
    />
  )
}
