import { FamiliaAccountRedirect } from '@/components/kids/familia-handoff'
import { familiaLoginNext } from '@/lib/familia-handoff'

export const dynamic = 'force-dynamic'

/**
 * O login do responsável saiu do Kids (proposta Família #32, fase 1): leva ao login do Família.
 * O `next` só segue quando é um endereço antigo da área dos pais que a tabela do handoff conhece;
 * o resto (a aula da criança, o `child` antigo) fica para trás.
 */
export default async function ParentLoginMovedPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const next = familiaLoginNext((await searchParams).next)
  return <FamiliaAccountRedirect path="/login" query={next ? { next } : {}} />
}
