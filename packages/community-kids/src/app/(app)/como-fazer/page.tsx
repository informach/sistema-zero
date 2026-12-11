import { kidsPageCopy, kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { CircleHelp, Mail, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { ChameUmAdulto } from '@/components/kids/faisca/chame-um-adulto'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import { corDa, FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { HelpCollectionCard } from '@/components/kids/help/help-collection-card'
import { HelpSearch } from '@/components/kids/help/help-search'
import { HelpUnavailable } from '@/components/kids/help/help-unavailable'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsClosingCard } from '@/components/kids/kids-closing-card'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { KidsMascot } from '@/components/kids/mascot'
import { listHelpCollectionsReadonly, listHelpTutorialsReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'

/**
 * O "Como fazer": a biblioteca de ajuda da criança. Separada da Jornada e dos cursos de
 * propósito: sem progresso, sem XP, sem conclusão. De todo perfil (o gate é só "logado").
 * A busca abre o TUTORIAL exato; as coleções são a porta de quem prefere passear.
 * Sem oferta nenhuma aqui: se uma ferramenta não está liberada, a página do tutorial diz
 * isso de forma factual, e só.
 */
export default async function ComoFazerPage() {
  const [colecoesRes, tutoriaisRes, platform] = await Promise.all([
    listHelpCollectionsReadonly(),
    listHelpTutorialsReadonly(),
    getKidsPlatformContext(),
  ])
  const band = platform.presentationBand
  const copy = kidsPageCopy(band)
  const title = kidsPlatformPresentation(band).helpLabel
  const young = band === 'faisca' || band === 'explorador'
  const indisponivel = colecoesRes.status !== 200 || tutoriaisRes.status !== 200
  const collections = colecoesRes.status === 200 ? (colecoesRes.body?.collections ?? []) : []
  const tutorials = tutoriaisRes.status === 200 ? (tutoriaisRes.body?.tutorials ?? []) : []
  const comTutorial = collections.filter((c) => c.publishedCount > 0)

  if (indisponivel) {
    return (
      <KidsBand tone="creme">
        <HelpUnavailable />
      </KidsBand>
    )
  }

  if (band === 'faisca')
    return (
      <>
        {/* A ajuda da Faísca (proposta visual de 11/12/2026, prancha P9): chamar um adulto primeiro. */}
        <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
          <FaiscaCabecalho titulo={title} fala={[title, copy.help]} extra={<FaiscaApoios />} />
          <section
            aria-label="Precisa de alguém?"
            className="fx-hero flex flex-wrap items-center gap-6 px-7 py-7 text-(--sz-ink) md:px-9"
            style={corDa('ajuda')}
          >
            <KidsMascot expression="thinking" className="size-36" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="sz-display text-4xl">Precisa de alguém?</p>
              <p className="font-extrabold text-[#3d2a00] text-xl">
                Chame um adulto. Ele faz junto com você.
              </p>
            </div>
            <ChameUmAdulto />
          </section>
          {comTutorial.length ? (
            <section aria-labelledby="faisca-temas" className="flex flex-col gap-5">
              <h2 id="faisca-temas" className="sz-display text-4xl">
                Escolha um assunto
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {comTutorial.map((c) => (
                  <HelpCollectionCard key={c.id} collection={c} />
                ))}
              </div>
            </section>
          ) : null}
        </KidsBand>
      </>
    )

  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          eyebrow="Biblioteca de ajuda"
          eyebrowIcon={CircleHelp}
          title={title}
          subtitle={copy.help}
          actions={<ZappyOuvirButton textos={[title, copy.help]} />}
        />
        <div className="mt-6">
          <details open={!young}>
            <summary className="min-h-11 cursor-pointer font-bold">Procurar uma explicação</summary>
            <HelpSearch tutorials={tutorials} collections={collections} />
          </details>
        </div>
      </KidsBand>

      <KidsBand tone="menta">
        <section aria-labelledby="colecoes-heading">
          <KidsSectionHeader
            id="colecoes-heading"
            title="Ou escolha por assunto"
            subtitle="Cada coleção junta os tutoriais de uma parte da plataforma."
          />
          {comTutorial.length === 0 ? (
            <KidsEmptyState
              icon={CircleHelp}
              title="Os primeiros tutoriais estão a caminho"
              description="Enquanto isso, o botão Preciso de ajuda dentro da aula fala com a equipe."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {comTutorial.map((collection) => (
                <HelpCollectionCard key={collection.id} collection={collection} />
              ))}
            </div>
          )}
        </section>
      </KidsBand>

      <KidsBand tone="lilas">
        <KidsClosingCard
          icon={MessageCircle}
          title="Não achou o que precisava?"
          description="Dentro de qualquer aula, o botão Preciso de ajuda manda a sua dúvida para a equipe. A resposta chega nos Recados."
          action={
            <Link
              href="/recados"
              prefetch={false}
              className="sz-btn-gradient inline-flex h-12 items-center gap-2 px-6 text-base"
            >
              <Mail className="size-[1.125rem]" aria-hidden />
              Ver os recados
            </Link>
          }
        />
      </KidsBand>
    </>
  )
}
