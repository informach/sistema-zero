import {
  buildHelpSearchText,
  type HelpCollectionView,
  type HelpTutorialEntry,
} from '@sistemazero/core/help'

/** A biblioteca de ajuda de mentira, para os testes e a prova no navegador. */

export const colecao = (
  id: string,
  title: string,
  extra: Partial<HelpCollectionView> = {},
): HelpCollectionView => ({
  id,
  slug: id,
  title,
  description: '',
  icon: 'book',
  tone: 'marca',
  position: 0,
  status: 'active',
  publishedCount: 3,
  ...extra,
})
export const COLECOES = [
  colecao('jogo', 'Fazer um jogo', { icon: 'blocks', tone: 'estudio', publishedCount: 12 }),
  colecao('desenhar', 'Desenhar', { icon: 'palette', tone: 'pinta', publishedCount: 9 }),
  colecao('montar', 'Montar em 3D', { icon: 'box', tone: 'molda', publishedCount: 8 }),
  colecao('ideia', 'Ter uma ideia', { icon: 'lightbulb', tone: 'pensa', publishedCount: 1 }),
  colecao('aprender', 'Aprender', { icon: 'compass', publishedCount: 7 }),
  colecao('personagem', 'Meu personagem', { icon: 'user', publishedCount: 4 }),
]

let posicao = 0
export function explicacao(
  slug: string,
  title: string,
  collectionId: string,
  extra: Partial<HelpTutorialEntry> = {},
): HelpTutorialEntry {
  const doc = {
    title,
    summary: extra.summary ?? 'Preencha uma parte de uma vez.',
    keywords: extra.keywords ?? [],
    steps: [{ id: 'a', title: 'Passo', body: 'Toque no botão.' }],
  }
  return {
    id: slug,
    slug,
    collectionId,
    collectionSlug: collectionId,
    toolRef: null,
    position: posicao++,
    updatedAt: '2026-12-24T12:00:00.000Z',
    ...extra,
    ...doc,
    searchText: buildHelpSearchText(doc),
  }
}
export const EXPLICACOES = [
  explicacao('pintar-com-o-balde', 'Pintar com o balde', 'desenhar', { toolRef: 'pinta' }),
  explicacao('a-cor-vazou', 'A cor vazou para fora', 'desenhar', {
    toolRef: 'pinta',
    keywords: ['balde'],
    summary: 'Feche a linha antes de pintar.',
  }),
  explicacao('formas', 'Desenhar formas', 'desenhar', {
    toolRef: 'pinta',
    summary: 'Círculos, retângulos e linhas.',
  }),
  explicacao('mover', 'Mover uma parte', 'desenhar', {
    toolRef: 'pinta',
    summary: 'Selecione e arraste sem redesenhar.',
  }),
  explicacao('desfazer', 'Desfazer e refazer', 'desenhar', {
    toolRef: 'pinta',
    summary: 'Volte um passo sem perder o resto.',
  }),
  explicacao('versao', 'Guardar uma versão', 'desenhar', {
    toolRef: 'pinta',
    summary: 'Mude sem medo de perder o de antes.',
  }),
  explicacao('usar-num-jogo', 'Usar num jogo', 'desenhar', {
    toolRef: 'pinta',
    summary: 'Leve o desenho para o Estúdio.',
  }),
  explicacao('ver-o-jogo', 'Como ver meu jogo na Pré-visualização', 'jogo', {
    toolRef: 'estudio-completo',
    summary: 'Onde o jogo aparece enquanto você monta os blocos.',
    keywords: ['prévia', 'olhinho'],
  }),
  explicacao('trocar-o-nome', 'Mudar o meu nome', 'personagem'),
]
