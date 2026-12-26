import { notFound, redirect } from 'next/navigation'
import { familiaPathFor, familiaUrlFor, familiaUrlWithQuery } from '@/lib/familia-handoff'
import { familiaBaseUrl } from '@/server/familia-url'
import { ContaNoFamilia } from './entrada/conta-no-familia'
import { PortaDoKids } from './entrada/porta'

type Query = Readonly<Record<string, string | string[] | undefined>>

/**
 * O endereço da área dos pais que mudou para o Sistema Zero Família (proposta de 03/12/2026, 1.6).
 * Com o endereço do Família configurado (`COMMUNITY_URL`), leva direto à página nova; sem ele,
 * explica onde fica. A sessão do Família é outra: lá o responsável entra com a mesma conta.
 */
export function FamiliaHandoff({ segments, query }: { segments: readonly string[]; query: Query }) {
  const path = familiaPathFor(segments)
  if (!path) notFound()
  return <FamiliaRedirect target={familiaUrlFor(familiaBaseUrl(), path, query)} />
}

/**
 * As portas de conta do responsável que saíram do Kids (login, esqueci a senha, redefinir a senha
 * e o convite de responsável, fase 1 de 05/12/2026): o mesmo caminho no Família, com a consulta
 * INTEIRA (o código do e-mail vai nela). O `#token=` do convite não chega ao servidor e o
 * navegador o mantém no redirecionamento. Mora dentro da `PortaDoKids`: sem a origem, o aviso é um
 * cartão, não outra página.
 */
export function FamiliaAccountRedirect({ path, query }: { path: string; query: Query }) {
  const target = familiaUrlWithQuery(familiaBaseUrl(), path, query)
  if (target) redirect(target)
  return (
    <ContaNoFamilia
      titulo="A conta do responsável agora fica no Sistema Zero Família"
      frase="Abra o Sistema Zero Família no navegador e entre com o mesmo e-mail. Lá ficam a senha, os convites e tudo o que é da família."
    />
  )
}

/** Redireciona para o Família; sem a origem configurada, a página explica onde fica. */
export function FamiliaRedirect({ target }: { target: string | null }) {
  if (target) redirect(target)
  return (
    <PortaDoKids>
      <ContaNoFamilia
        titulo="A área dos pais agora fica no Sistema Zero Família"
        frase="Abra o Sistema Zero Família no navegador e entre com o mesmo e-mail. Seus filhos, os acessos nos aparelhos e os responsáveis continuam lá, em Minha família."
      />
    </PortaDoKids>
  )
}
