import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AssuntoDaAjuda } from '@/components/kids/explorador/espaco/ajuda'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { altoDoCaminho } from '@/components/kids/moldura/lugares'
import { AjudaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { HELP_NAV } from '@/components/kids/nav'
import { bandVisual } from '@/lib/band-visual'
import { HELP_COLLECTION_ICON } from '@/lib/help-collections'
import { listHelpCollectionsReadonly, listHelpTutorialsReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'

/** Os tutoriais de UMA coleção do "Como fazer", na ordem que o admin deu. */
export default async function ColecaoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [colecoesRes, tutoriaisRes, { presentationBand }] = await Promise.all([
    listHelpCollectionsReadonly(),
    listHelpTutorialsReadonly(),
    getKidsPlatformContext(),
  ])
  const explorador = bandVisual(presentationBand) === 'explorador'
  if (colecoesRes.status !== 200 || tutoriaisRes.status !== 200) return <AjudaNaoVeio />
  const collection = (colecoesRes.body?.collections ?? []).find((c) => c.slug === slug)
  if (!collection) notFound()
  const tutorials = (tutoriaisRes.body?.tutorials ?? []).filter(
    (t) => t.collectionId === collection.id,
  )
  if (explorador)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <AssuntoDaAjuda titulo={collection.title} tutorials={tutorials} />
      </KidsBand>
    )
  const frase = collection.description || 'Escolha o que você quer fazer.'
  const Icon = HELP_COLLECTION_ICON[collection.icon] ?? HELP_COLLECTION_ICON.book

  return (
    <>
      <KidsBand tone="creme">
        <AltoDaPagina
          titulo={collection.title}
          frase={frase}
          fala={[collection.title, frase]}
          voltar={altoDoCaminho(`${HELP_NAV.href}/colecao/${slug}`, presentationBand).voltar}
        />
      </KidsBand>
      <KidsBand tone="ceu">
        {tutorials.length === 0 ? (
          <KidsEmptyState
            icon={Icon}
            title="Ainda não tem tutorial aqui"
            description="Volte ao Como fazer e procure em outra coleção."
          />
        ) : (
          <ol className="flex flex-col gap-3" aria-label={`Tutoriais de ${collection.title}`}>
            {tutorials.map((tutorial, index) => (
              <li key={tutorial.id}>
                <Link
                  href={`/como-fazer/${encodeURIComponent(tutorial.slug)}`}
                  prefetch={false}
                  className="kids-card flex min-h-11 items-center gap-4 rounded-2xl bg-card px-4 py-3 transition-[transform,filter] hover:brightness-[1.02] focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 active:translate-y-[2px]"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-(--band-creme) font-extrabold text-foreground text-sm"
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-base text-foreground">
                      {tutorial.title}
                    </span>
                    {tutorial.summary ? (
                      <span className="block text-muted-foreground text-sm">
                        {tutorial.summary}
                      </span>
                    ) : null}
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </KidsBand>
    </>
  )
}
