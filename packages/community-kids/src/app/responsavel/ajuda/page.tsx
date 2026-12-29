import { FamiliaHandoff } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/**
 * Os avisos de resposta do atendimento já enviados por e-mail apontam para cá: o
 * redirecionamento leva à Ajuda do Sistema Zero Família.
 */
export default async function AjudaDoResponsavelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <FamiliaHandoff segments={['ajuda']} query={await searchParams} />
}
