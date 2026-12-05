import { SystemLogo } from '@sistemazero/ui/system-logo'
import type { EscolaDeniedReason } from '@/lib/escola-session'
import { LogoutButton } from './logout-button'

const COPY: Record<EscolaDeniedReason, { title: string; text: string }> = {
  'sem-vinculo': {
    title: 'Esta conta não faz parte da equipe de uma escola.',
    text: 'Peça o convite para a gestão da sua escola. Depois de aceitar o convite, entre de novo.',
  },
  'outro-app': {
    title: 'Esta sessão não é do Escola.',
    text: 'Saia e entre de novo pelo Escola, com a conta que recebeu o convite da escola.',
  },
}

/** Quem tem sessão mas não pode usar o Escola: o motivo, o próximo passo e o Sair. */
export function EscolaNoAccess({ reason }: { reason: EscolaDeniedReason }) {
  const copy = COPY[reason]
  return (
    <main className="escola-full">
      <SystemLogo system="escola" surface="claro" className="escola-full-logo" priority />
      <section className="escola-card escola-full-card">
        <h1 className="escola-full-title">{copy.title}</h1>
        <p className="escola-sub">{copy.text}</p>
        <LogoutButton className="escola-btn" />
      </section>
    </main>
  )
}
