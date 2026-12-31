import { CircleCheck, Mail, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { AuthAside, AuthSplitShell } from '@/components/community/auth-split-shell'
import { LoginForm } from './login-form'

/**
 * A tela do Entrar sem o servidor (a página confere a sessão e o `next`; a prova de navegador
 * `tests/mesa-entrada-browser.mjs` monta esta mesma tela). Mesa da família, lote 7 (prancha
 * `Login`): o sobretítulo, a frase e os três itens reais na coluna marinha.
 */
export function LoginTela({
  next,
  notice,
  codigo,
}: {
  next: string | null
  notice?: ReactNode
  codigo?: boolean
}) {
  return (
    <AuthSplitShell
      aside={
        <AuthAside
          label="O que você encontra no Sistema Zero Família"
          kicker="Sistema Zero Família"
          title="Continue de onde parou."
          lead="Seus cursos, as crianças e a comunidade ficam aqui, no mesmo lugar."
          items={[
            { icon: Sparkles, text: 'Aulas com o Estúdio ao lado.' },
            { icon: Mail, text: 'Recados com a equipe.' },
            { icon: CircleCheck, text: 'Tudo salvo na sua conta.' },
          ]}
        />
      }
    >
      <LoginForm codigo={codigo} next={next} notice={notice} />
    </AuthSplitShell>
  )
}
