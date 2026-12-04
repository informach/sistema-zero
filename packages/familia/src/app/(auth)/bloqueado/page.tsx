import { LockKeyhole } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AuthHeading, AuthSplitShell } from '@/components/community/auth-split-shell'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Área da família fechada', robots: { index: false } }

/**
 * Onde cai a aba do Família depois que este aparelho foi entregue à criança (proposta Família,
 * 1.7): a sessão adulta já foi revogada no servidor e esta página não mostra nada da família.
 * Voltar é um login novo. Com uma sessão de novo (outra aba entrou), segue para o Início.
 */
export default async function FamiliaBloqueadaPage() {
  if (await getSession()) redirect('/')
  return (
    <AuthSplitShell>
      <div className="flex flex-col gap-6">
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-2xl bg-(--acao-tint) text-(--acao-texto)"
        >
          <LockKeyhole className="size-6" />
        </span>
        <AuthHeading
          kicker="Sistema Zero Família"
          title="A sua área está fechada neste aparelho"
          lead="Este aparelho foi entregue à criança, e a área da família fechou em todas as abas. Para voltar, entre de novo com o seu e-mail."
        />
        <Link href="/login" className="sz-btn min-h-12 self-start px-6">
          Entrar de novo
        </Link>
      </div>
    </AuthSplitShell>
  )
}
