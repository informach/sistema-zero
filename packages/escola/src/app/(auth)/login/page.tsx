import { SystemLogo } from '@sistemazero/ui/system-logo'
import { redirect } from 'next/navigation'
import { safeEscolaNext } from '@/lib/escola-next'
import { readEscolaAccess } from '@/server/escola'
import { LoginForm } from './login-form'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Entrar' }

/**
 * Entrar no Escola. Quem já tem uma sessão válida do Escola vai direto para a página pedida (`next`,
 * do proxy ou das páginas) ou para a primeira tela. Uma sessão recusada (outra conta, sem vínculo)
 * ou não confirmada não redireciona: o login novo troca os cookies.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const { next: raw } = await searchParams
  const next = safeEscolaNext(typeof raw === 'string' ? raw : null)
  const access = await readEscolaAccess()
  if (access.state === 'ok') redirect(next ?? '/')
  return (
    <main className="escola-full">
      <SystemLogo system="escola" surface="claro" className="escola-full-logo" priority />
      <section className="escola-card escola-full-card" aria-labelledby="entrar-titulo">
        <h1 id="entrar-titulo" className="escola-full-title">
          Entrar no Escola
        </h1>
        <p className="escola-sub">Use o e-mail em que você recebeu o convite da escola.</p>
        <LoginForm next={next} />
        <p className="escola-alert">
          O Escola é da equipe da escola: gestão, coordenação e professores, cada um com a própria
          conta. A senha é opcional: dá para entrar só com o código no e-mail.
        </p>
      </section>
    </main>
  )
}
