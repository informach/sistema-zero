import { FamiliaHandoff } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/** O Início dos pais mudou para "Minha família", no Sistema Zero Família. */
export default async function ParentsHomeMovedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <FamiliaHandoff segments={[]} query={await searchParams} />
}
