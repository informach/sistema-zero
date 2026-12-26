import { type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import {
  type HelpCollectionView,
  type HelpTutorialEntry,
  helpTutorialKindOf,
} from '@sistemazero/core/help'

/** O assunto nas palavras da criança: as coleções de uma ferramenta falam do que ela faz lá. */
const ASSUNTO: Partial<Record<HelpCollectionView['tone'], string>> = {
  estudio: 'Meu jogo',
  pinta: 'Meu desenho',
  molda: 'Meu modelo',
  pensa: 'Minha ideia',
}

export interface AssuntoDaAjuda {
  id: string
  slug: string
  titulo: string
  quantos: number
  tom: HelpCollectionView['tone']
  icone: HelpCollectionView['icon']
}

/**
 * Os assuntos da ajuda: as coleções que têm tutorial. Até o Explorador, o nome é o da criança; com
 * duas coleções da mesma ferramenta, as duas ficam com o título delas (dois "Meu jogo" não diriam a
 * diferença).
 */
export function assuntosDaAjuda(
  collections: readonly HelpCollectionView[],
  crianca: boolean,
): AssuntoDaAjuda[] {
  const comTutorial = collections.filter((item) => item.publishedCount > 0)
  return comTutorial.map((item) => {
    const daCrianca = crianca ? ASSUNTO[item.tone] : undefined
    const sozinha = comTutorial.filter((outra) => outra.tone === item.tone).length === 1
    return {
      id: item.id,
      slug: item.slug,
      titulo: daCrianca && sozinha ? daCrianca : item.title,
      quantos: item.publishedCount,
      tom: item.tone,
      icone: item.icon,
    }
  })
}

/** O nome do assunto na página dele: o mesmo que a pessoa tocou na primeira página. */
export function nomeDoAssunto(
  collections: readonly HelpCollectionView[],
  colecao: HelpCollectionView,
  faixa: AgeBand | null,
): string {
  const crianca = faixa !== null && ageBandIndex(faixa) < ageBandIndex('construtor')
  const assunto = assuntosDaAjuda(collections, crianca).find(({ id }) => id === colecao.id)
  return assunto?.titulo ?? colecao.title
}

/**
 * Três tutoriais para a primeira página: as perguntas primeiro e, faltando, o primeiro de cada
 * coleção, na ordem da equipe. Não há contagem de acesso: nada aqui diz "o mais visto".
 */
export function tutoriaisDoInicio(
  tutorials: readonly HelpTutorialEntry[],
  collections: readonly HelpCollectionView[],
  limite = 3,
): HelpTutorialEntry[] {
  const emOrdem = [...tutorials].sort((a, b) => a.position - b.position)
  const perguntas = emOrdem.filter((item) => helpTutorialKindOf(item) === 'pergunta')
  const primeiros = collections.flatMap(
    (colecao) => emOrdem.find((item) => item.collectionId === colecao.id) ?? [],
  )
  return [...new Map([...perguntas, ...primeiros].map((item) => [item.id, item])).values()].slice(
    0,
    limite,
  )
}
