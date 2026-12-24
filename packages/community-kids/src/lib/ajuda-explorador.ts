import {
  type HelpCollectionView,
  type HelpToolRef,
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
  slug: string
  titulo: string
  tom: HelpCollectionView['tone']
  icone: HelpCollectionView['icon']
}

/**
 * Os assuntos da ajuda: as coleções que têm tutorial. Com duas coleções da mesma ferramenta, as
 * duas ficam com o título delas (dois "Meu jogo" não diriam a diferença).
 */
export function assuntosDaAjuda(collections: readonly HelpCollectionView[]): AssuntoDaAjuda[] {
  const comTutorial = collections.filter((item) => item.publishedCount > 0)
  return comTutorial.map((item) => {
    const daCrianca = ASSUNTO[item.tone]
    const sozinha = comTutorial.filter((outra) => outra.tone === item.tone).length === 1
    return {
      slug: item.slug,
      titulo: daCrianca && sozinha ? daCrianca : item.title,
      tom: item.tone,
      icone: item.icon,
    }
  })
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

/** A cor de um tutorial: a da ferramenta de que ele fala. */
export function tomDoTutorial(tool: HelpToolRef | null | undefined): HelpCollectionView['tone'] {
  return tool === 'estudio-completo' ? 'estudio' : (tool ?? 'marca')
}
