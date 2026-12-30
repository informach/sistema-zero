import { expect, test } from 'bun:test'
import type { ActivityInteractionFigure } from '@sistemazero/core/activity-interactions'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  cartoesDaSituacao,
  desenhoDaCarta,
  SequenciaIlustrada,
} from '../../../member-shell/src/components/activity-library/atividade/cartoes-da-situacao'

function pilha(palavras: string[]) {
  return {
    kind: 'illustration',
    title: 'Cartões da situação',
    width: 400,
    height: 240,
    description: palavras.join('. '),
    elements: palavras.flatMap((text, i) => [
      {
        shape: 'rect',
        origin: [12, 8 + 38 * i],
        width: 376,
        height: 33,
        color: 'teal',
        outline: true,
      } as const,
      { shape: 'text', origin: [28, 31 + 38 * i], text, size: 23, color: 'ink' } as const,
    ]),
  } as const satisfies ActivityInteractionFigure
}

test('a sequência da primeira edição mantém as repetições e a lacuna sem antecipar a resposta', () => {
  const itens = ['Palma', 'Pé', 'Palma', 'Pé', 'Palma', '?']
  const figura = pilha(itens)
  expect(cartoesDaSituacao(figura)).toEqual(itens)
  const html = renderToStaticMarkup(
    <SequenciaIlustrada itens={itens} descricao={figura.description} />,
  )
  expect(html.match(/<li\b/g)).toHaveLength(6)
  expect(html.match(/<svg\b/g)).toHaveLength(5)
  expect(html).toContain(figura.description)
  expect(html).toContain('data-falta')
  for (const fala of ['Bater palma', 'Girar', 'Bater o pé'])
    expect(desenhoDaCarta(fala)).not.toBeNull()
})

test('preserva o SVG original de diagramas, rótulos desconhecidos e elementos extras', () => {
  const figura = pilha(['Palma', 'Pé'])
  expect(cartoesDaSituacao({ ...figura, title: 'Tabela' })).toBeNull()
  expect(cartoesDaSituacao(pilha(['abc']))).toBeNull()
  expect(cartoesDaSituacao({ ...figura, elements: figura.elements.slice(1) })).toBeNull()
  expect(
    cartoesDaSituacao({ ...figura, elements: [...figura.elements, ...figura.elements] }),
  ).toBeNull()
})
