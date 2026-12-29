import { KeyRound, LockKeyhole, MonitorSmartphone, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { AuthAside, AuthSplitShell } from '@/components/community/auth-split-shell'

/** A tela da área fechada sem o servidor (a página só confere a sessão; a prova monta esta). */
export function BloqueadoTela() {
  return (
    <AuthSplitShell
      aside={
        <AuthAside
          label="Por que a área fechou"
          kicker="Sistema Zero Família"
          title="A área da família fica com os adultos."
          items={[
            { icon: MonitorSmartphone, text: 'Este aparelho foi entregue à criança.' },
            { icon: ShieldCheck, text: 'A área fechou em todas as abas.' },
            { icon: KeyRound, text: 'Para voltar, entre com o seu e-mail.' },
          ]}
        />
      }
    >
      <div className="flex flex-col items-start gap-4">
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-[14px] bg-(--parte-conta-suave) text-(--parte-conta)"
        >
          <LockKeyhole className="size-6" />
        </span>
        <span className="sz-kicker">Sistema Zero Família</span>
        <h1 className="sz-h1-sm text-[clamp(1.3rem,7vw,1.45rem)] sm:text-[1.7rem]">
          A sua área está fechada neste aparelho
        </h1>
        <p className="m-0 text-muted-foreground">
          Este aparelho foi entregue à criança, e a área da família fechou em todas as abas. Para
          voltar, entre de novo com o seu e-mail.
        </p>
        <Link href="/login" className="sz-btn min-h-12 px-6">
          Entrar de novo
        </Link>
      </div>
    </AuthSplitShell>
  )
}
