import { redirect } from 'next/navigation'
import { creatorJourneyPath } from '@/lib/creator-journey-path'

export const dynamic = 'force-dynamic'

/** Jornada única (J6): a Jornada do Criador tem um editor só; o endereço antigo leva a ele. */
export default async function KidsJourneyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  redirect(creatorJourneyPath(await searchParams))
}
