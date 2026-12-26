import { ageBandIndex } from '@sistemazero/core/age-bands'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { notFound } from 'next/navigation'
import { COMO_FAZER } from '@/components/kids/ajuda/enderecos'
import { ExplicacoesDoAssunto } from '@/components/kids/ajuda/explicacoes'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { AjudaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { nomeDoAssunto } from '@/lib/ajuda'
import { listHelpCollectionsReadonly, listHelpTutorialsReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'

/** As explicações de UM assunto da ajuda, na ordem que o admin deu. */
export default async function AssuntoPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, colecoes, tutoriais, { presentationBand }] = await Promise.all([
    params,
    listHelpCollectionsReadonly(),
    listHelpTutorialsReadonly(),
    getKidsPlatformContext(),
  ])
  if (colecoes.status !== 200 || tutoriais.status !== 200) return <AjudaNaoVeio />
  const collections = colecoes.body?.collections ?? []
  const colecao = collections.find((c) => c.slug === slug)
  if (!colecao) notFound()
  const titulo = nomeDoAssunto(collections, colecao, presentationBand)
  const crianca =
    presentationBand !== null && ageBandIndex(presentationBand) < ageBandIndex('construtor')
  const frase = crianca
    ? 'Toque no que você quer ver.'
    : colecao.description || 'Escolha o que você quer fazer.'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo={titulo}
        frase={frase}
        fala={[titulo, frase]}
        voltar={voltarPara(COMO_FAZER, kidsPlatformPresentation(presentationBand).helpLabel)}
      />
      <ExplicacoesDoAssunto
        itens={(tutoriais.body?.tutorials ?? []).filter((t) => t.collectionId === colecao.id)}
      />
    </KidsBand>
  )
}
