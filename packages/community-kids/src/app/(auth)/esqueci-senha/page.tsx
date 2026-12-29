import { FamiliaAccountRedirect } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/** O "Esqueci minha senha" do responsável mora no Família (proposta Família #32, fase 1). */
export default async function ForgotPasswordMovedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <FamiliaAccountRedirect path="/esqueci-senha" query={await searchParams} />
}
