import { CustomerHelpdeskPortal } from '@sistemazero/member-shell/components/customer-helpdesk-portal'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import type { CustomerTicketPage } from '@sistemazero/member-shell/lib/customer-helpdesk'
import { ArrowRight, BookOpen, MessageCircleQuestion } from 'lucide-react'
import { HelpCollectionGrid, HelpTutorialRows } from '@/components/community/help/help-presentation'
import { PageBand, PageBody, SectionHeader } from '@/components/community/page'
import { AjudaBusca } from '@/components/familia/ajuda-busca'
import { gatewayFetchReadonly } from '@/server/gateway'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Os passo a passo em destaque, na ordem (slugs do lote `docs/como-fazer-adulto`). Os que não
 * estiverem publicados saem; faltando todos, ficam os primeiros da biblioteca.
 */
const FEATURED_SLUGS = [
  'aula-pedir-ajuda',
  'estudio-enviar-ao-professor',
  'estudio-aumentar-os-blocos',
  'conta-trocar-a-senha',
]

/**
 * Ajuda (direção de arte de 18/10/2026): a busca leva ao Como fazer, que abre a página em
 * destaque (a faixa escura, as coleções com a contagem e os passo a passo em destaque); depois, o
 * recado da dúvida de aula (que vai pelo "Preciso de ajuda" da aula, para os Recados) e o
 * atendimento do titular da conta. Sem tutorial publicado, o destaque some e fica só a busca.
 */
export default async function AjudaPage() {
  // RSC é somente-leitura: access vencido não tenta escrever cookies. O componente
  // cliente pode refazer pelo BFF, que então executa a rotação normal da sessão.
  const [response, collections, tutorials] = await Promise.all([
    gatewayFetchReadonly<CustomerTicketPage>('/helpdesk/portal/tickets', {
      query: { limit: 50 },
    }),
    shell.members.listHelpCollectionsReadonly().catch(() => null),
    shell.members.listHelpTutorialsReadonly().catch(() => null),
  ])
  const initialPage =
    response.status === 200 && response.body
      ? response.body
      : { items: [], total: 0, hasMore: false, nextCursor: null }
  const helpCollections = collections?.status === 200 ? (collections.body?.collections ?? []) : []
  const helpTutorials = tutorials?.status === 200 ? (tutorials.body?.tutorials ?? []) : []
  const featured = FEATURED_SLUGS.map((slug) => helpTutorials.find((t) => t.slug === slug)).filter(
    (t) => t !== undefined,
  )
  const highlighted = featured.length ? featured : helpTutorials.slice(0, 4)

  return (
    <>
      <PageBand
        kicker="Ajuda"
        title="Em que a gente pode ajudar"
        lead="Procure um passo a passo no Como fazer ou fale com a equipe da Sistema Zero."
      >
        <AjudaBusca tutorials={helpTutorials} collections={helpCollections} />
      </PageBand>

      <PageBody>
        {helpTutorials.length ? (
          <>
            <section
              aria-labelledby="ajuda-como-fazer"
              className="sz-palco flex flex-col gap-6 rounded-[1.2rem] p-6 md:p-8"
            >
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <span
                  aria-hidden="true"
                  className="inline-flex size-14 flex-none items-center justify-center rounded-2xl bg-(--topo-borda) text-(--sz-community-action-light)"
                >
                  <BookOpen className="size-7" />
                </span>
                <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1.5">
                  <h2 id="ajuda-como-fazer" className="sz-h2">
                    Como fazer
                  </h2>
                  <p className="m-0">
                    {helpTutorials.length === 1
                      ? 'Um passo a passo curto'
                      : `${helpTutorials.length} passo a passo curtos`}
                    , um para cada tarefa: das aulas e ferramentas à comunidade e à sua conta.
                  </p>
                </div>
                <Link href="/como-fazer" prefetch={false} className="sz-btn-white flex-none">
                  Abrir o Como fazer
                  <ArrowRight aria-hidden />
                </Link>
              </div>
              <nav aria-label="Coleções do Como fazer">
                <HelpCollectionGrid collections={helpCollections} />
              </nav>
            </section>

            <section aria-labelledby="ajuda-destaque" className="flex flex-col gap-5">
              <SectionHeader
                id="ajuda-destaque"
                title="Passo a passo em destaque"
                action={
                  <Link href="/como-fazer" prefetch={false} className="sz-link">
                    {helpTutorials.length === 1
                      ? 'Ver o tutorial do Como fazer'
                      : `Ver os ${helpTutorials.length} tutoriais do Como fazer`}
                  </Link>
                }
              />
              <HelpTutorialRows tutorials={highlighted} collections={helpCollections} />
            </section>
          </>
        ) : null}

        <div className="flex items-start gap-3.5 rounded-2xl bg-(--acao-tint) px-5 py-4">
          <MessageCircleQuestion
            aria-hidden="true"
            className="mt-0.5 size-6 flex-none text-(--acao-texto)"
          />
          <p className="m-0">
            <strong>Dúvida sobre uma aula?</strong> Use <strong>Preciso de ajuda</strong>, no pé da
            própria aula. A equipe responde nos{' '}
            <Link href="/recados" prefetch={false} className="sz-link">
              Recados
            </Link>
            , com a aula e a parte já identificadas.
          </p>
        </div>

        {/* O portal de atendimento é o compartilhado com o Kids: o layout interno dele fica como
            está; aqui ele só se alinha à esquerda da página e o título vira o de seção (`h2`). */}
        <div
          id="atendimento"
          className="scroll-mt-24 [&>section]:mx-0 [&>section]:max-w-[52rem] [&_h2]:font-(family-name:--font-display) [&_h2]:text-[1.5rem]"
        >
          <CustomerHelpdeskPortal
            initialPage={initialPage}
            initialLoadFailed={response.status !== 200}
            headingLevel="h2"
          />
        </div>
      </PageBody>
    </>
  )
}
