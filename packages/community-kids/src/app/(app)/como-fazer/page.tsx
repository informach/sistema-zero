import { kidsPageCopy, kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { Ajuda } from '@/components/kids/ajuda/ajuda'
import { COMO_FAZER } from '@/components/kids/ajuda/enderecos'
import { Explicacao } from '@/components/kids/ajuda/explicacao'
import { KidsBand } from '@/components/kids/kids-band'
import { AjudaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { dicasDaFaixa } from '@/lib/dicas-de-uso'
import { listHelpCollectionsReadonly, listHelpTutorialsReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'

/**
 * O "Como fazer" ("Me ajuda" até o Explorador): a biblioteca de ajuda. Separada das trilhas e dos
 * cursos de propósito: sem progresso, sem XP, sem conclusão. De todo perfil (o gate é só "logado").
 * Sem oferta nenhuma aqui: se uma ferramenta não está liberada, a explicação diz isso de forma
 * factual, e só. `?dica=` abre uma explicação da própria plataforma (`lib/dicas-de-uso.ts`).
 */
export default async function ComoFazerPage({
  searchParams,
}: {
  searchParams: Promise<{ dica?: string }>
}) {
  const [{ dica: pedida }, { presentationBand }] = await Promise.all([
    searchParams,
    getKidsPlatformContext(),
  ])
  const titulo = kidsPlatformPresentation(presentationBand).helpLabel
  const dica = dicasDaFaixa(presentationBand).find(({ id }) => id === pedida)
  if (dica)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <Explicacao
          titulo={dica.titulo}
          resumo={dica.frase}
          voltar={voltarPara(COMO_FAZER, titulo)}
          ferramenta={null}
          passos={dica.passos.map((passo) => ({
            id: passo,
            titulo: passo,
            fala: '',
            figura: null,
          }))}
        />
      </KidsBand>
    )

  const [colecoes, tutoriais] = await Promise.all([
    listHelpCollectionsReadonly(),
    listHelpTutorialsReadonly(),
  ])
  if (colecoes.status !== 200 || tutoriais.status !== 200) return <AjudaNaoVeio />
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Ajuda
        titulo={titulo}
        frase={kidsPageCopy(presentationBand).help}
        collections={colecoes.body?.collections ?? []}
        tutorials={tutoriais.body?.tutorials ?? []}
      />
    </KidsBand>
  )
}
