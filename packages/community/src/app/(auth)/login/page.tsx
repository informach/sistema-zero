import { AREA_TEXTS } from '@sistemazero/core/institutions'
import { redirect } from 'next/navigation'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { AuthAside, AuthSplitShell } from '@/components/community/auth-split-shell'
import { isInstitutionAreaPath } from '@/lib/institution-area'
import { INVITATION_PAGE, safeReturnPath } from '@/lib/institution-invitation'
import { getSession } from '@/server/session'
import { LoginForm } from './login-form'

export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; voltar?: string | string[] }>
}) {
  const { erro, voltar } = await searchParams
  // Para onde voltar depois de entrar (o convite de uma instituição e a área das instituições;
  // ver a régua).
  const returnTo = safeReturnPath(typeof voltar === 'string' ? voltar : null)
  const user = await getSession()
  if (user) redirect(returnTo ?? '/')
  return (
    <AuthSplitShell
      aside={
        <AuthAside
          label="O que você encontra na comunidade"
          kicker="Continue de onde parou"
          title="Bom ver você de novo."
          lead="Seus jogos estão do jeito que você deixou. As aulas, os recados da equipe e o Mural esperam por você aqui dentro."
          items={[
            {
              title: 'Aulas com o Estúdio ao lado.',
              text: 'Você assiste e monta o seu jogo na mesma tela.',
            },
            {
              title: 'Recados com a equipe.',
              text: 'Mande a dúvida da própria aula e a resposta chega nos Recados.',
            },
            {
              title: 'Tudo salvo na sua conta.',
              text: 'Você continua de onde parou, em qualquer computador.',
            },
          ]}
        />
      }
    >
      <LoginForm
        returnTo={returnTo ?? undefined}
        notice={
          // O link de acesso de suporte (gerado no painel) já foi usado ou venceu.
          erro === 'impersonacao' ? (
            <AuthAlert tone="error">
              <strong>Este link de acesso não vale mais.</strong> Gere um novo no painel da equipe.
            </AuthAlert>
          ) : isInstitutionAreaPath(returnTo) ? (
            // Veio da área das instituições (o `/entrar` do site; Famílias e Escolas, lote 19).
            <AuthAlert tone="info" live={false}>
              {AREA_TEXTS.loginNotice}
            </AuthAlert>
          ) : returnTo?.startsWith(INVITATION_PAGE) ? (
            // Veio do convite de uma instituição (Famílias e Escolas, lote 11).
            <AuthAlert tone="info" live={false}>
              <strong>Entre com o e-mail que recebeu o convite.</strong> Depois de entrar, você
              volta ao convite para aceitar.
            </AuthAlert>
          ) : undefined
        }
      />
    </AuthSplitShell>
  )
}
