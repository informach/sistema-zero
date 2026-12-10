import { SystemLogo } from '@sistemazero/ui/system-logo'
import type { EscolaDeniedReason } from '@/lib/escola-session'
import { LogoutButton } from './logout-button'
import { RetryButton } from './retry-button'

/** Por que a pessoa com sessão não entra: recusada (o motivo) ou não confirmada agora. */
export type EscolaNoAccessReason = EscolaDeniedReason | 'sem-confirmacao'

const COPY: Record<EscolaNoAccessReason, { title: string; text: string }> = {
  'sem-vinculo': {
    title: 'Esta conta não faz parte da equipe de uma escola.',
    text: 'Peça o convite para a gestão da sua escola. Depois de aceitar o convite, entre de novo.',
  },
  'outro-app': {
    title: 'Esta sessão não é do Escola.',
    text: 'Saia e entre de novo pelo Escola, com a conta que recebeu o convite da escola.',
  },
  // O access venceu e o proxy não conseguiu renovar (Auth ou rede fora do ar).
  'sem-confirmacao': {
    title: 'Não foi possível confirmar o seu acesso agora.',
    text: 'O acesso está fora do ar ou demorou para responder. Tente de novo em alguns instantes.',
  },
}

/** Quem tem sessão mas não pode usar o Escola: o motivo, o próximo passo e o Sair. */
export function EscolaNoAccess({ reason }: { reason: EscolaNoAccessReason }) {
  const copy = COPY[reason]
  return (
    <main className="escola-full">
      <SystemLogo system="escola" surface="claro" className="escola-full-logo" priority />
      <section className="escola-card escola-full-card">
        <h1 className="escola-full-title">{copy.title}</h1>
        <p className="escola-sub">{copy.text}</p>
        {reason === 'sem-confirmacao' ? <RetryButton className="escola-btn" /> : null}
        <LogoutButton className={reason === 'sem-confirmacao' ? 'escola-link' : 'escola-btn'} />
      </section>
    </main>
  )
}
