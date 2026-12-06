import { FamiliaAccountRedirect } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/**
 * Criar ou redefinir a senha mora no Família (proposta Família #32, fase 1). Os e-mails já
 * enviados apontam para cá com o código de uso único em `?token=`: a consulta segue inteira.
 */
export default async function ResetPasswordMovedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <FamiliaAccountRedirect path="/redefinir-senha" query={await searchParams} />
}
