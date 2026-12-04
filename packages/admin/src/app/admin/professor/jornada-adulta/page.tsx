import { redirect } from 'next/navigation'
import { creatorJourneyPath } from '@/lib/creator-journey-path'

export const dynamic = 'force-dynamic'

/** Jornada única (J6): a Jornada do Criador tem um editor só; o endereço antigo abre as regras do Família. */
export default async function AdultJourneyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  redirect(creatorJourneyPath(await searchParams, 'familia'))
}
