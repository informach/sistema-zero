import {
  ASSESSMENT_SHARE_TOKEN_PATTERN,
  AssessmentSharedSummarySchema,
} from '@sistemazero/core/activity-learning'
import { ResumoDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/resumo-do-realizador'
import { Ladrilho } from '@sistemazero/member-shell/components/kids'
import { RefreshCw } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortaDoKids, RecadoDaPorta } from '@/components/kids/entrada/porta'
import { KidsBand } from '@/components/kids/kids-band'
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
      <PortaDoKids inicio="/">
        <RecadoDaPorta
          titulo="Não foi possível abrir o resumo agora"
          figura={<Ladrilho icone={RefreshCw} cor="cinza" />}
          ouvir={null}
        >
          <p className="kz-texto">
            Algo falhou ao buscar este resumo. Recarregue a página em alguns instantes.
          </p>
        </RecadoDaPorta>
      </PortaDoKids>
    )
  const resumo = status === 200 ? AssessmentSharedSummarySchema.safeParse(body) : null
  if (!resumo?.success) notFound()

  return (
    <main data-band="realizador" className="min-h-dvh bg-(--chao)">
      <KidsBand tone="creme">
        <ResumoDoRealizador
          modo="link"
          titulo={resumo.data.title}
          completedAt={resumo.data.completedAt}
          report={resumo.data.report}
          nivelDoLink={resumo.data.level}
          primeiroNome={resumo.data.firstName}
          expiraEm={resumo.data.expiresAt}
        />
      </KidsBand>
    </main>
  )
}
