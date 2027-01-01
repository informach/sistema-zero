import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { demoResumeUrl } from '@sistemazero/member-shell/lib/demo-resume'
import { PageBand, PageBody } from '@/components/community/page'
import { DemoClient } from '@/components/familia/learn/libraries/demo-client'
import { libraryChildHref, uuidParam } from '@/lib/activity-libraries'
import { demoDocumentRead } from '@/lib/demo-document'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Aprender › Bibliotecas › Experimentar como adulto (proposta Família, Etapa 3): o responsável faz
 * a atividade na própria conta para conhecê-la, sem concluir pelo filho. A criança só diz qual
 * licença dá acesso; nada aqui vira tentativa, conclusão ou progresso dela. O servidor confere a
 * guarda, a licença e a versão para casa em cada leitura e gravação.
 */
export default async function ExperimentarPage({
  searchParams,
}: {
  searchParams: Promise<{
    crianca?: string | string[]
    revisao?: string | string[]
    variante?: string | string[]
  }>
}) {
  const session = await getSession()
  const parent = canViewParentArea(session)
  const viewerId = session?.id ?? null
  const directory = parent ? await readParentLearnerDirectory().catch(() => null) : null
  const query = await searchParams
  const children =
    directory?.kind === 'ok'
      ? directory.value.map((entry) => ({
          id: parentDirectoryProfileId(entry),
          name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
        }))
      : []
  const requested = typeof query.crianca === 'string' ? query.crianca : null
  // Só uma criança da própria família (diretório da guarda); a escolha nunca cai noutra.
  const child = children.find((kid) => kid.id === requested) ?? null
  const revisionId = uuidParam(query.revisao)
  const variantId = uuidParam(query.variante)
  const back = child
    ? libraryChildHref(FAMILIA_ROUTES.bibliotecas, child.id)
    : FAMILIA_ROUTES.bibliotecas

  return (
    <>
      <PageBand
        title="Experimentar como adulto"
        lead="Faça a atividade do seu jeito para conhecer o que a criança vai encontrar."
        back={{ href: back, label: 'Bibliotecas de atividades' }}
      />
      <PageBody>
        {!parent || !viewerId ? (
          <section role="status" className="sz-card flex flex-col gap-2 p-6">
            <p>As bibliotecas de atividades são acompanhadas pela conta do próprio responsável.</p>
          </section>
        ) : directory?.kind !== 'ok' ? (
          <section role="alert" className="sz-card flex flex-col items-start gap-3 p-6">
            <p>Não deu para carregar as crianças da família agora.</p>
            <a href={FAMILIA_ROUTES.bibliotecas} className="sz-btn-outline">
              Voltar para as bibliotecas
            </a>
          </section>
        ) : !child || !revisionId ? (
          <section className="sz-card flex flex-col items-start gap-3 p-6">
            <p>Escolha uma atividade nas bibliotecas para experimentar.</p>
            <a href={back} className="sz-btn-outline">
              Voltar para as bibliotecas
            </a>
          </section>
        ) : (
          <>
            <script
              data-sz-demo=""
              data-viewer={viewerId}
              data-url={demoResumeUrl(
                `/api/familia/children/${child.id}/bibliotecas/demonstracoes`,
                revisionId,
                variantId,
              )}
            >
              {demoDocumentRead}
            </script>
            <DemoClient
              key={`${viewerId}:${child.id}:${revisionId}:${variantId ?? ''}`}
              viewerId={viewerId}
              child={child}
              revisionId={revisionId}
              variantId={variantId}
              backHref={back}
            />
          </>
        )}
      </PageBody>
    </>
  )
}
