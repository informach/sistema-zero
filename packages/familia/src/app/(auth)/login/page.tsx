import { standaloneFamilyCourse } from '@sistemazero/core/course/family-standalone-courses'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { loginMetadata } from '@/lib/course-preview'
import { cursoDeRetorno, entradaCurso } from '@/lib/entrada-curso'
import { afterLoginHref, safeLoginNext } from '@/lib/login-next'
import { getSession } from '@/server/session'
import { LoginForm } from './login-form'
import { LoginTela } from './login-tela'

export const dynamic = 'force-dynamic'
type LoginProps = {
  searchParams: Promise<{ pedido?: string; modo?: string; erro?: string; next?: string | string[] }>
}

export async function generateMetadata({ searchParams }: LoginProps) {
  return loginMetadata((await searchParams).next, process.env.APP_PUBLIC_URL)
}

export default async function LoginPage({ searchParams }: LoginProps) {
  const { pedido, modo, erro, next: rawNext } = await searchParams
  // Só as voltas da lista fechada em `login-next` (entrada das portas do funil, destinos da área
  // dos pais e, pela revisão do lote F, o bilhete da escola); o resto vai ao Início.
  const next = safeLoginNext(rawNext)
  const user = await getSession()
  const slug =
    process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
    process.env.RAILWAY_ENVIRONMENT_NAME === 'production'
      ? cursoDeRetorno(next)
      : undefined
  if (user) redirect(slug ? afterLoginHref(next) : (next ?? '/'))
  const curso = slug && entradaCurso(slug)
  if (slug && curso) {
    let email = ''
    if (pedido) {
      try {
        const handoff = JSON.parse((await cookies()).get('entrada-curso')?.value ?? 'null')
        if (handoff?.id === pedido && handoff.next === next && typeof handoff.email === 'string')
          email = handoff.email
      } catch {
        /* Cookie incompleto: confirmar o endereço novamente. */
      }
    }
    return (
      <main className="min-h-screen bg-background pb-10">
        <header className="bg-(--escuro) px-5 py-4 text-(--texto-claro)">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <strong className="text-xl">Sistema Zero · Família</strong>
            <a className="font-bold underline" href="/ajuda/entrar">
              Ajuda
            </a>
          </div>
        </header>
        <div className="mx-auto grid max-w-5xl items-start gap-5 px-4 py-6 sm:px-8 md:grid-cols-[.86fr_1.14fr] md:gap-8 md:py-14">
          <aside className="sz-card overflow-hidden max-md:flex max-md:items-center">
            <img
              src={curso.cover}
              alt=""
              className="max-h-60 w-full bg-(--parte-aprender-suave) object-contain max-md:w-24"
            />
            <div className="grid gap-2 p-4 md:p-7">
              <span className="sz-kicker">Com {curso.name}</span>
              <h2 className="sz-h2 max-md:text-base">{standaloneFamilyCourse(slug)?.title}</h2>
              <p className="max-md:hidden">{curso.question}</p>
            </div>
          </aside>
          <section className="sz-card p-5 sm:p-8">
            <LoginForm
              next={next}
              curso
              pedido={typeof pedido === 'string' ? pedido : undefined}
              emailInicial={email}
              senha={modo === 'senha'}
              notice={
                erro === 'limite' || erro === 'codigo' ? (
                  <AuthAlert tone="error">
                    {erro === 'limite'
                      ? 'Aguarde um pouco antes de tentar de novo.'
                      : 'Não conseguimos enviar o código. Confira o e-mail e tente novamente.'}
                  </AuthAlert>
                ) : undefined
              }
            />
          </section>
        </div>
      </main>
    )
  }
  return (
    <LoginTela
      codigo={modo === 'codigo'}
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
  )
}
