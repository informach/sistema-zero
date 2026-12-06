import { FamiliaHandoff } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/**
 * O endereço mais antigo do acompanhamento (antes de 11/10/2026). Os links salvos e os e-mails já
 * enviados vão direto às crianças, em Minha família, no Sistema Zero Família.
 */
export default async function ResponsavelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <FamiliaHandoff segments={['familia']} query={await searchParams} />
}
