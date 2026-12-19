import {
  ASSESSMENT_SHARE_TOKEN_PATTERN,
  AssessmentSharedSummarySchema,
} from '@sistemazero/core/activity-learning'
import { ResumoDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/resumo-do-realizador'
import { RefreshCw } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { KidsRecado } from '@/components/kids/kids-recado'
import { KIDS_SCREEN_BAND } from '@/components/kids/kids-screen'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Resumo do simulado do Sistema Zero',
  description: 'O resumo de um simulado que a pessoa escolheu compartilhar.',
  // Página alcançável anonimamente (o link que a pessoa gerou). NÃO indexar.
  robots: { index: false, follow: false },
  // O token não sai desta página como referência para outros sites.
  referrer: 'no-referrer',
}

/**
 * Página PÚBLICA (sem login) do link do resumo do simulado do Realizador: a pessoa gera o link na
 * área dela (só os acertos e o que treinar, ou também o processo), ele vale 30 dias e pode ser
 * desfeito. Fica FORA do grupo `(app)` (sem menu nem sessão), como `/validar/[id]`. O token vai ao
 * Members no CORPO de um POST pelo servidor (o log de acesso da borda grava o caminho) e nunca é
 * registrado aqui. Token mal formado, vencido, desfeito ou inexistente: o mesmo 404.
 */
export default async function ResumoCompartilhadoPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  if (!ASSESSMENT_SHARE_TOKEN_PATTERN.test(token)) notFound()

  const { status, body } = await shell.members.lookupAssessmentShare(token)
  // 5xx não é veredito: não dizer que o link não existe quando foi só um tropeço.
  if (status >= 500)
    return (
      <main className="flex min-h-dvh flex-col">
        <KidsRecado
          bandClassName={KIDS_SCREEN_BAND}
          art={
            <div className="flex size-16 items-center justify-center rounded-full bg-background text-muted-foreground">
              <RefreshCw className="size-9" aria-hidden />
            </div>
          }
          title="Não foi possível abrir o resumo agora"
        >
          <p>Tivemos um tropeço ao buscar este resumo. Recarregue a página em alguns instantes.</p>
        </KidsRecado>
      </main>
    )
  const resumo = status === 200 ? AssessmentSharedSummarySchema.safeParse(body) : null
  if (!resumo?.success) notFound()

  return (
    <ResumoDoRealizador
      modo="link"
      titulo={resumo.data.title}
      completedAt={resumo.data.completedAt}
      report={resumo.data.report}
      nivelDoLink={resumo.data.level}
      primeiroNome={resumo.data.firstName}
      expiraEm={resumo.data.expiresAt}
    />
  )
}
