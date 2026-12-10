import { SystemLogo } from '@sistemazero/ui/system-logo'
import { PasswordForm } from './password-form'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Criar ou recuperar senha' }

/**
 * Criar a primeira senha ou trocar a esquecida, com um código no e-mail (as rotas do member-shell
 * que o "Esqueci minha senha" do Família usa). A senha é opcional no Escola: o login também entra
 * só com o código.
 */
export default function PasswordPage() {
  return (
    <main className="escola-full">
      <SystemLogo system="escola" surface="claro" className="escola-full-logo" priority />
      <section className="escola-card escola-full-card" aria-labelledby="senha-titulo">
        <h1 id="senha-titulo" className="escola-full-title">
          Criar ou recuperar senha
        </h1>
        <p className="escola-sub">
          Você recebe um código no e-mail e escolhe a senha nova. A senha é opcional: dá para entrar
          só com o código.
        </p>
        <PasswordForm />
      </section>
    </main>
  )
}
