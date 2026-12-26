import { redirect } from 'next/navigation'
import { QuemVaiEntrar } from '@/components/kids/entrada/quem-vai-entrar'
import { entryLinks, entryRedirect } from '@/lib/entry-destination'
import { familiaHref } from '@/server/familia-url'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * A escolha de público é para quem ainda precisa ENTRAR. A sessão válida da criança segue direto
 * para a área dela (ou a aula do link). O responsável entra no Sistema Zero Família (proposta
 * Família #32, fase 1); sem o endereço dele configurado, o cartão abre `/login/responsavel`, que
 * explica onde fica. Serviço de sessão fora do ar não prende ninguém aqui: a escolha aparece.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const { next } = await searchParams
  const session = await getSession().catch(() => null)
  const target = entryRedirect(session, next)
  if (target) redirect(target)
  const links = entryLinks(next)
  const parentHref = familiaHref('/login') ?? '/login/responsavel'
  return <QuemVaiEntrar crianca={links.student} responsavel={parentHref} />
}
