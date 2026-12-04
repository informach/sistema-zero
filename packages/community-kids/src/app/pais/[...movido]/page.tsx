import { FamiliaHandoff } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/**
 * Os endereços da área dos pais que mudaram para o Família (a lista mora em
 * `lib/familia-handoff.ts`). As páginas que ficaram no Kids têm rota própria e vencem esta.
 */
export default async function ParentsMovedPage({
  params,
  searchParams,
}: {
  params: Promise<{ movido: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { movido } = await params
  return (
    <FamiliaHandoff
      segments={movido.map((part) => decodeURIComponent(part))}
      query={await searchParams}
    />
  )
}
