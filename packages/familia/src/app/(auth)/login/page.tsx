import { CircleCheck, Mail, Sparkles } from 'lucide-react'
import { redirect } from 'next/navigation'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { AuthAside, AuthSplitShell } from '@/components/community/auth-split-shell'
import { safeLoginNext } from '@/lib/login-next'
import { getSession } from '@/server/session'
import { LoginForm } from './login-form'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Entrar' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; next?: string | string[] }>
}) {
  const { erro, next: rawNext } = await searchParams
  // Só as voltas da lista fechada em `login-next` (entrada das portas do funil, destinos da área
  // dos pais e, pela revisão do lote F, o bilhete da escola); o resto vai ao Início.
  const next = safeLoginNext(rawNext)
  const user = await getSession()
  if (user) redirect(next ?? '/')
  return (
    <AuthSplitShell
      aside={
        <AuthAside
          label="O que você encontra no Sistema Zero Família"
          title="Continue de onde parou."
          lead="Acompanhe as crianças, retome seus cursos e participe da comunidade."
          items={[
            { icon: Sparkles, text: 'Aulas com o Estúdio ao lado' },
            { icon: Mail, text: 'Recados com a equipe' },
            { icon: CircleCheck, text: 'Tudo salvo na sua conta' },
          ]}
        />
      }
    >
      <LoginForm
        next={next}
        notice={
          // O link de acesso de suporte (gerado no painel) já foi usado ou venceu.
          erro === 'impersonacao' ? (
            <AuthAlert tone="error">
              <strong>Este link de acesso não vale mais.</strong> Gere um novo no painel da equipe.
            </AuthAlert>
          ) : undefined
        }
      />
    </AuthSplitShell>
  )
}
