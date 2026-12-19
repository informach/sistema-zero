import { kidsPageCopy, kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ChevronRight, CircleHelp, Mail, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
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
import { bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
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
        <HelpUnavailable visual={bandVisual(band)} />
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
          <DicaDeUso
            titulo="Quero brincar nas ilhas"
            passos={[
              'Abra Aprender. Se aparecer Computação, abra a trilha e procure as ilhas.',
              'Toque numa parada. Para ouvir de novo, toque em Ouvir.',
              'Cada rodada que você termina vale uma estrela. Tente ganhar as três!',
            ]}
          />
          <DicaDeUso
            titulo="Quero criar"
            passos={[
              'Abra Criar. Escolha o que quer fazer.',
              'Quer desenhar? Clique em Desenhar no Pinta. Escolha Personagem ou Cenário.',
              'Quer montar? Clique em Montar no Molda.',
              'Quer inventar uma história? Clique em Nova ideia no Pensa.',
              'Para continuar outro dia, abra a mesma ferramenta e toque no que você fez.',
              'Tocou em Tirar daqui sem querer? Toque logo em Desfazer. Se o botão sumiu, chame um adulto.',
            ]}
          />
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

  if (band === 'explorador')
    return (
      // A ajuda do Explorador (proposta visual de 11/12/2026, prancha P13): a busca aberta, os
      // assuntos em cartões e, embaixo, o recado para a equipe e o chamar um adulto.
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <FaiscaCabecalho titulo={title} fala={[title, copy.help]} />
        <p className="-mt-3 font-bold text-(--sz-ink-muted) text-xl">{copy.help}</p>
        <section aria-label="Procurar uma explicação" className="fx-carta-plana p-5">
          <HelpSearch tutorials={tutorials} collections={collections} />
        </section>
        {comTutorial.length ? (
          <section aria-labelledby="explorador-temas" className="flex flex-col gap-4">
            <h2 id="explorador-temas" className="sz-display text-3xl">
              Escolha um assunto
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {comTutorial.map((c) => (
                <HelpCollectionCard key={c.id} collection={c} />
              ))}
            </div>
          </section>
        ) : null}
        <div className="grid gap-5 md:grid-cols-2">
          <Link
            href="/recados"
            prefetch={false}
            className="fx-carta flex items-center gap-4 p-5 md:p-6"
          >
            <span
              aria-hidden
              className="grid size-16 shrink-0 place-items-center rounded-[1.25rem] bg-[#2a3656] text-white"
            >
              <Mail className="size-8" />
            </span>
            <span className="flex flex-col gap-1">
              <b className="text-xl">Mandar um recado para a equipe</b>
              <span className="font-bold text-(--sz-ink-muted)">
                Dentro da aula, o Preciso de ajuda manda a dúvida. A resposta chega nos Recados.
              </span>
            </span>
          </Link>
          <section
            aria-label="Precisa de alguém?"
            className="fx-carta flex flex-wrap items-center gap-4 p-5 md:p-6"
          >
            <span className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1">
              <b className="text-xl">Chamar um adulto</b>
              <span className="font-bold text-(--sz-ink-muted)">
                Para quando aparecer algo estranho ou pedirem seus dados.
              </span>
            </span>
            <ChameUmAdulto grande={false} />
          </section>
        </div>
      </KidsBand>
    )

  if (jeitoDeProjeto(bandVisual(band)))
    return (
      // O Como fazer do Construtor (proposta visual de 11/12/2026, prancha P13): a busca aberta no
      // alto, os assuntos em cartões e o "Não achou?" que leva aos Recados.
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <ConstrutorTopo titulo={title} frase={copy.help} />
        <section aria-label="Procurar uma explicação" className="fx-carta-plana p-5">
          <HelpSearch tutorials={tutorials} collections={collections} />
        </section>
        {comTutorial.length ? (
          <section aria-labelledby="construtor-temas" className="flex flex-col gap-4">
            <h2 id="construtor-temas" className="sz-display text-3xl">
              Ou escolha por assunto
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {comTutorial.map((c) => (
                <HelpCollectionCard key={c.id} collection={c} />
              ))}
            </div>
          </section>
        ) : null}
        <Link
          href="/recados"
          prefetch={false}
          className="fx-carta flex items-center gap-4 p-5 md:p-6"
        >
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#2a3656] text-white"
          >
            <Mail className="size-7" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <b className="text-xl">Não achou o que precisava?</b>
            <span className="font-bold text-(--sz-ink-muted)">
              {bandVisual(band) === 'inventor'
                ? 'Dentro da aula, o Preciso de ajuda manda sua dúvida só para a equipe. Conte o que você queria que acontecesse, o que está acontecendo e o que já tentou. A resposta chega nos Recados.'
                : 'Dentro da aula, o Preciso de ajuda manda sua dúvida para a equipe. A resposta chega nos Recados.'}
            </span>
          </span>
          <ChevronRight className="size-6 shrink-0" strokeWidth={3} aria-hidden />
        </Link>
      </KidsBand>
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
        {band === 'realizador' ? (
          <>
            <DicaDeUso
              titulo="Como comparar planos para a mostra de cinema"
              passos={[
                'Se o Avançado de Educação financeira estiver disponível, abra a biblioteca e escolha Meu projeto.',
                'Escolha a sala, o preço e a procura. Guarde o plano A. Mude uma escolha e guarde o plano B.',
                'Em Comparar, reduza a procura. Qual plano ainda atinge a meta? Confira se há caixa para pagar o aluguel antes de receber as vendas.',
              ]}
            />
            <DicaDeUso
              titulo="Como escolher um simulado de Matemática"
              passos={[
                'Em Aprender, abra a trilha de Matemática. Se o simulado estiver disponível, use a sondagem para escolher entre os percursos de base, intermediário e olímpico.',
                'A sugestão não é uma nota. Você pode escolher outro percurso.',
                'O resumo é privado. Se você gerar um link, qualquer pessoa com ele pode ver o que você escolheu mostrar por até 30 dias. Para interromper o acesso antes, use Desfazer o link.',
              ]}
            />
          </>
        ) : null}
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

function DicaDeUso({ titulo, passos }: { titulo: string; passos: string[] }) {
  return (
    <section aria-label={titulo} className="mt-5 rounded-2xl bg-background p-5 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="sz-display text-2xl">{titulo}</h2>
        <ZappyOuvirButton rotulo={`Ouvir: ${titulo}`} textos={[titulo, ...passos]} />
      </div>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-lg">
        {passos.map((passo) => (
          <li key={passo}>{passo}</li>
        ))}
      </ol>
    </section>
  )
}
