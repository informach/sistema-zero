import { redirect } from 'next/navigation'
import { AuthAside, AuthSplitShell } from '@/components/community/auth-split-shell'
import { afterLoginHref, safeLoginNext } from '@/lib/login-next'
import { getSession } from '@/server/session'
import { SignupForm } from './signup-form'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Criar a conta', robots: { index: false } }

/**
 * Criar a conta de adulto: a família que chega das portas do funil sem conta. Depois de criada,
 * a pessoa já está dentro e segue pelas boas-vindas até a assinatura (`next`, a mesma lista
 * fechada do login). Criar a conta não assina nada.
 */
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const next = safeLoginNext((await searchParams).next)
  if (await getSession()) redirect(afterLoginHref(next))
  return (
    <AuthSplitShell
      aside={
        <AuthAside
          label="Sobre a conta"
          kicker="Sistema Zero Família"
          title="Cada adulto com a própria conta."
          items={[
            {
              title: 'Comece pela sua conta.',
              text: 'Depois você escolhe a condição do pacote da família e paga.',
            },
            {
              title: 'Entre com senha ou com código.',
              text: 'Com o e-mail, você entra pela senha ou por um código enviado a ele.',
            },
            {
              title: 'As crianças entram pelo Kids.',
              text: 'A criança nunca usa o login de um adulto. Você prepara o acesso dela depois.',
            },
          ]}
        />
      }
    >
      <SignupForm next={next} />
    </AuthSplitShell>
  )
}
